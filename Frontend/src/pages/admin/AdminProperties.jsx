import { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../../api.js";
import { formatINR } from "../../lib/format.js";
import { useProperties } from "../../lib/data.js";
import Modal from "../../components/Modal.jsx";
import { EmptyState, ErrorNote, Spinner } from "../../components/Feedback.jsx";

export default function AdminProperties() {
  const { properties, loading, error, reload } = useProperties();
  const [text, setText] = useState("");
  const [toDelete, setToDelete] = useState(null);
  const [message, setMessage] = useState({ type: "", text: "" });
  const [busy, setBusy] = useState(false);

  const visible = properties.filter((property) =>
    `${property.title} ${property.location}`.toLowerCase().includes(text.trim().toLowerCase())
  );

  const remove = async () => {
    setBusy(true);

    try {
      await api(`/api/properties/${toDelete._id}`, { method: "DELETE" });
      setMessage({ type: "ok", text: `${toDelete.title} was deleted` });
      reload();
    } catch (err) {
      setMessage({ type: "bad", text: err.message });
    } finally {
      setToDelete(null);
      setBusy(false);
    }
  };

  return (
    <div>
      <header className="page-head">
        <div>
          <h1>Property Management</h1>
          <p className="muted">Review listings and remove those that break the rules.</p>
        </div>
      </header>

      {message.text && (
        <div className={`notice ${message.type === "bad" ? "notice-bad" : ""}`} role="status">
          {message.text}
        </div>
      )}

      <ErrorNote message={error} />
      {loading && <Spinner label="Loading properties..." />}

      <section className="panel">
        <div className="panel-head">
          <h3>Property directory</h3>
          <input
            type="search"
            placeholder="Search listings"
            aria-label="Search listings"
            value={text}
            onChange={(event) => setText(event.target.value)}
          />
        </div>

        {!loading && visible.length === 0 ? (
          <EmptyState title="No listings" text="Nothing matches your search." />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Property</th>
                  <th>Location</th>
                  <th>Price</th>
                  <th>Photos</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((property) => (
                  <tr key={property._id}>
                    <td>
                      <strong>{property.title}</strong>
                      <small>{property._id}</small>
                    </td>
                    <td>{property.location}</td>
                    <td>{formatINR(property.pricePerNight)}</td>
                    <td>{(property.images || []).length}</td>
                    <td>
                      <div className="button-row">
                        <Link to={`/stays/${property._id}`} className="btn btn-outline btn-small">
                          View
                        </Link>
                        <button type="button" className="btn btn-danger-outline btn-small" onClick={() => setToDelete(property)}>
                          Delete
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

      {toDelete && (
        <Modal eyebrow="Manage listings" title="Delete this property?" onClose={() => setToDelete(null)}>
          <div className="modal-body">
            <p className="muted">
              {toDelete.title} will no longer appear in search. Existing reservations are not automatically cancelled.
            </p>
            <div className="button-row end">
              <button type="button" className="btn btn-outline" onClick={() => setToDelete(null)}>
                Keep property
              </button>
              <button type="button" className="btn btn-danger" onClick={remove} disabled={busy}>
                {busy ? "Deleting..." : "Delete property"}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
