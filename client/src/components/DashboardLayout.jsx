import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

export default function DashboardLayout({ title, children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate("/login", { replace: true });
  }

  return (
    <div className="layout">
      <header className="topbar">
        <span className="brand">Online Quiz</span>
        <div className="topbar-right">
          <span className="user-info">
            {user.name} <span className={`badge badge-${user.role}`}>{user.role}</span>
          </span>
          <button type="button" className="btn btn-outline" onClick={handleLogout}>
            Log out
          </button>
        </div>
      </header>
      <main className="content">
        <h2>{title}</h2>
        {children}
      </main>
    </div>
  );
}
