import DashboardLayout from "../../components/DashboardLayout.jsx";
import useDashboardMessage from "../../hooks/useDashboardMessage.js";

export default function StudentDashboard() {
  const { message, error } = useDashboardMessage("student");

  return (
    <DashboardLayout title="Student Dashboard">
      <div className="card">
        {error && <div className="alert alert-error">{error}</div>}
        {!error && <p>{message || "Loading..."}</p>}
        <p className="muted">Available quizzes will appear here.</p>
      </div>
    </DashboardLayout>
  );
}
