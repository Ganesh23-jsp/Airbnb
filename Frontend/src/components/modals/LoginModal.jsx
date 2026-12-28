import { useState } from "react";
import { api } from "../../api.js";
import { useAuth } from "../../lib/auth.jsx";
import { useUi } from "../../lib/ui.jsx";
import Modal from "../Modal.jsx";
import { ErrorNote } from "../Feedback.jsx";
import { MailIcon } from "../Icons.jsx";
import GoogleButton from "./GoogleButton.jsx";

export default function LoginModal({ then }) {
  const { login } = useAuth();
  const { openModal, closeModal } = useUi();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const finish = (data) => {
    login(data.token, data.user);
    closeModal();
    if (then) then(data.user);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (!email.trim() || !password) {
      setError("Enter your email and password");
      return;
    }

    setBusy(true);

    try {
      finish(await api("/api/auth/login", { method: "POST", body: { email: email.trim(), password } }));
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
    <Modal eyebrow="airbnb account" title="Welcome back" onClose={closeModal}>
      <form className="modal-body" onSubmit={handleSubmit} noValidate>
        <p className="muted">Log in to manage your trips and pick up where you left off.</p>

        <label className="field">
          <span>Email address</span>
          <span className="input-icon">
            <MailIcon size={16} />
            <input
              type="email"
              autoComplete="email"
              placeholder="name@example.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </span>
        </label>

        <label className="field">
          <span>Password</span>
          <input
            type="password"
            autoComplete="current-password"
            placeholder="Enter your password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </label>

        <ErrorNote message={error} />

        <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
          {busy ? "Logging in..." : "Log in"}
        </button>

        <GoogleButton onCredential={handleGoogle} />

        <p className="modal-switch">
          New to airbnb?{" "}
          <button type="button" className="link-button" onClick={() => openModal("signup", { then })}>
            Create an account
          </button>
        </p>
      </form>
    </Modal>
  );
}
