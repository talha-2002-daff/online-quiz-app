import DashboardLayout from "../../components/DashboardLayout.jsx";
import { useAuth } from "../../context/AuthContext.jsx";

export default function TeacherDashboard() {
  const { user } = useAuth();

  return (
    <DashboardLayout title="Teacher Dashboard">
      <div className="card">
        <p>Welcome, {user.name}! Your quizzes will appear here.</p>
      </div>
    </DashboardLayout>
  );
}
