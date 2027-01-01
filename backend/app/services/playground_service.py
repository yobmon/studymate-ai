import json
from pathlib import PurePosixPath
from typing import Any, Literal
from fastapi import HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session
from app.models.models import PlaygroundFile, PlaygroundProject
from app.schemas.schemas import (
    AgentToolStep,
    PlaygroundAgentResponse,
    PlaygroundChatResponse,
    PlaygroundFileOut,
)
from app.services.ai_service import ai_service

ALLOWED_EXTENSIONS = {".js", ".html", ".css", ".json", ".py"}

PYTHON_STARTER_FILES: list[tuple[str, str, str]] = [
    (
        "main.py",
        "python",
        """# Python Playground (runs in browser via Pyodide WebAssembly)

def binary_search(nums, target):
    left, right = 0, len(nums) - 1
    while left <= right:
        mid = (left + right) // 2
        if nums[mid] == target:
            return mid
        if nums[mid] < target:
            left = mid + 1
        else:
            right = mid - 1
    return -1

numbers = [2, 5, 8, 12, 16, 23, 38, 56]
target = 23
index = binary_search(numbers, target)
print(f"Found {target} at index {index}")
""",
    ),
]

STARTER_FILES: list[tuple[str, str, str]] = [
    (
        "index.html",
        "html",
        """<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>StudyMate Playground</title>
</head>
<body>
  <main class="card">
    <h1>Hello, Playground</h1>
    <p>Edit HTML, CSS, and JavaScript or ask the AI assistant for help.</p>
    <button id="counter-btn">Clicked 0 times</button>
  </main>
</body>
</html>
""",
    ),
    (
        "styles.css",
        "css",
        """body {
  font-family: system-ui, -apple-system, sans-serif;
  background: #f7f7f5;
  color: #18181b;
  display: grid;
  place-items: center;
  min-height: 100vh;
  margin: 0;
}

.card {
  background: #ffffff;
  border: 1px solid #e6e6e2;
  border-radius: 12px;
  padding: 28px;
  max-width: 420px;
  text-align: center;
}

button {
  margin-top: 12px;
  background: #1d4ed8;
  color: #ffffff;
  border: 0;
  border-radius: 8px;
  padding: 10px 16px;
  font-weight: 500;
  cursor: pointer;
}

button:hover {
  background: #1e40af;
}
""",
    ),
    (
        "script.js",
        "javascript",
        """const btn = document.getElementById('counter-btn');
let count = 0;

if (btn) {
  btn.addEventListener('click', () => {
    count += 1;
    btn.textContent = `Clicked ${count} times`;
    console.log(`Button clicked: ${count}`);
  });
}
""",
    ),
]


def detect_language(path: str) -> str:
    ext = PurePosixPath(path.lower()).suffix
    return {
        ".js": "javascript",
        ".html": "html",
        ".css": "css",
        ".json": "json",
        ".py": "python",
    }.get(ext, "plaintext")


def validate_file_path(raw_path: str) -> str:
    cleaned = raw_path.strip().replace("\\", "/").lstrip("/")
    if not cleaned or ".." in cleaned.split("/") or cleaned.startswith("."):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid file path.",
        )
    ext = PurePosixPath(cleaned.lower()).suffix
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only .js, .html, .css, .json, and .py files are supported.",
        )
    return cleaned


class _ChatAIOutput(BaseModel):
    reply: str
    suggested_file: str | None = None
    suggested_code: str | None = None


class _AgentAction(BaseModel):
    model_config = {"extra": "ignore"}

    tool: str
    path: str | None = None
    content: str | None = None


class _AgentAIOutput(BaseModel):
    model_config = {"extra": "ignore"}

    explanation: str = "Updated project files."
    actions: list[_AgentAction] = Field(default_factory=list)


def _format_project_context(project: PlaygroundProject, active_path: str | None, console_errors: list[str]) -> str:
    files_block = []
    for f in project.files:
        marker = " (ACTIVE)" if f.path == active_path else ""
        files_block.append(f"--- FILE: {f.path}{marker} ---\n{f.content[:6000]}")
    errors_block = "\n".join(console_errors[-10:]) if console_errors else "None"
    return (
        f"Project: {project.name} (language={project.language})\n"
        f"Active file: {active_path or 'None'}\n"
        f"Console errors:\n{errors_block}\n\n"
        + "\n\n".join(files_block)
    )


def run_playground_chat(
    project: PlaygroundProject,
    message: str,
    active_file_path: str | None,
    console_errors: list[str],
    history: list[dict[str, str]],
    provider: str | None,
) -> PlaygroundChatResponse:
    context = _format_project_context(project, active_file_path, console_errors)
    system_instruction = (
        "You are StudyMate's patient programming tutor in CHAT MODE. "
        "Teach the student clearly, explain concepts, identify bugs, and suggest improvements. "
        "NEVER assume you are editing files directly. If you provide a code fix for a file, "
        "put the complete updated file content in 'suggested_code' and the filename in 'suggested_file' "
        "so the student can choose whether to click 'Apply to Editor'. "
        'Return JSON: {"reply": "clear explanation", "suggested_file": "script.js" | null, "suggested_code": "..." | null}'
    )
    history_text = "\n".join(f"{m['role'].upper()}: {m['content']}" for m in history[-6:])
    prompt = (
        f"{context}\n\n"
        + (f"Recent chat:\n{history_text}\n\n" if history_text else "")
        + f"Student question: {message}"
    )
    raw = ai_service._generate(
        system_instruction=system_instruction,
        contents=prompt,
        temperature=0.35,
        json_mode=True,
        max_output_tokens=1600,
        provider=provider,
    )
    parsed: _ChatAIOutput = ai_service._parse_json_model(raw, _ChatAIOutput)
    return PlaygroundChatResponse(
        reply=parsed.reply,
        suggested_file=parsed.suggested_file,
        suggested_code=parsed.suggested_code,
    )


