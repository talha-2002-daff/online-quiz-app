import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { homePathFor, useAuth } from "../context/AuthContext.jsx";
import { getErrorMessage } from "../api/client.js";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validate(form) {
  if (!form.name.trim()) return "Please enter your name.";
  if (form.name.trim().length > 50) return "Name cannot exceed 50 characters.";
  if (!EMAIL_PATTERN.test(form.email.trim())) return "Please enter a valid email address.";
  if (form.password.length < 8) return "Password must be at least 8 characters.";
  if (form.password.length > 72) return "Password cannot exceed 72 characters.";
  if (form.password !== form.confirmPassword) return "Passwords do not match.";
  return "";
}

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "", confirmPassword: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function handleChange(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const validationError = validate(form);
    setError(validationError);
    if (validationError) return;

    setLoading(true);
    try {
      const user = await register(form.name.trim(), form.email.trim(), form.password);
      navigate(homePathFor(user), { replace: true });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-page">
      <form className="auth-card" onSubmit={handleSubmit} noValidate>
        <h1>Online Quiz</h1>
        <p className="subtitle">Create a student account</p>

        {error && <div className="alert alert-error">{error}</div>}

        <label htmlFor="name">Full name</label>
        <input id="name" name="name" type="text" autoComplete="name"
          value={form.name} onChange={handleChange} disabled={loading} />

        <label htmlFor="email">Email</label>
        <input id="email" name="email" type="email" autoComplete="email"
          value={form.email} onChange={handleChange} disabled={loading} />

        <label htmlFor="password">Password</label>
        <input id="password" name="password" type="password" autoComplete="new-password"
          value={form.password} onChange={handleChange} disabled={loading} />
        <small className="hint">At least 8 characters</small>

        <label htmlFor="confirmPassword">Confirm password</label>
        <input id="confirmPassword" name="confirmPassword" type="password" autoComplete="new-password"
          value={form.confirmPassword} onChange={handleChange} disabled={loading} />

        <button type="submit" className="btn btn-primary" disabled={loading}>
          {loading ? "Creating account..." : "Register"}
        </button>

        <p className="auth-footer">
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </form>
    </div>
  );
}
