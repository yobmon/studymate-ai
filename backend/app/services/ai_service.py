from concurrent.futures import ThreadPoolExecutor
import json
import logging
import re
import time
from typing import Any
from fastapi import HTTPException, status
from google import genai
from google.genai import errors as genai_errors
from google.genai import types
import httpx
from pydantic import BaseModel, Field, ValidationError
from app.core.config import settings
from app.services.pdf_service import chunk_text

logger = logging.getLogger(__name__)


# ---------- Structured Output Schemas ----------

class ChapterSummaryItem(BaseModel):
    chapter: str
    summary: str


class DefinitionItem(BaseModel):
    term: str
    definition: str


class SummaryOutput(BaseModel):
    short_summary: str
    detailed_summary: str
    key_points: list[str] = Field(default_factory=list)
    chapter_summaries: list[ChapterSummaryItem] = Field(default_factory=list)
    definitions: list[DefinitionItem] = Field(default_factory=list)
    revision_notes: str


class GeneratedQuestionItem(BaseModel):
    question_type: str
    question_text: str
    options: list[str] | None = None
    correct_answer: str
    explanation: str


class GeneratedQuizOutput(BaseModel):
    questions: list[GeneratedQuestionItem]


class ShortAnswerGradeOutput(BaseModel):
    is_correct: bool
    feedback: str


class LearningInsightsOutput(BaseModel):
    weak_topics: list[str] = Field(default_factory=list)
    strong_topics: list[str] = Field(default_factory=list)
    recommended_revision: list[str] = Field(default_factory=list)
    next_steps: list[str] = Field(default_factory=list)
    plan_summary: str


