const OPTION_LABELS = ["A", "B", "C", "D"];

export default function QuestionEditor({ number, question, onChange, onRemove, disabled }) {
  function handleOptionChange(index, value) {
    const options = [...question.options];
    options[index] = value;
    onChange({ options });
  }

  return (
    <div className="question-card">
      <div className="question-header">
        <h4>Question {number}</h4>
        <button type="button" className="btn btn-danger btn-small" onClick={onRemove} disabled={disabled}>
          Remove
        </button>
      </div>

      <label htmlFor={`text-${question.key}`}>Question text</label>
      <textarea
        id={`text-${question.key}`}
        rows={2}
        value={question.text}
        onChange={(event) => onChange({ text: event.target.value })}
        disabled={disabled}
      />

      <p className="field-label">Options — select the correct answer</p>
      {question.options.map((option, index) => (
        <div
          key={index}
          className={`option-row ${question.correctAnswer === index ? "option-correct" : ""}`}
        >
          <input
            type="radio"
            name={`correct-${question.key}`}
            checked={question.correctAnswer === index}
            onChange={() => onChange({ correctAnswer: index })}
            disabled={disabled}
            aria-label={`Mark option ${OPTION_LABELS[index]} as correct`}
          />
          <span className="option-letter">{OPTION_LABELS[index]}</span>
          <input
            type="text"
            placeholder={`Option ${OPTION_LABELS[index]}`}
            value={option}
            onChange={(event) => handleOptionChange(index, event.target.value)}
            disabled={disabled}
          />
        </div>
      ))}
    </div>
  );
}
