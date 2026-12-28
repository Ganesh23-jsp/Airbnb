import { Link } from "react-router-dom";
import { formatDay } from "../../lib/format.js";
import { useProperties } from "../../lib/data.js";
import { ErrorNote, Spinner } from "../../components/Feedback.jsx";
import useHostApplications from "./useHostApplications.js";

export default function AdminOverview() {
  const props = useProperties();
  const apps = useHostApplications();

  return (
    <div>
      <header className="page-head">
        <div>
          <h1>Platform overview</h1>
          <p className="muted">Monitor listings and review items that need attention.</p>
        </div>
      </header>

      <ErrorNote message={props.error || apps.error} />
      {(props.loading || apps.loading) && <Spinner label="Loading platform data..." />}

      <div className="stat-grid">
        <div className="stat">
          <small>Total properties</small>
          <strong>{props.properties.length}</strong>
          <span className="stat-note">Listed on the guest site</span>
        </div>
        <div className="stat">
          <small>Pending host applications</small>
          <strong>{apps.applications.length}</strong>
          <span className="stat-note">Waiting for a decision</span>
        </div>
        <div className="stat muted-stat">
          <small>Total users</small>
          <strong>—</strong>
          <span className="stat-note">Needs a backend endpoint</span>
        </div>
        <div className="stat muted-stat">
          <small>Total bookings</small>
          <strong>—</strong>
          <span className="stat-note">Needs a backend endpoint</span>
        </div>
      </div>

      <section className="panel">
        <div className="panel-head">
          <div>
            <h3>Review queue</h3>
            <p className="muted">Items that need a decision.</p>
          </div>
          <Link to="/admin/users" className="btn btn-outline btn-small">
            Open user management
          </Link>
        </div>

        {apps.applications.length === 0 ? (
          <p className="muted">Nothing is waiting for review.</p>
        ) : (
          <ul className="queue">
            {apps.applications.slice(0, 5).map((application) => (
              <li key={application._id}>
                <strong>{application.name}</strong> applied to become a host
                {application.createdAt ? ` · account created ${formatDay(application.createdAt)}` : ""}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
