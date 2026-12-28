import { Navigate } from "react-router-dom";
import { useAuth } from "../lib/auth.jsx";
import { useUi } from "../lib/ui.jsx";
import { EmptyState } from "./Feedback.jsx";

// Shows a "log in" prompt instead of a page that needs an account
export function RequireAuth({ children }) {
  const { user } = useAuth();
  const { openModal } = useUi();

  if (user) return children;

  return (
    <div className="container page">
      <EmptyState title="Log in to continue" text="This page is for signed-in guests.">
        <button type="button" className="btn btn-primary" onClick={() => openModal("login")}>
          Log in
        </button>
      </EmptyState>
    </div>
  );
}

// Lets only one role into a workspace (host or admin); everyone else goes home
export function RequireRole({ role, children }) {
  const { user } = useAuth();

  if (!user || user.role !== role) return <Navigate to="/" replace />;

  return children;
}
