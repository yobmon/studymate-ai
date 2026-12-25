export default function QuizQuestionCard({ question, index, value, onChange }) {
  const typeLabel =
    question.question_type === 'multiple_choice'
      ? 'Multiple Choice'
      : question.question_type === 'true_false'
      ? 'True / False'
      : 'Short Answer';

  return (
    <div className="bg-white rounded-xl border border-[#E6E6E2] p-5 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[12px] font-semibold text-[#1D4ED8] tabular-nums">
          Question {index + 1}
        </span>
        <span className="text-[11.5px] font-medium px-2 py-0.5 rounded-md bg-[#F1F1EE] text-[#52525B]">
          {typeLabel}
        </span>
      </div>

      <p className="text-[15px] font-medium text-[#18181B] leading-relaxed">{question.question_text}</p>

      {question.question_type === 'short_answer' ? (
        <textarea
          rows={3}
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Write your answer..."
          className="w-full rounded-lg border border-[#E6E6E2] px-3 py-2 text-[13.5px] text-[#18181B] placeholder:text-[#A1A1AA] focus:outline-none focus:border-[#1D4ED8]"
        />
      ) : (
        <div className="space-y-2">
          {(question.options || []).map((option) => {
            const selected = value === option;
            return (
              <label
                key={option}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-lg border cursor-pointer transition-colors ${
                  selected
                    ? 'border-[#1D4ED8] bg-[#EFF6FF] text-[#18181B]'
                    : 'border-[#E6E6E2] hover:border-[#D4D4CE] hover:bg-[#F7F7F5] text-[#3F3F46]'
                }`}
              >
                <input
                  type="radio"
                  name={`question-${question.id}`}
                  value={option}
                  checked={selected}
                  onChange={() => onChange(option)}
                  className="h-4 w-4 accent-[#1D4ED8]"
                />
                <span className="text-[13.5px]">{option}</span>
              </label>
            );
          })}
        </div>
      )}
    </div>
  );
}
