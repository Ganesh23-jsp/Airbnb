import { useState } from "react";
import { api } from "../../api.js";
import { useAuth } from "../../lib/auth.jsx";
import { useUi } from "../../lib/ui.jsx";
import Modal from "../Modal.jsx";
import { ErrorNote } from "../Feedback.jsx";
import { MailIcon, UserIcon } from "../Icons.jsx";
import GoogleButton from "./GoogleButton.jsx";

const looksLikeEmail = (text) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text);

export default function SignupModal({ then }) {
  const { login } = useAuth();
  const { openModal, closeModal } = useUi();
  const [form, setForm] = useState({ name: "", email: "", password: "", confirm: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const change = (key) => (event) => setForm({ ...form, [key]: event.target.value });

  const finish = (data) => {
    login(data.token, data.user);
    closeModal();
    if (then) then(data.user);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    const name = form.name.trim();
    const email = form.email.trim();

    if (!name) return setError("Enter your full name");
    if (!looksLikeEmail(email)) return setError("Enter a valid email address");
    if (form.password.length < 8) return setError("Password must be at least 8 characters");
    if (form.password !== form.confirm) return setError("The two passwords do not match");

    setBusy(true);

    try {
      await api("/api/auth/signup", { method: "POST", body: { name, email, password: form.password } });
      finish(await api("/api/auth/login", { method: "POST", body: { email, password: form.password } }));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleGoogle = async (credential) => {
    setError("");

    try {
      finish(await api("/api/auth/google", { method: "POST", body: { credential } }));
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <Modal eyebrow="airbnb account" title="Create your account" onClose={closeModal}>
      <form className="modal-body" onSubmit={handleSubmit} noValidate>
        <p className="muted">A little closer to your next favourite place.</p>

        <label className="field">
          <span>Full name</span>
          <span className="input-icon">
            <UserIcon size={16} />
            <input
              type="text"
              autoComplete="name"
              placeholder="First and last name"
              value={form.name}
              onChange={change("name")}
            />
          </span>
        </label>

        <label className="field">
          <span>Email address</span>
          <span className="input-icon">
            <MailIcon size={16} />
            <input
              type="email"
              autoComplete="email"
              placeholder="name@example.com"
              value={form.email}
              onChange={change("email")}
            />
          </span>
        </label>

        <label className="field">
          <span>Password</span>
          <input
            type="password"
            autoComplete="new-password"
            placeholder="At least 8 characters"
            value={form.password}
            onChange={change("password")}
          />
        </label>

        <label className="field">
          <span>Confirm password</span>
          <input
            type="password"
            autoComplete="new-password"
            placeholder="Re-enter your password"
            value={form.confirm}
            onChange={change("confirm")}
          />
        </label>

        <ErrorNote message={error} />

        <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
          {busy ? "Creating account..." : "Create account"}
        </button>

        <GoogleButton onCredential={handleGoogle} />

        <p className="modal-switch">
          Already have an account?{" "}
          <button type="button" className="link-button" onClick={() => openModal("login", { then })}>
            Log in
          </button>
        </p>
      </form>
    </Modal>
  );
}