class AIService:
    """Dedicated AI service layer supporting Google Gemini and local Ollama (e.g. qwen3)."""

    def __init__(self) -> None:
        self._client: genai.Client | None = None

    def _get_gemini_client(self) -> genai.Client:
        if not settings.gemini_api_key:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="Gemini API key is not configured on the server. Set GEMINI_API_KEY in backend .env or switch to Local Ollama.",
            )
        if self._client is None:
            self._client = genai.Client(api_key=settings.gemini_api_key)
        return self._client

    def _resolve_provider(self, provider: str | None) -> str:
        chosen = (provider or settings.default_ai_provider or "gemini").lower().strip()
        if chosen not in ("gemini", "ollama"):
            return "gemini"
        return chosen

    def _strip_think_tags(self, text: str) -> str:
        return re.sub(r"<think>.*?</think>", "", text, flags=re.DOTALL).strip()

    def _generate_ollama(
        self,
        system_instruction: str,
        messages: list[dict[str, str]],
        temperature: float = 0.4,
        json_mode: bool = False,
        max_output_tokens: int | None = None,
    ) -> str:
        url = f"{settings.ollama_base_url.rstrip('/')}/api/chat"
        ollama_messages = [{"role": "system", "content": system_instruction}, *messages]
        payload: dict[str, Any] = {
            "model": settings.ollama_model,
            "messages": ollama_messages,
            "stream": False,
            "think": False,
            "options": {"temperature": temperature},
        }
        if max_output_tokens is not None:
            payload["options"]["num_predict"] = max_output_tokens
        if json_mode:
            payload["format"] = "json"

        try:
            with httpx.Client(timeout=120.0) as http:
                resp = http.post(url, json=payload)
        except httpx.ConnectError as exc:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail=f"Could not connect to local Ollama at {settings.ollama_base_url}. Ensure Ollama is running (e.g. 'ollama run {settings.ollama_model}').",
            ) from exc
        except httpx.TimeoutException as exc:
            raise HTTPException(
                status_code=status.HTTP_504_GATEWAY_TIMEOUT,
                detail="Local Ollama model timed out while generating a response.",
            ) from exc
        except Exception as exc:
            logger.exception("Unexpected error calling Ollama: %s", exc)
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail=f"Ollama error: {exc}" if settings.debug else "Could not reach local Ollama server.",
            ) from exc

        if resp.status_code >= 400:
            err_text = resp.text
            logger.error("Ollama API error (%s): %s", resp.status_code, err_text)
            if resp.status_code == 404 or "not found" in err_text.lower():
                raise HTTPException(
                    status_code=status.HTTP_502_BAD_GATEWAY,
                    detail=f"Ollama model '{settings.ollama_model}' was not found. Run 'ollama pull {settings.ollama_model}' first.",
                )
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail=f"Ollama error ({resp.status_code}): {err_text}" if settings.debug else "Local Ollama returned an error.",
            )

        data = resp.json()
        raw_content = (data.get("message") or {}).get("content") or ""
        cleaned = self._strip_think_tags(raw_content)
        if not cleaned:
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="Local Ollama returned an empty response.",
            )
        return cleaned

    def _generate_gemini(
        self,
        system_instruction: str,
        messages: list[dict[str, str]],
        temperature: float = 0.4,
        json_mode: bool = False,
        response_schema: type[BaseModel] | None = None,
        max_output_tokens: int | None = None,
    ) -> str:
        client = self._get_gemini_client()
        contents: list[types.Content] = []
        for msg in messages:
            role = "model" if msg["role"] == "assistant" else "user"
            contents.append(
                types.Content(role=role, parts=[types.Part.from_text(text=msg["content"])])
            )

        config_kwargs: dict[str, Any] = {
            "system_instruction": system_instruction,
            "temperature": temperature,
        }
        if max_output_tokens is not None:
            config_kwargs["max_output_tokens"] = max_output_tokens
        if json_mode:
            config_kwargs["response_mime_type"] = "application/json"
        if response_schema is not None:
            config_kwargs["response_schema"] = response_schema
        if settings.gemini_thinking_budget >= 0:
            config_kwargs["thinking_config"] = types.ThinkingConfig(
                thinking_budget=settings.gemini_thinking_budget
            )

        try:
            for attempt in range(2):
                try:
                    response = client.models.generate_content(
                        model=settings.gemini_model,
                        contents=contents,
                        config=types.GenerateContentConfig(**config_kwargs),
                    )
                    break
                except genai_errors.APIError as exc:
                    err_lower = str(exc).lower()
                    if "thinking_config" in config_kwargs and ("thinking" in err_lower or "budget" in err_lower):
                        config_kwargs.pop("thinking_config", None)
                        response = client.models.generate_content(
                            model=settings.gemini_model,
                            contents=contents,
                            config=types.GenerateContentConfig(**config_kwargs),
                        )
                        break
                    if "response_schema" in config_kwargs and "schema" in err_lower:
                        config_kwargs.pop("response_schema", None)
                        response = client.models.generate_content(
                            model=settings.gemini_model,
                            contents=contents,
                            config=types.GenerateContentConfig(**config_kwargs),
                        )
                        break
                    if getattr(exc, "code", None) in (500, 503) and attempt == 0:
                        time.sleep(1.5)
                        continue
                    raise

            text = (response.text or "").strip()
            if not text:
                raise HTTPException(
                    status_code=status.HTTP_502_BAD_GATEWAY,
                    detail="AI service returned an empty response.",
                )
            return text
        except genai_errors.APIError as exc:
            code = getattr(exc, "code", None)
            message = getattr(exc, "message", str(exc))
            logger.error("Gemini API error (code=%s): %s", code, message)
            if code == 429:
                raise HTTPException(
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    detail="Gemini API rate limit reached. Please try again shortly.",
                ) from exc
            if code in (400, 401, 403) and "api key" in message.lower():
                raise HTTPException(
                    status_code=status.HTTP_502_BAD_GATEWAY,
                    detail="Gemini API key was rejected. Please verify GEMINI_API_KEY in backend/.env.",
                ) from exc
            if code == 404:
                raise HTTPException(
                    status_code=status.HTTP_502_BAD_GATEWAY,
                    detail=f"Gemini model '{settings.gemini_model}' was not found. Check GEMINI_MODEL in backend/.env.",
                ) from exc
            if code == 503:
                raise HTTPException(
                    status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                    detail="Gemini is temporarily overloaded (503). Retry in a moment or switch the model selector to Ollama (qwen3).",
                ) from exc
            detail = (
                f"Gemini AI error ({code}): {message}"
                if settings.debug
                else "Gemini AI provider returned an error while processing your request."
            )
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail=detail,
            ) from exc
        except HTTPException:
            raise
        except Exception as exc:
            logger.exception("Unexpected error connecting to Gemini AI provider: %s", exc)
            conn_detail = (
                f"Gemini connection error: {exc}"
                if settings.debug
                else "Could not connect to Gemini AI provider."
            )
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail=conn_detail,
            ) from exc

    def _generate(
        self,
        system_instruction: str,
        contents: str | list[dict[str, str]],
        temperature: float = 0.4,
        json_mode: bool = False,
        response_schema: type[BaseModel] | None = None,
        max_output_tokens: int | None = None,
        provider: str | None = None,
    ) -> str:
        messages = (
            [{"role": "user", "content": contents}]
            if isinstance(contents, str)
            else contents
        )
        chosen = self._resolve_provider(provider)
        if chosen == "ollama":
            return self._generate_ollama(
                system_instruction=system_instruction,
                messages=messages,
                temperature=temperature,
                json_mode=json_mode,
                max_output_tokens=max_output_tokens,
            )
        return self._generate_gemini(
            system_instruction=system_instruction,
            messages=messages,
            temperature=temperature,
            json_mode=json_mode,
            response_schema=response_schema,
            max_output_tokens=max_output_tokens,
        )

    def _parse_json_model(self, raw_text: str, model_cls: type[BaseModel]) -> Any:
        cleaned = self._strip_think_tags(raw_text)
        if cleaned.startswith("```"):
            lines = cleaned.splitlines()
            if lines[0].startswith("```"):
                lines = lines[1:]
            if lines and lines[-1].strip() == "```":
                lines = lines[:-1]
            cleaned = "\n".join(lines).strip()
        try:
            data = json.loads(cleaned)
            return model_cls.model_validate(data)
        except (json.JSONDecodeError, ValidationError) as first_exc:
            # Try extracting the outermost JSON object in case prose wrapped it
            start_idx = cleaned.find("{")
            end_idx = cleaned.rfind("}")
            if start_idx != -1 and end_idx > start_idx:
                try:
                    data = json.loads(cleaned[start_idx : end_idx + 1])
                    return model_cls.model_validate(data)
                except (json.JSONDecodeError, ValidationError):
                    pass
            logger.error("AI JSON parse/validation error (%s): %s | raw=%s", model_cls.__name__, first_exc, cleaned[:600])
            detail = (
                f"AI JSON format error: {first_exc}"
                if settings.debug
                else "AI returned a response in an unexpected format. Please try again."
            )
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail=detail,
            ) from first_exc

    # ---------- 1. AI Chat Tutor ----------

    def tutor_reply(
        self,
        history: list[dict[str, str]],
        user_message: str,
        subject: str = "General",
        document_title: str | None = None,
        document_text: str | None = None,
        provider: str | None = None,
    ) -> str:
        system_prompt = (
            "You are StudyMate AI, a patient, encouraging, and professional academic tutor. "
            "Explain complex concepts in clear, simple language using step-by-step reasoning and concrete examples. "
            "Support mathematics, science, programming, history, and all academic subjects. "
            "Ask a brief check-in or follow-up suggestion when helpful."
        )
        if document_text:
            excerpt = document_text[:10000]
            system_prompt += (
                f"\n\nThe student attached a study document titled '{document_title}'. "
                "Use the document content below as your PRIMARY source when answering document-specific questions. "
                "If a detail is not present in the document, explicitly say it was not found in the document rather than pretending it was.\n\n"
                f"--- DOCUMENT CONTENT ---\n{excerpt}\n--- END DOCUMENT ---"
            )
        else:
            system_prompt += f"\n\nCurrent subject focus: {subject}."

        messages = [
            *[{"role": m["role"], "content": m["content"]} for m in history[-10:]],
            {"role": "user", "content": user_message},
        ]
        return self._generate(
            system_instruction=system_prompt,
            contents=messages,
            temperature=0.5,
            json_mode=False,
            max_output_tokens=1024,
            provider=provider,
        )

    # ---------- 2. PDF Summarizer (with chunking) ----------

    def summarize_document(self, text: str, title: str, provider: str | None = None) -> SummaryOutput:
        chunks = chunk_text(text, chunk_size=7500, overlap=300)
        if not chunks:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Document has no text content to summarize.",
            )

        if len(chunks) == 1:
            combined_context = chunks[0]
        else:
            limited_chunks = chunks[:8]

            def _summarize_chunk(item: tuple[int, str]) -> str:
                idx, chunk = item
                note = self._generate(
                    system_instruction=(
                        "You are an academic summarizer. Extract main ideas, headings, "
                        "key facts, and important definitions concisely. Only use information in the text."
                    ),
                    contents=f"Document: {title} (Part {idx}/{len(limited_chunks)})\n\n{chunk}",
                    temperature=0.2,
                    max_output_tokens=600,
                    provider=provider,
                )
                return f"=== Part {idx} ===\n{note}"

            max_workers = 2 if self._resolve_provider(provider) == "ollama" else min(5, len(limited_chunks))
            with ThreadPoolExecutor(max_workers=max_workers) as pool:
                chunk_notes = list(pool.map(_summarize_chunk, enumerate(limited_chunks, start=1)))
            combined_context = "\n\n".join(chunk_notes)

        prompt = (
            f"Analyze the following study material titled '{title}' and return a JSON object with this exact structure:\n"
            "{\n"
            '  "short_summary": "Concise 3-4 sentence overview.",\n'
            '  "detailed_summary": "Well-structured multi-paragraph summary.",\n'
            '  "key_points": ["Key point 1", "..."],\n'
            '  "chapter_summaries": [{"chapter": "Section Name", "summary": "..."}],\n'
            '  "definitions": [{"term": "Term", "definition": "..."}],\n'
            '  "revision_notes": "Clean bulleted markdown revision notes."\n'
            "}\n"
            "Only include information supported by the source text."
        )
        raw = self._generate(
            system_instruction="You are a precise academic study-guide generator. Output valid JSON only.",
            contents=f"{prompt}\n\n--- SOURCE TEXT ---\n{combined_context}",
            temperature=0.2,
            json_mode=True,
            max_output_tokens=2048,
            provider=provider,
        )
        return self._parse_json_model(raw, SummaryOutput)

    # ---------- 3. Quiz & Exam Generator ----------

    def generate_quiz(
        self,
        subject: str,
        topic: str | None,
        difficulty: str,
        num_questions: int,
        question_types: list[str],
        document_text: str | None = None,
        document_title: str | None = None,
        provider: str | None = None,
    ) -> GeneratedQuizOutput:
        types_str = ", ".join(question_types)
        source_section = ""
        if document_text:
            source_section = (
                f"\nBase questions strictly on '{document_title}':\n"
                f"--- DOCUMENT ---\n{document_text[:8000]}\n--- END DOCUMENT ---\n"
            )

        topic_clause = f" focused on '{topic}'" if topic else ""
        prompt = (
            f"Generate {num_questions} {difficulty}-difficulty questions for '{subject}'{topic_clause}.\n"
            f"Allowed question_type values: {types_str}.\n"
            "Rules:\n"
            "- multiple_choice: exactly 4 concise options; correct_answer matches one option verbatim.\n"
            "- true_false: options = ['True', 'False']; correct_answer = 'True' or 'False'.\n"
            "- short_answer: options = null; concise model answer in correct_answer.\n"
            "- Keep each explanation to 1-2 crisp sentences.\n"
            'Return JSON: {"questions": [{"question_type": "...", "question_text": "...", "options": [...] | null, "correct_answer": "...", "explanation": "..."}]}'
            f"{source_section}"
        )
        raw = self._generate(
            system_instruction="You are an expert educator creating rigorous, concise assessments. Output valid JSON only.",
            contents=prompt,
            temperature=0.35,
            json_mode=True,
            max_output_tokens=2400,
            provider=provider,
        )
        return self._parse_json_model(raw, GeneratedQuizOutput)

    # ---------- 4. Short-Answer AI Grading ----------

    def grade_short_answer(
        self,
        question_text: str,
        correct_answer: str,
        student_answer: str,
        provider: str | None = None,
    ) -> ShortAnswerGradeOutput:
        if not student_answer.strip():
            return ShortAnswerGradeOutput(is_correct=False, feedback="No answer was provided.")

        prompt = (
            "Evaluate the student's short answer against the expected answer.\n"
            f"Question: {question_text}\n"
            f"Expected Answer: {correct_answer}\n"
            f"Student Answer: {student_answer}\n\n"
            'Return JSON: {"is_correct": true | false, "feedback": "1-2 sentence constructive explanation"}'
        )
        raw = self._generate(
            system_instruction="You are a fair, accurate academic grader. Output valid JSON only.",
            contents=prompt,
            temperature=0.1,
            json_mode=True,
            provider=provider,
        )
        return self._parse_json_model(raw, ShortAnswerGradeOutput)

    # ---------- 5. Learning Progress Insights ----------

    def generate_learning_insights(
        self,
        performance_data: dict[str, Any],
        provider: str | None = None,
    ) -> LearningInsightsOutput:
        prompt = (
            "Analyze the student's REAL performance metrics below. "
            "Never invent statistics or reference subjects/scores not present in the data.\n\n"
            f"Performance Data:\n{json.dumps(performance_data, indent=2)}\n\n"
            "Return JSON strictly in this format:\n"
            "{\n"
            '  "weak_topics": ["..."],\n'
            '  "strong_topics": ["..."],\n'
            '  "recommended_revision": ["Specific topic or action to revise"],\n'
            '  "next_steps": ["Concrete next study step"],\n'
            '  "plan_summary": "A concise, encouraging personalized study plan paragraph."\n'
            "}"
        )
        raw = self._generate(
            system_instruction="You are an academic learning coach. Output valid JSON only.",
            contents=prompt,
            temperature=0.3,
            json_mode=True,
            provider=provider,
        )
        return self._parse_json_model(raw, LearningInsightsOutput)


ai_service = AIService()
