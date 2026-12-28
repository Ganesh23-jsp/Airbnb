import { EmptyState } from "../../components/Feedback.jsx";

export default function AdminBookings() {
  return (
    <div>
      <header className="page-head">
        <div>
          <h1>Booking Management</h1>
          <p className="muted">Review reservations, payment status and guest details.</p>
        </div>
      </header>

      <section className="panel">
        <EmptyState
          title="Not available yet"
          text="The backend has no endpoint that lists every booking for admins. Once it exists, this page can show the reservation directory from the design."
        />
      </section>
    </div>
  );
}
