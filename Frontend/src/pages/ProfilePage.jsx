import { Link } from "react-router-dom";
import { useAuth } from "../lib/auth.jsx";
import { RequireAuth } from "../components/RequireAuth.jsx";

function ProfileContent() {
  const { user } = useAuth();

  return (
    <div className="container page">
      <Link to="/explore" className="back-link">
        ‹ Back to explore
      </Link>
      <h1>My profile</h1>
      <p className="muted">Your personal information and account details.</p>

      <div className="profile-layout">
        <section className="panel profile-card">
          <span className="avatar-large">{user.name.charAt(0).toUpperCase()}</span>
          <h2>{user.name}</h2>
          <p className="muted">{user.role === "guest" ? "Guest" : user.role === "host" ? "Host" : "Admin"} account</p>
          <Link to="/trips" className="btn btn-outline btn-block">
            My bookings
          </Link>
          {user.role === "guest" && (
            <Link to="/become-a-host" className="btn btn-outline btn-block">
              Become a host
            </Link>
          )}
          {user.role === "host" && (
            <Link to="/host" className="btn btn-outline btn-block">
              Open host workspace
            </Link>
          )}
        </section>

        <section className="panel">
          <h3>Personal information</h3>
          <dl className="summary-lines">
            <div>
              <dt>Full name</dt>
              <dd>{user.name}</dd>
            </div>
            <div>
              <dt>Email address</dt>
              <dd>{user.email}</dd>
            </div>
            <div>
              <dt>Account type</dt>
              <dd>{user.role}</dd>
            </div>
          </dl>
          <p className="form-note">
            Editing your name, phone number or password is not available yet. It needs a profile endpoint in the
            backend.
          </p>
        </section>
      </div>
    </div>
  );
}

export default function ProfilePage() {
  return (
    <RequireAuth>
      <ProfileContent />
    </RequireAuth>
  );
}
