import DashboardLayout from "../../components/DashboardLayout.jsx";
import { useAuth } from "../../context/AuthContext.jsx";

export default function StudentDashboard() {
  const { user } = useAuth();

  return (
    <DashboardLayout title="Student Dashboard">
      <div className="card">
        <p>Welcome, {user.name}! Available quizzes will appear here.</p>
      </div>
    </DashboardLayout>
  );
}
