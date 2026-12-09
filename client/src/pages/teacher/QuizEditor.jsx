import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import DashboardLayout from "../../components/DashboardLayout.jsx";
import QuestionEditor from "../../components/QuestionEditor.jsx";
import api, { getErrorMessage } from "../../api/client.js";

let keyCounter = 0;

function nextKey() {
  keyCounter += 1;
  return `new-${keyCounter}`;
}

function createEmptyQuestion() {
  return { key: nextKey(), text: "", options: ["", "", "", ""], correctAnswer: null };
}

const MIN_QUESTIONS_TO_PUBLISH = 3;

function validateQuiz(title, timeLimit, questions, isPublished) {
  const errors = [];

  if (isPublished && questions.length < MIN_QUESTIONS_TO_PUBLISH) {
    errors.push(
      `A published quiz must keep at least ${MIN_QUESTIONS_TO_PUBLISH} questions. Unpublish it first to remove more.`
    );
  }
  const minutes = Number(timeLimit);

  if (!title.trim()) errors.push("Quiz title is required.");
  if (title.trim().length > 100) errors.push("Quiz title cannot exceed 100 characters.");
  if (!Number.isInteger(minutes) || minutes < 10 || minutes > 20) {
    errors.push("Time limit must be a whole number between 10 and 20 minutes.");
  }

  questions.forEach(function checkQuestion(question, index) {
    const label = `Question ${index + 1}`;
    const options = question.options.map((option) => option.trim());

    if (!question.text.trim()) errors.push(`${label}: question text is required.`);
    if (options.some((option) => !option)) errors.push(`${label}: all four options must have text.`);
    if (new Set(options.map((option) => option.toLowerCase())).size !== options.length) {
      errors.push(`${label}: the four options must be different.`);
    }
    if (question.correctAnswer === null) errors.push(`${label}: select the correct answer.`);
  });

  return errors;
}

export default function QuizEditor() {
  const { id } = useParams();
  const isEditing = Boolean(id);
  const navigate = useNavigate();

  const [title, setTitle] = useState("");
  const [timeLimit, setTimeLimit] = useState("15");
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(isEditing);
  const [loadError, setLoadError] = useState("");
  const [errors, setErrors] = useState([]);
  const [saving, setSaving] = useState(false);
  const [isPublished, setIsPublished] = useState(false);
  const [isLocked, setIsLocked] = useState(false);
  const [attemptCount, setAttemptCount] = useState(0);

  useEffect(
    function loadQuiz() {
      if (!isEditing) return;
      let active = true;

      api
        .get(`/quizzes/${id}`)
        .then(function onLoaded({ data }) {
          if (!active) return;
          setTitle(data.quiz.title);
          setTimeLimit(String(data.quiz.timeLimit));
          setIsPublished(data.quiz.isPublished);
          setIsLocked(data.isLocked);
          setAttemptCount(data.attemptCount);
          setQuestions(
            data.quiz.questions.map((question) => ({
              key: question._id,
              _id: question._id,
              text: question.text,
              options: [...question.options],
              correctAnswer: question.correctAnswer,
            }))
          );
        })
        .catch(function onError(err) {
          if (active && err.response?.status !== 401) setLoadError(getErrorMessage(err));
        })
        .finally(function done() {
          if (active) setLoading(false);
        });

      return function cancel() {
        active = false;
      };
    },
    [id, isEditing]
  );

  function addQuestion() {
    setQuestions([...questions, createEmptyQuestion()]);
  }

  function updateQuestion(key, changes) {
    setQuestions(questions.map((question) => (question.key === key ? { ...question, ...changes } : question)));
  }

  function removeQuestion(key) {
    setQuestions(questions.filter((question) => question.key !== key));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const validationErrors = validateQuiz(title, timeLimit, questions, isPublished);
    setErrors(validationErrors);
    if (validationErrors.length > 0) {
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    const payload = isLocked
      ? { title: title.trim() }
      : {
          title: title.trim(),
          timeLimit: Number(timeLimit),
          questions: questions.map((question) => ({
            _id: question._id,
            text: question.text.trim(),
            options: question.options.map((option) => option.trim()),
            correctAnswer: question.correctAnswer,
          })),
        };

    setSaving(true);
    try {
      const { data } = isEditing
        ? await api.put(`/quizzes/${id}`, payload)
        : await api.post("/quizzes", payload);
      navigate("/teacher", { replace: true, state: { message: data.message } });
    } catch (err) {
      if (err.response?.status !== 401) {
        setErrors([getErrorMessage(err)]);
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    } finally {
      setSaving(false);
    }
  }

  const pageTitle = isEditing ? "Edit Quiz" : "Create Quiz";

  if (loading) {
    return (
      <DashboardLayout title={pageTitle}>
        <div className="card">Loading quiz...</div>
      </DashboardLayout>
    );
  }

  if (loadError) {
    return (
      <DashboardLayout title={pageTitle}>
        <div className="alert alert-error">{loadError}</div>
        <p><Link to="/teacher">Back to dashboard</Link></p>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title={pageTitle}>
      <p><Link to="/teacher">← Back to dashboard</Link></p>

      <form className="quiz-form" onSubmit={handleSubmit} noValidate>
        {isLocked && (
          <div className="alert alert-info alert-block">
            🔒 This quiz has {attemptCount} student {attemptCount === 1 ? "attempt" : "attempts"}. To keep
            results consistent, its questions and time limit can no longer be changed. You can still
            edit the title.
          </div>
        )}

        {errors.length > 0 && (
          <div className="alert alert-error">
            <ul className="error-list">
              {errors.map((message) => (
                <li key={message}>{message}</li>
              ))}
            </ul>
          </div>
        )}

        <div className="card form-card">
          <label htmlFor="title">Quiz title</label>
          <input
            id="title"
            type="text"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            disabled={saving}
          />

          <label htmlFor="timeLimit">Time limit (minutes, 10–20)</label>
          <input
            id="timeLimit"
            type="number"
            min={10}
            max={20}
            step={1}
            value={timeLimit}
            onChange={(event) => setTimeLimit(event.target.value)}
            disabled={saving || isLocked}
          />
        </div>

        <div className="section-header">
          <h3>Questions ({questions.length})</h3>
        </div>

        {questions.length === 0 && (
          <p className="muted">No questions yet. Add your first question below.</p>
        )}

        {questions.map((question, index) => (
          <QuestionEditor
            key={question.key}
            number={index + 1}
            question={question}
            onChange={(changes) => updateQuestion(question.key, changes)}
            onRemove={() => removeQuestion(question.key)}
            disabled={saving || isLocked}
          />
        ))}

        {isPublished && !isLocked && (
          <p className="hint">
            This quiz is published, so it must keep at least {MIN_QUESTIONS_TO_PUBLISH} questions.
          </p>
        )}

        <div className="form-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={addQuestion}
            disabled={saving || isLocked}
          >
            + Add question
          </button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? "Saving..." : isEditing ? "Save changes" : "Create quiz"}
          </button>
        </div>
      </form>
    </DashboardLayout>
  );
}
