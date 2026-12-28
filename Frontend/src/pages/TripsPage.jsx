import { Link } from "react-router-dom";
import { bookingRef, formatDay, formatINR, nightsBetween, plural, todayString } from "../lib/format.js";
import { isPast, useMyBookings } from "../lib/data.js";
import { Cover } from "../components/PropertyCard.jsx";
import { EmptyState, ErrorNote, Spinner, StatusBadge } from "../components/Feedback.jsx";

export function TripCard({ booking, big = false }) {
  const property = booking.property;

  return (
    <article className={`trip-card${big ? " is-big" : ""}`}>
      {property ? <Cover property={property} /> : <div className="cover cover-empty" />}
      <div className="trip-info">
        <StatusBadge status={booking.status} />
        <h3>{property ? property.title : "Property removed"}</h3>
        <p className="muted">{property ? property.location : ""}</p>
        <p>
          {formatDay(booking.checkIn)} – {formatDay(booking.checkOut)} ·{" "}
          {plural(nightsBetween(booking.checkIn, booking.checkOut), "night")}
        </p>
        <p>
          <strong>{formatINR(booking.totalPrice)}</strong> total · {bookingRef(booking._id)}
        </p>
      </div>
      <Link to={`/trips/${booking._id}`} className="btn btn-primary btn-small">
        View booking
      </Link>
    </article>
  );
}

export default function TripsPage() {
  const { bookings, loading, error } = useMyBookings();
  const today = todayString();

  const upcoming = bookings
    .filter((booking) => booking.status === "confirmed" && !isPast(booking, today))
    .sort((a, b) => a.checkIn.localeCompare(b.checkIn));

  const history = bookings
    .filter((booking) => !upcoming.includes(booking))
    .sort((a, b) => b.checkIn.localeCompare(a.checkIn));

  return (
    <div className="container page">
      <Link to="/explore" className="back-link">
        ‹ Back to explore
      </Link>
      <h1>My bookings</h1>
      <p className="muted">See what&apos;s coming up, revisit past stays and find your trip details.</p>

      <ErrorNote message={error} />
      {loading && <Spinner label="Loading your bookings..." />}

      {!loading && !error && bookings.length === 0 && (
        <EmptyState title="No bookings yet" text="When you book a stay, it will show up here.">
          <Link to="/explore" className="btn btn-primary">
            Explore stays
          </Link>
        </EmptyState>
      )}

      {upcoming.length > 0 && (
        <section className="trip-section">
          <h2>Upcoming trip{upcoming.length > 1 ? "s" : ""}</h2>
          <div className="trip-list">
            {upcoming.map((booking, index) => (
              <TripCard key={booking._id} booking={booking} big={index === 0} />
            ))}
          </div>
        </section>
      )}

      {history.length > 0 && (
        <section className="trip-section">
          <h2>Booking history</h2>
          <div className="trip-list two-col">
            {history.map((booking) => (
              <TripCard key={booking._id} booking={booking} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
