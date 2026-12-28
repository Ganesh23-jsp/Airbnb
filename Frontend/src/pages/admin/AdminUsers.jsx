import { useState } from "react";
import { api } from "../../api.js";
import { formatDay } from "../../lib/format.js";
import { EmptyState, ErrorNote, Spinner } from "../../components/Feedback.jsx";
import useHostApplications from "./useHostApplications.js";

export default function AdminUsers() {
  const { applications, loading, error, reload } = useHostApplications();
  const [message, setMessage] = useState({ type: "", text: "" });
  const [busyId, setBusyId] = useState("");

  const decide = async (application, action) => {
    setBusyId(application._id);
    setMessage({ type: "", text: "" });

    try {
      const data = await api(`/api/admin/host-applications/${application._id}/${action}`, { method: "PATCH" });
      setMessage({ type: "ok", text: data.message });
      reload();
    } catch (err) {
      setMessage({ type: "bad", text: err.message });
    } finally {
      setBusyId("");
    }
  };

  return (
    <div>
      <header className="page-head">
        <div>
          <h1>User Management</h1>
          <p className="muted">Review host applications.</p>
        </div>
      </header>

      {message.text && (
        <div className={`notice ${message.type === "bad" ? "notice-bad" : ""}`} role="status">
          {message.text}
        </div>
      )}

      <ErrorNote message={error} />
      {loading && <Spinner label="Loading applications..." />}

      <section className="panel">
        <h3>Host applications</h3>

        {!loading && applications.length === 0 ? (
          <EmptyState title="No pending applications" text="New host applications will appear here." />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Name / email</th>
                  <th>Account created</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {applications.map((application) => (
                  <tr key={application._id}>
                    <td>
                      <strong>{application.name}</strong>
                      <small>{application.email}</small>
                    </td>
                    <td>{application.createdAt ? formatDay(application.createdAt) : "—"}</td>
                    <td>
                      <span className="badge badge-pending">{application.hostApplicationStatus}</span>
                    </td>
                    <td>
                      <div className="button-row">
                        <button
                          type="button"
                          className="btn btn-primary btn-small"
                          disabled={busyId === application._id}
                          onClick={() => decide(application, "approve")}
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger-outline btn-small"
                          disabled={busyId === application._id}
                          onClick={() => decide(application, "reject")}
                        >
                          Reject
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <p className="form-note">
        A full user directory, account details and suspending users are not available yet. They need user endpoints in
        the backend.
      </p>
    </div>
  );
}