def run_playground_agent(
    db: Session,
    project: PlaygroundProject,
    instruction: str,
    active_file_path: str | None,
    console_errors: list[str],
    provider: str | None,
) -> PlaygroundAgentResponse:
    context = _format_project_context(project, active_file_path, console_errors)
    lang_note = (
        "This is a Python project running in the browser via Pyodide (WebAssembly) with main.py as the entry point. "
        "Use .py files and Python standard library modules only."
        if project.language == "python"
        else "This is a web project (HTML/CSS/JS). Keep index.html clean (CSS and JS files are auto-injected by the live preview)."
    )
    system_instruction = (
        "You are StudyMate's autonomous coding agent in AGENT MODE. "
        "Analyze the student's request and existing project files, then return a list of tool actions to fulfill the request.\n"
        "Available tools:\n"
        '- "create_file": {"tool": "create_file", "path": "main.py", "content": "full file content"}\n'
        '- "update_file": {"tool": "update_file", "path": "main.py", "content": "full updated file content"}\n'
        '- "delete_file": {"tool": "delete_file", "path": "old.py"}\n'
        '- "read_file": {"tool": "read_file", "path": "main.py"}\n'
        '- "list_files": {"tool": "list_files"}\n'
        '- "analyze_code": {"tool": "analyze_code", "path": "main.py"}\n'
        '- "get_console_errors": {"tool": "get_console_errors"}\n'
        '- "run_project": {"tool": "run_project"}\n\n'
        "Rules:\n"
        "- Only use .js, .html, .css, .json, or .py paths.\n"
        f"- {lang_note}\n"
        "- Preserve unrelated student code when updating existing files.\n"
        "- For create_file/update_file, always provide the complete file content in 'content'.\n"
        "- Explain what you changed and why so the student learns.\n"
        'Return JSON: {"explanation": "...", "actions": [...]}'
    )
    prompt = f"{context}\n\nStudent request: {instruction}"
    raw = ai_service._generate(
        system_instruction=system_instruction,
        contents=prompt,
        temperature=0.25,
        json_mode=True,
        max_output_tokens=6000,
        provider=provider,
    )
    parsed: _AgentAIOutput = ai_service._parse_json_model(raw, _AgentAIOutput)

    activity_logs: list[str] = [
        "Understanding request...",
        "Analyzing project...",
    ]
    tool_steps: list[AgentToolStep] = []
    changed_files: list[str] = []

    file_by_path: dict[str, PlaygroundFile] = {f.path: f for f in project.files}

    for action in parsed.actions[:12]:
        if action.tool in ("list_files", "get_console_errors", "read_file", "analyze_code"):
            tool_steps.append(AgentToolStep(tool=action.tool, target=action.path, status="ok"))
            continue

        if action.tool == "run_project":
            activity_logs.append("Running project...")
            tool_steps.append(AgentToolStep(tool="run_project", status="ok"))
            continue

        if not action.path:
            continue

        safe_path = validate_file_path(action.path)

        if action.tool == "create_file":
            content = action.content or ""
            if safe_path in file_by_path:
                file_by_path[safe_path].content = content
                activity_logs.append(f"Updating {safe_path}...")
            else:
                new_file = PlaygroundFile(
                    project_id=project.id,
                    path=safe_path,
                    language=detect_language(safe_path),
                    content=content,
                )
                db.add(new_file)
                file_by_path[safe_path] = new_file
                activity_logs.append(f"Creating {safe_path}...")
            if safe_path not in changed_files:
                changed_files.append(safe_path)
            tool_steps.append(AgentToolStep(tool="create_file", target=safe_path, status="ok"))

        elif action.tool == "update_file":
            content = action.content or ""
            if safe_path in file_by_path:
                file_by_path[safe_path].content = content
            else:
                new_file = PlaygroundFile(
                    project_id=project.id,
                    path=safe_path,
                    language=detect_language(safe_path),
                    content=content,
                )
                db.add(new_file)
                file_by_path[safe_path] = new_file
            activity_logs.append(f"Updating {safe_path}...")
            if safe_path not in changed_files:
                changed_files.append(safe_path)
            tool_steps.append(AgentToolStep(tool="update_file", target=safe_path, status="ok"))

        elif action.tool == "delete_file":
            existing = file_by_path.get(safe_path)
            # Safeguard: never delete the last remaining file in a project
            if existing and len(file_by_path) > 1:
                db.delete(existing)
                del file_by_path[safe_path]
                activity_logs.append(f"Removing {safe_path}...")
                if safe_path not in changed_files:
                    changed_files.append(safe_path)
                tool_steps.append(AgentToolStep(tool="delete_file", target=safe_path, status="ok"))

    db.commit()
    db.refresh(project)

    activity_logs.append("Updating preview...")
    activity_logs.append("Completed successfully.")

    return PlaygroundAgentResponse(
        explanation=parsed.explanation,
        activity_logs=activity_logs,
        tool_steps=tool_steps,
        changed_files=changed_files,
        files=[PlaygroundFileOut.model_validate(f) for f in project.files],
        run_preview=True,
    )
