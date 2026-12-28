import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../api.js";
import { addDays, bookingRef, formatINR, formatLongDay, nightsBetween, plural, toDateOnly, todayString } from "../lib/format.js";
import { isPast, useMyBookings } from "../lib/data.js";
import Modal from "../components/Modal.jsx";
import { Cover } from "../components/PropertyCard.jsx";
import { EmptyState, ErrorNote, Spinner, StatusBadge } from "../components/Feedback.jsx";

function ReviewModal({ booking, onClose, onDone }) {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setError("");

    if (rating < 1) return setError("Choose a star rating");
    if (comment.trim().length < 5) return setError("Write at least a few words about your stay");

    setBusy(true);

    try {
      await api(`/api/reviews/${booking.property._id}`, {
        method: "POST",
        body: { bookingId: booking._id, rating, comment: comment.trim() }
      });
      onDone();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal eyebrow={booking.property.title} title="Review your stay" onClose={onClose}>
      <form className="modal-body" onSubmit={submit} noValidate>
        <div className="star-picker" role="radiogroup" aria-label="Rating">
          {[1, 2, 3, 4, 5].map((value) => (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={rating === value}
              aria-label={`${value} star${value > 1 ? "s" : ""}`}
              className={value <= rating ? "on" : ""}
              onClick={() => setRating(value)}
            >
              ★
            </button>
          ))}
        </div>

        <label className="field">
          <span>Your review</span>
          <textarea rows="4" maxLength="1000" value={comment} onChange={(event) => setComment(event.target.value)} />
        </label>

        <ErrorNote message={error} />

        <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
          {busy ? "Sending..." : "Submit review"}
        </button>
      </form>
    </Modal>
  );
}

export default function TripDetailPage() {
  const { id } = useParams();
  const { bookings, loading, error, reload } = useMyBookings();
  const [newCheckOut, setNewCheckOut] = useState("");
  const [message, setMessage] = useState({ type: "", text: "" });
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [reviewing, setReviewing] = useState(false);
  const [busy, setBusy] = useState(false);

  const booking = bookings.find((item) => item._id === id);
  const today = todayString();

  if (loading) return <div className="container page"><Spinner label="Loading booking..." /></div>;
  if (error) return <div className="container page"><ErrorNote message={error} /></div>;

  if (!booking) {
    return (
      <div className="container page">
        <EmptyState title="Booking not found" text="It may belong to another account.">
          <Link to="/trips" className="btn btn-primary">
            My bookings
          </Link>
        </EmptyState>
      </div>
    );
  }

  const property = booking.property;
  const nights = nightsBetween(booking.checkIn, booking.checkOut);
  const confirmed = booking.status === "confirmed";
  const finished = confirmed && isPast(booking, today);
  const canChange = confirmed && !finished;
  const checkOutDay = toDateOnly(booking.checkOut);

  const run = async (action, successText) => {
    setBusy(true);
    setMessage({ type: "", text: "" });

    try {
      await action();
      setMessage({ type: "ok", text: successText });
      reload();
    } catch (err) {
      setMessage({ type: "bad", text: err.message });
    } finally {
      setBusy(false);
    }
  };

  const cancel = () => {
    setConfirmCancel(false);
    run(() => api(`/api/bookings/${booking._id}/cancel`, { method: "PATCH" }), "Booking cancelled");
  };

  const extend = () =>
    run(async () => {
      await api(`/api/bookings/${booking._id}/extend`, { method: "PATCH", body: { newCheckOut } });
      setNewCheckOut("");
    }, "Booking extended");

  return (
    <div className="container page">
      <Link to="/trips" className="back-link">
        ‹ Back to my bookings
      </Link>
      <h1>Booking details</h1>
      <p className="muted">
        Booking {bookingRef(booking._id)}
        {property ? ` · ${property.title}` : ""}
      </p>

      {message.text && (
        <div className={`notice ${message.type === "bad" ? "notice-bad" : ""}`} role="status">
          {message.text}
        </div>
      )}

      <div className="detail-layout">
        <div>
          <section className="panel trip-hero">
            {property ? <Cover property={property} /> : <div className="cover cover-empty" />}
            <div>
              <StatusBadge status={booking.status} />
              <h2>{property ? property.title : "Property removed"}</h2>
              <p className="muted">{property ? property.location : ""}</p>
              {property && (
                <Link to={`/stays/${property._id}`} className="btn btn-outline btn-small">
                  View property
                </Link>
              )}
            </div>
          </section>

          <section className="panel">
            <h3>Your trip</h3>
            <dl className="summary-lines">
              <div>
                <dt>Check-in</dt>
                <dd>{formatLongDay(booking.checkIn)}</dd>
              </div>
              <div>
                <dt>Check-out</dt>
                <dd>{formatLongDay(booking.checkOut)}</dd>
              </div>
              <div>
                <dt>Length of stay</dt>
                <dd>{plural(nights, "night")}</dd>
              </div>
            </dl>
          </section>

          {canChange && (
            <section className="panel">
              <h3>Extend your stay</h3>
              <p className="muted">Pick a later check-out day. The extra nights must be free.</p>
              <div className="inline-form">
                <input
                  type="date"
                  aria-label="New check-out date"
                  min={addDays(checkOutDay, 1)}
                  value={newCheckOut}
                  onChange={(event) => setNewCheckOut(event.target.value)}
                />
                <button type="button" className="btn btn-outline btn-small" disabled={!newCheckOut || busy} onClick={extend}>
                  Extend stay
                </button>
              </div>
            </section>
          )}
        </div>

        <aside className="summary-card">
          <h3>Payment receipt</h3>
          <dl className="summary-lines">
            {property && (
              <div>
                <dt>
                  {formatINR(property.pricePerNight)} × {plural(nights, "night")}
                </dt>
                <dd>{formatINR(booking.totalPrice)}</dd>
              </div>
            )}
            <div className="total">
              <dt>Total (INR)</dt>
              <dd>{formatINR(booking.totalPrice)}</dd>
            </div>
            <div>
              <dt>Booking reference</dt>
              <dd>{bookingRef(booking._id)}</dd>
            </div>
            <div>
              <dt>Payment</dt>
              <dd>Sandbox (no real charge)</dd>
            </div>
          </dl>

          {canChange && (
            <button type="button" className="btn btn-outline btn-block" disabled={busy} onClick={() => setConfirmCancel(true)}>
              Cancel booking
            </button>
          )}

          {finished && property && (
            <button type="button" className="btn btn-primary btn-block" onClick={() => setReviewing(true)}>
              Write a review
            </button>
          )}
        </aside>
      </div>

      {confirmCancel && (
        <Modal eyebrow="Manage booking" title="Cancel this booking?" onClose={() => setConfirmCancel(false)}>
          <div className="modal-body">
            <p className="muted">
              Your dates will be released for other guests. This cannot be undone.
            </p>
            <div className="button-row end">
              <button type="button" className="btn btn-outline" onClick={() => setConfirmCancel(false)}>
                Keep booking
              </button>
              <button type="button" className="btn btn-danger" onClick={cancel}>
                Cancel booking
              </button>
            </div>
          </div>
        </Modal>
      )}

      {reviewing && (
        <ReviewModal
          booking={booking}
          onClose={() => setReviewing(false)}
          onDone={() => {
            setReviewing(false);
            setMessage({ type: "ok", text: "Thank you, your review is published" });
          }}
        />
      )}
    </div>
  );
}
