import Badge from './ui/Badge';

export default function QuizQuestionCard({ question, index, value, onChange }) {
  const typeLabel =
    question.question_type === 'multiple_choice'
      ? 'Multiple Choice'
      : question.question_type === 'true_false'
      ? 'True / False'
      : 'Short Answer';

  return (
    <div className="sm-card p-5 sm:p-6 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-accent tabular-nums">
          <span className="h-5 min-w-5 px-1.5 rounded-md bg-accent-soft border border-accent-border/70 inline-flex items-center justify-center text-[11px]">
            {index + 1}
          </span>
          Question {index + 1}
        </span>
        <Badge tone="neutral">{typeLabel}</Badge>
      </div>

      <p className="text-[15px] font-medium text-ink-strong leading-relaxed">
        {question.question_text}
      </p>

      {question.question_type === 'short_answer' ? (
        <textarea
          rows={3}
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Write your answer..."
          className="sm-textarea"
        />
      ) : (
        <div className="space-y-2">
          {(question.options || []).map((option, optIdx) => {
            const selected = value === option;
            const letter = String.fromCharCode(65 + optIdx);
            return (
              <label
                key={option}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl border cursor-pointer transition-all duration-150 ${
                  selected
                    ? 'border-accent bg-accent-soft text-ink-strong shadow-[0_0_0_1px_rgba(37,78,219,0.2)]'
                    : 'border-line hover:border-line-strong hover:bg-canvas text-ink'
                }`}
              >
                <input
                  type="radio"
                  name={`question-${question.id}`}
                  value={option}
                  checked={selected}
                  onChange={() => onChange(option)}
                  className="sr-only"
                />
                <span
                  className={`h-6 w-6 rounded-md text-[11px] font-semibold flex items-center justify-center shrink-0 border transition-colors ${
                    selected
                      ? 'bg-accent text-white border-accent'
                      : 'bg-surface text-ink-muted border-line'
                  }`}
                >
                  {question.question_type === 'multiple_choice' ? letter : selected ? '✓' : ''}
                </span>
                <span className="text-[13.5px] leading-snug">{option}</span>
              </label>
            );
          })}
        </div>
      )}
    </div>
  );
}
