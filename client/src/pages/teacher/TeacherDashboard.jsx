import DashboardLayout from "../../components/DashboardLayout.jsx";
import useDashboardMessage from "../../hooks/useDashboardMessage.js";

export default function TeacherDashboard() {
  const { message, error } = useDashboardMessage("teacher");

  return (
    <DashboardLayout title="Teacher Dashboard">
      <div className="card">
        {error && <div className="alert alert-error">{error}</div>}
        {!error && <p>{message || "Loading..."}</p>}
        <p className="muted">Your quizzes will appear here.</p>
      </div>
    </DashboardLayout>
  );
}
