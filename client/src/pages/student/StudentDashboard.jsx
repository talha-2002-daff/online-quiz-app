import { useEffect, useState } from "react";
import DashboardLayout from "../../components/DashboardLayout.jsx";
import useDashboardMessage from "../../hooks/useDashboardMessage.js";
import api, { getErrorMessage } from "../../api/client.js";

export default function StudentDashboard() {
  const { message, error } = useDashboardMessage("student");
  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState("");

  useEffect(function loadQuizzes() {
    let active = true;

    api
      .get("/quizzes/available")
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

  return (
    <DashboardLayout title="Student Dashboard">
      <div className="card">
        {error && <div className="alert alert-error">{error}</div>}
        {!error && <p>{message || "Loading..."}</p>}
      </div>

      <div className="section-header">
        <h3>Available Quizzes</h3>
      </div>

      {listError && <div className="alert alert-error">{listError}</div>}
      {loading && <p className="muted">Loading quizzes...</p>}

      {!loading && quizzes.length === 0 && !listError && (
        <div className="card empty-state">No quizzes are available yet. Please check back later.</div>
      )}

      <div className="quiz-list">
        {quizzes.map((quiz) => (
          <div key={quiz._id} className="quiz-card">
            <h4>{quiz.title}</h4>
            <p className="muted">By {quiz.teacherName}</p>
            <p className="muted">
              {quiz.timeLimit} minutes · {quiz.questionCount}{" "}
              {quiz.questionCount === 1 ? "question" : "questions"}
            </p>
          </div>
        ))}
      </div>
    </DashboardLayout>
  );
}
