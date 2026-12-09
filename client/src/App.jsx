import { Navigate, Route, Routes } from "react-router-dom";
import { homePathFor, useAuth } from "./context/AuthContext.jsx";
import { GuestRoute, ProtectedRoute } from "./components/ProtectedRoute.jsx";
import Login from "./pages/Login.jsx";
import Register from "./pages/Register.jsx";
import StudentDashboard from "./pages/student/StudentDashboard.jsx";
import TeacherDashboard from "./pages/teacher/TeacherDashboard.jsx";
import QuizEditor from "./pages/teacher/QuizEditor.jsx";

export default function App() {
  const { user, status, logout, retrySessionCheck } = useAuth();

  if (status === "checking") {
    return (
      <div className="center-screen">
        <div className="spinner" />
        <p>Checking your session...</p>
      </div>
    );
  }

  if (status === "error") {
    return (
      <div className="center-screen">
        <p>Cannot reach the server to verify your session.</p>
        <div className="button-row">
          <button type="button" className="btn btn-primary" onClick={retrySessionCheck}>
            Try again
          </button>
          <button type="button" className="btn btn-secondary" onClick={logout}>
            Log out
          </button>
        </div>
      </div>
    );
  }

  return (
    <Routes>
      <Route path="/login" element={<GuestRoute><Login /></GuestRoute>} />
      <Route path="/register" element={<GuestRoute><Register /></GuestRoute>} />
      <Route
        path="/student"
        element={<ProtectedRoute roles={["student"]}><StudentDashboard /></ProtectedRoute>}
      />
      <Route
        path="/teacher"
        element={<ProtectedRoute roles={["teacher"]}><TeacherDashboard /></ProtectedRoute>}
      />
      <Route
        path="/teacher/quizzes/new"
        element={<ProtectedRoute roles={["teacher"]}><QuizEditor /></ProtectedRoute>}
      />
      <Route
        path="/teacher/quizzes/:id/edit"
        element={<ProtectedRoute roles={["teacher"]}><QuizEditor /></ProtectedRoute>}
      />
      <Route path="*" element={<Navigate to={homePathFor(user)} replace />} />
    </Routes>
  );
}
