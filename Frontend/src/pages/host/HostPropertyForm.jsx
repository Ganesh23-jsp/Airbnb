import { useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "../../api.js";
import { FEATURES } from "../../config.js";
import { useMyProperties } from "../../lib/data.js";
import { photoUrl } from "../../lib/photos.js";
import { ErrorNote, Spinner } from "../../components/Feedback.jsx";
import { PlusIcon } from "../../components/Icons.jsx";

const MAX_PHOTOS_PER_UPLOAD = 5;
const MAX_PHOTOS_TOTAL = 10;
const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED = ["image/jpeg", "image/png", "image/webp"];

// Checks the chosen files the same way the backend will, so mistakes show up early
export const checkPhotos = (files, alreadyUploaded = 0) => {
  if (files.length > MAX_PHOTOS_PER_UPLOAD) return `Choose at most ${MAX_PHOTOS_PER_UPLOAD} photos at a time`;
  if (alreadyUploaded + files.length > MAX_PHOTOS_TOTAL) return `A property can have at most ${MAX_PHOTOS_TOTAL} photos`;

  for (const file of files) {
    if (!ALLOWED.includes(file.type)) return `${file.name} is not a JPEG, PNG or WebP image`;
    if (file.size > MAX_BYTES) return `${file.name} is larger than 5 MB`;
  }

  return "";
};

function Soon({ title, children }) {
  return (
    <fieldset className="soon" disabled>
      <legend>{title}</legend>
      <p className="form-note">Not saved yet. This needs a backend update (see README). Nothing you enter here is stored.</p>
      {children}
    </fieldset>
  );
}

export default function HostPropertyForm() {
  const { id } = useParams();
  const editing = Boolean(id);
  const { properties, loading, error: loadError } = useMyProperties();

  const existing = editing ? properties.find((property) => property._id === id) : null;

  if (editing && loading) return <Spinner label="Loading property..." />;

  if (editing && !existing) {
    return (
      <div>
        <ErrorNote message={loadError || "Property not found, or it is not yours"} />
        <Link to="/host/properties" className="btn btn-outline">
          Back to my properties
        </Link>
      </div>
    );
  }

  return <PropertyFormFields key={existing ? existing._id : "new"} existing={existing} editing={editing} id={id} />;
}

function PropertyFormFields({ existing, editing, id }) {
  const navigate = useNavigate();
  const fileInput = useRef(null);

  const [form, setForm] = useState(() => ({
    title: existing ? existing.title : "",
    location: existing ? existing.location : "",
    pricePerNight: existing ? String(existing.pricePerNight) : ""
  }));
  const [files, setFiles] = useState([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const uploaded = existing ? (existing.images || []).length : 0;

  const change = (key) => (event) => setForm({ ...form, [key]: event.target.value });

  const pickFiles = (event) => {
    const chosen = Array.from(event.target.files || []);
    const problem = checkPhotos(chosen, uploaded);

    if (problem) {
      setError(problem);
      setFiles([]);
      event.target.value = "";
      return;
    }

    setError("");
    setFiles(chosen);
  };

  const submit = async (event) => {
    event.preventDefault();
    setError("");

    const title = form.title.trim();
    const location = form.location.trim();
    const price = Number(form.pricePerNight);

    if (!title) return setError("Enter a property title");
    if (!location) return setError("Enter a location");
    if (!Number.isFinite(price) || price <= 0) return setError("Price per night must be a positive number");

    setBusy(true);
    let propertyId = id;

    try {
      if (editing) {
        await api(`/api/properties/${id}`, {
          method: "PUT",
          body: { title, location, pricePerNight: price }
        });
      } else {
        const data = await api("/api/properties", {
          method: "POST",
          body: { title, location, pricePerNight: price }
        });
        propertyId = data.property._id;
      }
    } catch (err) {
      setError(err.message);
      setBusy(false);
      return;
    }

    if (files.length > 0) {
      try {
        const body = new FormData();
        files.forEach((file) => body.append("photos", file));
        await api(`/api/properties/${propertyId}/images`, { method: "POST", formData: body });
      } catch (err) {
        setBusy(false);
        setError(`The property was saved, but the photos were not: ${err.message}`);

        if (!editing) navigate(`/host/properties/${propertyId}/edit`, { replace: true });
        return;
      }
    }

    setBusy(false);
    navigate("/host/properties");
  };

  return (
    <div>
      <header className="page-head">
        <div>
          <h1>{editing ? "Edit Property" : "Add Property"}</h1>
          <p className="muted">
            {editing ? "Update the details guests see on your listing." : "Set up the details of your stay."}
          </p>
        </div>
      </header>

      <form className="form-layout" onSubmit={submit} noValidate>
        <div className="form-main">
          <section className="panel">
            <h3>Property basics</h3>

            <label className="field">
              <span>Property title</span>
              <input type="text" placeholder="e.g. The Glasshouse, Assagao" value={form.title} onChange={change("title")} />
            </label>

            <div className="field-row">
              <label className="field">
                <span>Location</span>
                <input type="text" placeholder="City, state" value={form.location} onChange={change("location")} />
              </label>
              <label className="field">
                <span>Price per night (INR)</span>
                <input
                  type="number"
                  min="1"
                  inputMode="numeric"
                  placeholder="12400"
                  value={form.pricePerNight}
                  onChange={change("pricePerNight")}
                />
              </label>
            </div>
          </section>

          {FEATURES.propertyDetails ? null : (
            <>
              <section className="panel">
                <Soon title="Description, capacity and house rules">
                  <label className="field">
                    <span>Description</span>
                    <textarea rows="3" placeholder="Describe the space and what guests will love" />
                  </label>
                  <div className="field-row">
                    <label className="field">
                      <span>Guests</span>
                      <input type="number" placeholder="4" />
                    </label>
                    <label className="field">
                      <span>Bedrooms</span>
                      <input type="number" placeholder="2" />
                    </label>
                  </div>
                </Soon>
              </section>

              <section className="panel">
                <Soon title="Amenities">
                  <div className="chip-grid">
                    {["Wi-Fi", "Private pool", "Air conditioning", "Kitchen", "Free parking", "Washer"].map((name) => (
                      <label key={name} className="chip-check">
                        <input type="checkbox" /> {name}
                      </label>
                    ))}
                  </div>
                </Soon>
              </section>
            </>
          )}
        </div>

        <aside className="form-side">
          <section className="panel">
            <h3>Property images</h3>
            <p className="muted">Add JPEG, PNG or WebP photos, up to 5 MB each. The first photo is the cover.</p>

            {uploaded > 0 && (
              <div className="thumb-row" aria-label="Uploaded photos">
                {existing.images.map((path) => (
                  <img key={path} src={photoUrl(path)} alt="" />
                ))}
              </div>
            )}

            <input
              ref={fileInput}
              id="photos"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              className="visually-hidden"
              onChange={pickFiles}
            />
            <label htmlFor="photos" className="upload-box">
              <PlusIcon size={18} />
              <strong>Upload photos</strong>
              <small>
                {files.length > 0
                  ? `${files.length} selected: ${files.map((file) => file.name).join(", ")}`
                  : `Up to ${MAX_PHOTOS_PER_UPLOAD} at a time, ${MAX_PHOTOS_TOTAL} per property`}
              </small>
            </label>
            {editing && <p className="form-note">Removing a photo is not available yet (needs a backend endpoint).</p>}
          </section>

          <ErrorNote message={error} />

          <div className="button-row">
            <Link to="/host/properties" className="btn btn-outline">
              Cancel
            </Link>
            <button type="submit" className="btn btn-primary" disabled={busy}>
              {busy ? "Saving..." : editing ? "Update property" : "Create listing"}
            </button>
          </div>
        </aside>
      </form>
    </div>
  );
}
