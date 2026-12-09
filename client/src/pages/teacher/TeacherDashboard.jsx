import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import DashboardLayout from "../../components/DashboardLayout.jsx";
import useDashboardMessage from "../../hooks/useDashboardMessage.js";
import api, { getErrorMessage } from "../../api/client.js";

const MIN_QUESTIONS_TO_PUBLISH = 3;

function publishButtonLabel(quiz, busyAction) {
  if (busyAction === "publish") return "Publishing...";
  if (busyAction === "unpublish") return "Unpublishing...";
  return quiz.isPublished ? "Unpublish" : "Publish";
}

export default function TeacherDashboard() {
  const { message, error } = useDashboardMessage("teacher");
  const location = useLocation();
  const navigate = useNavigate();

  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState("");
  const [success, setSuccess] = useState(location.state?.message || "");
  const [busy, setBusy] = useState({ id: null, action: "" });

  useEffect(
    function clearNavigationMessage() {
      if (location.state?.message) {
        navigate(location.pathname, { replace: true, state: null });
      }
    },
    [location, navigate]
  );

  useEffect(function loadQuizzes() {
    let active = true;

    api
      .get("/quizzes/mine")
      .then(function onLoaded({ data }) {
        if (active) setQuizzes(data.quizzes);
      })
      .catch(function onError(err) {
        if (active && err.response?.status !== 401) setListError(getErrorMessage(err));
      })
      .finally(function done() {
        if (active) setLoading(false);
      });

    return function cancel() {
      active = false;
    };
  }, []);

  async function handleDelete(quiz) {
    if (!window.confirm(`Delete "${quiz.title}"? This cannot be undone.`)) return;

    setBusy({ id: quiz._id, action: "delete" });
    setSuccess("");
    setListError("");
    try {
      const { data } = await api.delete(`/quizzes/${quiz._id}`);
      setQuizzes((current) => current.filter((item) => item._id !== quiz._id));
      setSuccess(data.message);
    } catch (err) {
      if (err.response?.status !== 401) setListError(getErrorMessage(err));
    } finally {
      setBusy({ id: null, action: "" });
    }
  }

  async function handleTogglePublish(quiz) {
    const action = quiz.isPublished ? "unpublish" : "publish";

    setBusy({ id: quiz._id, action });
    setSuccess("");
    setListError("");
    try {
      const { data } = await api.patch(`/quizzes/${quiz._id}/${action}`);
      setQuizzes((current) => current.map((item) => (item._id === quiz._id ? data.quiz : item)));
      setSuccess(data.message);
    } catch (err) {
      if (err.response?.status !== 401) setListError(getErrorMessage(err));
    } finally {
      setBusy({ id: null, action: "" });
    }
  }

  return (
    <DashboardLayout title="Teacher Dashboard">
      <div className="card">
        {error && <div className="alert alert-error">{error}</div>}
        {!error && <p>{message || "Loading..."}</p>}
      </div>

      <div className="section-header">
        <h3>My Quizzes</h3>
        <Link to="/teacher/quizzes/new" className="btn btn-primary btn-link">
          + Create quiz
        </Link>
      </div>

      {success && <div className="alert alert-success">{success}</div>}
      {listError && <div className="alert alert-error">{listError}</div>}

      {loading && <p className="muted">Loading quizzes...</p>}

      {!loading && quizzes.length === 0 && !listError && (
        <div className="card empty-state">You have not created any quizzes yet.</div>
      )}

      <div className="quiz-list">
        {quizzes.map((quiz) => {
          const isBusy = busy.id === quiz._id;
          const canPublish = quiz.questionCount >= MIN_QUESTIONS_TO_PUBLISH;

          return (
            <div key={quiz._id} className="quiz-card">
              <div className="quiz-card-header">
                <h4>{quiz.title}</h4>
                <span className={`badge ${quiz.isPublished ? "badge-published" : "badge-draft"}`}>
                  {quiz.isPublished ? "Published" : "Draft"}
                </span>
              </div>
              <p className="muted">
                {quiz.timeLimit} minutes · {quiz.questionCount}{" "}
                {quiz.questionCount === 1 ? "question" : "questions"}
              </p>

              {quiz.isLocked && (
                <p className="lock-note">
                  🔒 {quiz.attemptCount} {quiz.attemptCount === 1 ? "attempt" : "attempts"} — questions
                  are locked and the quiz cannot be deleted.
                </p>
              )}
              {!quiz.isPublished && !canPublish && (
                <p className="hint">
                  Add at least {MIN_QUESTIONS_TO_PUBLISH} questions to publish this quiz.
                </p>
              )}

              <div className="quiz-card-actions">
                <button
                  type="button"
                  className={`btn btn-small ${quiz.isPublished ? "btn-secondary" : "btn-success"}`}
                  onClick={() => handleTogglePublish(quiz)}
                  disabled={isBusy || (!quiz.isPublished && !canPublish)}
                >
                  {publishButtonLabel(quiz, isBusy ? busy.action : "")}
                </button>
                <Link to={`/teacher/quizzes/${quiz._id}/edit`} className="btn btn-secondary btn-small btn-link">
                  Edit
                </Link>
                <button
                  type="button"
                  className="btn btn-danger btn-small"
                  onClick={() => handleDelete(quiz)}
                  disabled={isBusy || quiz.isLocked}
                  title={quiz.isLocked ? "Quizzes with attempts cannot be deleted" : undefined}
                >
                  {isBusy && busy.action === "delete" ? "Deleting..." : "Delete"}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </DashboardLayout>
  );
}
