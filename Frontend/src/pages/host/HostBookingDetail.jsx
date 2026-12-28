import { Link, useParams } from "react-router-dom";
import { bookingRef, formatINR, formatLongDay, nightsBetween, plural } from "../../lib/format.js";
import { useHostBookings } from "../../lib/data.js";
import { Cover } from "../../components/PropertyCard.jsx";
import { EmptyState, ErrorNote, Spinner, StatusBadge } from "../../components/Feedback.jsx";

export default function HostBookingDetail() {
  const { id } = useParams();
  const { bookings, loading, error } = useHostBookings();
  const booking = bookings.find((item) => item._id === id);

  if (loading) return <Spinner label="Loading reservation..." />;
  if (error) return <ErrorNote message={error} />;

  if (!booking) {
    return (
      <EmptyState title="Reservation not found" text="It may belong to another host.">
        <Link to="/host/bookings" className="btn btn-primary">
          Back to bookings
        </Link>
      </EmptyState>
    );
  }

  const nights = nightsBetween(booking.checkIn, booking.checkOut);
  const property = booking.property;

  return (
    <div>
      <header className="page-head">
        <div>
          <h1>Reservation {bookingRef(booking._id)}</h1>
          <p className="muted">{property ? property.title : "Property removed"}</p>
        </div>
        <Link to="/host/bookings" className="btn btn-outline">
          All bookings
        </Link>
      </header>

      <div className="detail-layout">
        <section className="panel">
          {property && <Cover property={property} />}
          <StatusBadge status={booking.status} />
          <h3>{property ? property.title : "Property removed"}</h3>
          <p className="muted">{property ? property.location : ""}</p>

          <h4>Stay details</h4>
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
            <div>
              <dt>Primary guest</dt>
              <dd>{booking.guest ? booking.guest.name : "Guest"}</dd>
            </div>
            <div>
              <dt>Guest email</dt>
              <dd>{booking.guest ? booking.guest.email : "—"}</dd>
            </div>
          </dl>
        </section>

        <aside className="summary-card">
          <h3>Price breakdown</h3>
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
              <dt>Total</dt>
              <dd>{formatINR(booking.totalPrice)}</dd>
            </div>
          </dl>
        </aside>
      </div>
    </div>
  );
}
