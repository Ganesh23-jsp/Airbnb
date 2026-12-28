import { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../../api.js";
import { formatINR } from "../../lib/format.js";
import { useMyProperties } from "../../lib/data.js";
import Modal from "../../components/Modal.jsx";
import { Cover } from "../../components/PropertyCard.jsx";
import { EmptyState, ErrorNote, Spinner } from "../../components/Feedback.jsx";
import { PlusIcon } from "../../components/Icons.jsx";

export default function HostProperties() {
  const { properties, loading, error, reload } = useMyProperties();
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
      setToDelete(null);
      reload();
    } catch (err) {
      setMessage({ type: "bad", text: err.message });
      setToDelete(null);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <header className="page-head">
        <div>
          <h1>My Properties</h1>
          <p className="muted">Manage your listing details, pricing and photos.</p>
        </div>
        <Link to="/host/properties/new" className="btn btn-primary">
          <PlusIcon size={15} /> Add property
        </Link>
      </header>

      {message.text && (
        <div className={`notice ${message.type === "bad" ? "notice-bad" : ""}`} role="status">
          {message.text}
        </div>
      )}

      <ErrorNote message={error} />
      {loading && <Spinner label="Loading your properties..." />}

      <input
        type="search"
        className="search-input"
        placeholder="Search by name or location"
        aria-label="Search properties"
        value={text}
        onChange={(event) => setText(event.target.value)}
      />

      {!loading && properties.length === 0 && (
        <EmptyState title="No properties yet" text="Add your first stay to start welcoming guests.">
          <Link to="/host/properties/new" className="btn btn-primary">
            Add property
          </Link>
        </EmptyState>
      )}

      <div className="property-grid host-grid">
        {visible.map((property) => (
          <article key={property._id} className="card host-card">
            <Cover property={property} />
            <div className="card-body">
              <h3>{property.title}</h3>
              <p className="card-location">{property.location}</p>
              <p className="card-price">
                <strong>{formatINR(property.pricePerNight)}</strong> / night
              </p>
              <div className="button-row">
                <Link to={`/host/properties/${property._id}/edit`} className="btn btn-outline btn-small">
                  Edit
                </Link>
                <button type="button" className="btn btn-danger-outline btn-small" onClick={() => setToDelete(property)}>
                  Delete
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>

      {toDelete && (
        <Modal eyebrow="Manage listings" title="Delete this property?" onClose={() => setToDelete(null)}>
          <div className="modal-body">
            <p className="muted">
              {toDelete.title}, {toDelete.location} will no longer appear in search. Existing reservations are not
              automatically cancelled.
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
