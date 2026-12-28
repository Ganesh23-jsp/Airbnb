import { Link } from "react-router-dom";
import { useAuth } from "../../lib/auth.jsx";
import { formatDay, formatINR, plural, todayString, toDateOnly } from "../../lib/format.js";
import { useHostBookings, useMyProperties, useRatings } from "../../lib/data.js";
import { countBookings, monthlyNights } from "../../lib/stats.js";
import { Cover } from "../../components/PropertyCard.jsx";
import { ErrorNote, Spinner } from "../../components/Feedback.jsx";
import { PlusIcon } from "../../components/Icons.jsx";

function Chart({ data }) {
  const max = Math.max(5, ...data.map((item) => item.nights));
  const top = Math.ceil(max / 10) * 10;

  return (
    <div className="chart" role="img" aria-label="Booked nights over the last 6 months">
      {data.map((item, index) => (
        <div key={`${item.label}${index}`} className="chart-col">
          <div className="chart-bar-wrap">
            <div
              className={`chart-bar${index === data.length - 1 ? " is-last" : ""}`}
              style={{ height: `${(item.nights / top) * 100}%` }}
              title={`${item.nights} nights`}
            />
          </div>
          <span>{item.label}</span>
        </div>
      ))}
    </div>
  );
}

export default function HostOverview() {
  const { user } = useAuth();
  const props = useMyProperties();
  const bookings = useHostBookings();
  const ratingOf = useRatings(props.properties.map((property) => property._id));

  const today = todayString();
  const counts = countBookings(bookings.bookings, today);
  const upcoming = [...counts.upcoming].sort((a, b) => a.checkIn.localeCompare(b.checkIn));

  const ratings = props.properties.map((property) => ratingOf(property._id));
  const reviewCount = ratings.reduce((sum, rating) => sum + rating.count, 0);
  const average = reviewCount
    ? ratings.reduce((sum, rating) => sum + rating.average * rating.count, 0) / reviewCount
    : 0;

  const spotlight = props.properties[0];
  const loading = props.loading || bookings.loading;

  return (
    <div>
      <header className="page-head">
        <div>
          <h1>Good morning, {user.name.split(" ")[0]}</h1>
          <p className="muted">Here&apos;s what&apos;s happening across your stays.</p>
        </div>
        <Link to="/host/properties/new" className="btn btn-primary">
          <PlusIcon size={15} /> Add property
        </Link>
      </header>

      <ErrorNote message={props.error || bookings.error} />
      {loading && <Spinner label="Loading your dashboard..." />}

      <div className="stat-grid">
        <div className="stat">
          <small>Total properties</small>
          <strong>{props.properties.length}</strong>
          <span className="stat-note">Listed on the guest site</span>
        </div>
        <div className="stat">
          <small>Total bookings</small>
          <strong>{counts.total}</strong>
          <span className="stat-note">{counts.confirmed} confirmed</span>
        </div>
        <div className="stat">
          <small>Upcoming bookings</small>
          <strong>{upcoming.length}</strong>
          <span className="stat-note">
            {upcoming.length > 0 ? `Next arrival ${formatDay(upcoming[0].checkIn)}` : "No arrivals planned"}
          </span>
        </div>
        <div className="stat">
          <small>Avg. guest rating</small>
          <strong>{reviewCount ? average.toFixed(2) : "—"}</strong>
          <span className="stat-note">{plural(reviewCount, "guest review")}</span>
        </div>
      </div>

      <div className="two-panels">
        <section className="panel">
          <h3>Property performance</h3>
          <p className="muted">Booked nights over the last 6 months</p>
          <Chart data={monthlyNights(bookings.bookings, today)} />
        </section>

        <section className="panel">
          <h3>Listing spotlight</h3>
          {spotlight ? (
            <>
              <Cover property={spotlight} />
              <p>
                <strong>{spotlight.title}</strong>
              </p>
              <p className="muted">{spotlight.location}</p>
              <Link to={`/host/properties/${spotlight._id}/edit`} className="btn btn-outline btn-small">
                Edit listing
              </Link>
            </>
          ) : (
            <p className="muted">Add your first property to see it here.</p>
          )}
        </section>
      </div>

      <section className="panel">
        <div className="panel-head">
          <div>
            <h3>Upcoming reservations</h3>
            <p className="muted">A quick look at the guests arriving next.</p>
          </div>
          <Link to="/host/bookings" className="btn btn-outline btn-small">
            View all bookings
          </Link>
        </div>

        {upcoming.length === 0 ? (
          <p className="muted">No upcoming reservations yet.</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Guest</th>
                  <th>Property</th>
                  <th>Stay dates</th>
                  <th>Total</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {upcoming.slice(0, 5).map((booking) => (
                  <tr key={booking._id}>
                    <td>
                      <strong>{booking.guest ? booking.guest.name : "Guest"}</strong>
                      <small>{booking.guest ? booking.guest.email : ""}</small>
                    </td>
                    <td>{booking.property ? booking.property.title : "—"}</td>
                    <td>
                      {formatDay(booking.checkIn)} – {formatDay(toDateOnly(booking.checkOut))}
                    </td>
                    <td>{formatINR(booking.totalPrice)}</td>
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
