import { useState } from "react";
import { Link } from "react-router-dom";
import { bookingRef, formatDay, formatINR, todayString, toDateOnly } from "../../lib/format.js";
import { useHostBookings } from "../../lib/data.js";
import { countBookings } from "../../lib/stats.js";
import { EmptyState, ErrorNote, Spinner, StatusBadge } from "../../components/Feedback.jsx";

export default function HostBookings() {
  const { bookings, loading, error } = useHostBookings();
  const [text, setText] = useState("");
  const [status, setStatus] = useState("all");

  const today = todayString();
  const counts = countBookings(bookings, today);

  const visible = bookings
    .filter((booking) => status === "all" || booking.status === status)
    .filter((booking) =>
      `${booking.guest ? booking.guest.name + booking.guest.email : ""} ${booking.property ? booking.property.title : ""} ${bookingRef(booking._id)}`
        .toLowerCase()
        .includes(text.trim().toLowerCase())
    )
    .sort((a, b) => b.checkIn.localeCompare(a.checkIn));

  return (
    <div>
      <header className="page-head">
        <div>
          <h1>Manage Bookings</h1>
          <p className="muted">Track upcoming stays and guest details.</p>
        </div>
      </header>

      <ErrorNote message={error} />
      {loading && <Spinner label="Loading bookings..." />}

      <div className="stat-grid">
        <div className="stat">
          <small>Upcoming</small>
          <strong>{counts.upcoming.length}</strong>
        </div>
        <div className="stat">
          <small>Confirmed</small>
          <strong>{counts.confirmed}</strong>
        </div>
        <div className="stat">
          <small>Completed</small>
          <strong>{counts.completed}</strong>
        </div>
        <div className="stat">
          <small>Cancelled</small>
          <strong>{counts.cancelled}</strong>
        </div>
      </div>

      <section className="panel">
        <div className="panel-head">
          <h3>Reservations</h3>
          <div className="filters">
            <input
              type="search"
              placeholder="Search guest, property or reference"
              aria-label="Search reservations"
              value={text}
              onChange={(event) => setText(event.target.value)}
            />
            <select aria-label="Filter by status" value={status} onChange={(event) => setStatus(event.target.value)}>
              <option value="all">All statuses</option>
              <option value="confirmed">Confirmed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
        </div>

        {!loading && visible.length === 0 ? (
          <EmptyState title="No reservations" text="Bookings made on your properties will appear here." />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Guest</th>
                  <th>Property</th>
                  <th>Stay dates</th>
                  <th>Total</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {visible.map((booking) => (
                  <tr key={booking._id}>
                    <td>
                      <strong>{booking.guest ? booking.guest.name : "Guest"}</strong>
                      <small>{bookingRef(booking._id)}</small>
                    </td>
                    <td>{booking.property ? booking.property.title : "—"}</td>
                    <td>
                      {formatDay(booking.checkIn)} – {formatDay(toDateOnly(booking.checkOut))}
                    </td>
                    <td>{formatINR(booking.totalPrice)}</td>
                    <td>
                      <StatusBadge status={booking.status} />
                    </td>
                    <td>
                      <Link to={`/host/bookings/${booking._id}`} className="btn btn-outline btn-small">
                        Details
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
