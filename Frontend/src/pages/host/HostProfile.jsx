import { useAuth } from "../../lib/auth.jsx";

export default function HostProfile() {
  const { user } = useAuth();

  return (
    <div>
      <header className="page-head">
        <div>
          <h1>Host Profile</h1>
          <p className="muted">Manage how guests see you.</p>
        </div>
      </header>

      <div className="two-panels">
        <section className="panel">
          <h3>Personal information</h3>
          <span className="avatar-large">{user.name.charAt(0).toUpperCase()}</span>
          <dl className="summary-lines">
            <div>
              <dt>Full name</dt>
              <dd>{user.name}</dd>
            </div>
            <div>
              <dt>Email</dt>
              <dd>{user.email}</dd>
            </div>
          </dl>
          <p className="form-note">
            Editing your profile, phone number and bio is not available yet. It needs a profile endpoint in the backend.
          </p>
        </section>

        <section className="panel">
          <h3>Account</h3>
          <dl className="summary-lines">
            <div>
              <dt>Account type</dt>
              <dd>{user.role}</dd>
            </div>
            <div>
              <dt>Hosting status</dt>
              <dd>Approved</dd>
            </div>
          </dl>
        </section>
      </div>
    </div>
  );
}
