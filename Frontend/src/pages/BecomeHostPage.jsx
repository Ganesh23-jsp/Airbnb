import { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api.js";
import { useAuth } from "../lib/auth.jsx";
import { useUi } from "../lib/ui.jsx";
import { demoPhoto } from "../lib/photos.js";
import { ErrorNote } from "../components/Feedback.jsx";
import { CalendarIcon, HomeIcon, SparkIcon } from "../components/Icons.jsx";

const STEPS = [
  { icon: <HomeIcon size={18} />, title: "Tell us about your place", text: "Add the details that make your stay special." },
  { icon: <SparkIcon size={18} />, title: "Show it at its best", text: "Upload photos and highlight your favourite corners." },
  { icon: <CalendarIcon size={18} />, title: "Welcome your first guests", text: "Set your price and publish when you're ready." }
];

export default function BecomeHostPage() {
  const { user } = useAuth();
  const { openModal } = useUi();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState("");

  const apply = async () => {
    setBusy(true);
    setError("");

    try {
      const data = await api("/api/host/apply", { method: "POST" });
      setDone(data.message || "Application submitted");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const getStarted = () => {
    if (!user) {
      openModal("login", { then: () => {} });
      return;
    }

    apply();
  };

  return (
    <div className="container page">
      <section className="host-hero">
        <div>
          <p className="eyebrow">Become a host</p>
          <h1>Make room for extraordinary stays.</h1>
          <p className="hero-text">
            Share a place you love with travellers who&apos;ll love it too. You set the house rules, the calendar and the
            price.
          </p>

          <ul className="step-list">
            {STEPS.map((step) => (
              <li key={step.title}>
                <span className="menu-icon">{step.icon}</span>
                <div>
                  <strong>{step.title}</strong>
                  <p className="muted">{step.text}</p>
                </div>
              </li>
            ))}
          </ul>

          {user && user.role === "host" && (
            <Link to="/host" className="btn btn-primary">
              Open host workspace
            </Link>
          )}

          {user && user.role === "admin" && <p className="callout">Admin accounts cannot become hosts.</p>}

          {(!user || user.role === "guest") && !done && (
            <div className="button-row">
              <button type="button" className="btn btn-primary" onClick={getStarted} disabled={busy}>
                {busy ? "Sending..." : "Get started"}
              </button>
              {!user && (
                <button type="button" className="btn btn-outline" onClick={() => openModal("login")}>
                  Log in as a host
                </button>
              )}
            </div>
          )}

          <ErrorNote message={error} />

          {done && (
            <p className="callout" role="status">
              {done}. An admin will review your application. After it is approved, log out and log in again to open your
              host workspace.
            </p>
          )}
        </div>

        <div className="host-photo" style={{ backgroundImage: `url(${demoPhoto(1)})` }}>
          <span>A place worth sharing</span>
        </div>
      </section>
    </div>
  );
}
