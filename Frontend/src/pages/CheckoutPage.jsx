import { useState } from "react";
import { Link, Navigate, useParams, useSearchParams } from "react-router-dom";
import { api } from "../api.js";
import { useAuth } from "../lib/auth.jsx";
import { bookingRef, formatINR, formatLongDay, nightsBetween, plural, todayString } from "../lib/format.js";
import { useProperties } from "../lib/data.js";
import { Cover } from "../components/PropertyCard.jsx";
import { ErrorNote, Spinner } from "../components/Feedback.jsx";
import { AlertIcon, CheckIcon, ClockIcon, ShieldIcon } from "../components/Icons.jsx";

const METHODS = [
  { id: "upi", label: "UPI ID", hint: "Pay using a UPI app" },
  { id: "qr", label: "UPI QR", hint: "Scan using any UPI app" },
  { id: "card", label: "Debit or credit card", hint: "Visa, Mastercard or RuPay" },
  { id: "netbanking", label: "Net banking", hint: "Continue through your bank" }
];

const BANKS = ["HDFC Bank", "ICICI Bank", "State Bank of India"];

function Summary({ property, checkIn, checkOut, guests, total, nights }) {
  return (
    <aside className="summary-card" aria-label="Your reservation">
      <h3>Your reservation</h3>
      <div className="summary-stay">
        <Cover property={property} />
        <div>
          <strong>{property.title}</strong>
          <p className="muted">{property.location}</p>
        </div>
      </div>
      <dl className="summary-lines">
        <div>
          <dt>Check-in</dt>
          <dd>{formatLongDay(checkIn)}</dd>
        </div>
        <div>
          <dt>Check-out</dt>
          <dd>{formatLongDay(checkOut)}</dd>
        </div>
        {guests > 0 && (
          <div>
            <dt>Guests</dt>
            <dd>{plural(guests, "guest")}</dd>
          </div>
        )}
      </dl>
      <h4>Price details</h4>
      <dl className="summary-lines">
        <div>
          <dt>
            {formatINR(property.pricePerNight)} × {plural(nights, "night")}
          </dt>
          <dd>{formatINR(total)}</dd>
        </div>
        <div className="total">
          <dt>Total (INR)</dt>
          <dd>{formatINR(total)}</dd>
        </div>
      </dl>
      <p className="form-note">The server calculates the final price when your booking is created.</p>
    </aside>
  );
}

export default function CheckoutPage() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const { user } = useAuth();
  const { properties, loading, error } = useProperties();

  const checkIn = params.get("checkIn") || "";
  const checkOut = params.get("checkOut") || "";
  const guests = Number(params.get("guests")) || 0;

  const [step, setStep] = useState("review"); // review, pay, pending, confirmed, failed
  const [method, setMethod] = useState("upi");
  const [upiId, setUpiId] = useState("");
  const [bank, setBank] = useState(BANKS[0]);
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);
  const [booking, setBooking] = useState(null);
  const [failure, setFailure] = useState("");

  const property = properties.find((item) => item._id === id);

  if (loading) return <div className="container page"><Spinner label="Loading checkout..." /></div>;
  if (error) return <div className="container page"><ErrorNote message={error} /></div>;
  if (!property) return <Navigate to="/explore" replace />;

  const datesOk = checkIn && checkOut && checkIn >= todayString() && checkOut > checkIn;

  if (!datesOk) return <Navigate to={`/stays/${id}`} replace />;

  const nights = nightsBetween(checkIn, checkOut);
  const total = nights * property.pricePerNight;
  const stayPath = `/stays/${id}?checkIn=${checkIn}&checkOut=${checkOut}${guests ? `&guests=${guests}` : ""}`;

  const continueToPayment = () => {
    setFormError("");
    setStep("pay");
  };

  const continueInSandbox = () => {
    setFormError("");

    if (method === "upi" && !/^[\w.-]{2,}@[a-zA-Z]{2,}$/.test(upiId.trim())) {
      setFormError("Enter a UPI ID like name@bank");
      return;
    }

    setStep("pending");
  };

  // Sandbox only: this is where a real payment provider would report success.
  // The booking is created now, so nothing is reserved until payment "succeeds".
  const confirmPayment = async () => {
    setBusy(true);
    setFailure("");

    try {
      const data = await api("/api/bookings", {
        method: "POST",
        body: { propertyId: property._id, checkIn, checkOut }
      });

      setBooking(data.booking);
      setStep("confirmed");
    } catch (err) {
      setFailure(err.message);
      setStep("failed");
    } finally {
      setBusy(false);
    }
  };

  const failPayment = () => {
    setFailure("The sandbox payment was not completed. No booking was made.");
    setStep("failed");
  };

  if (step === "confirmed" && booking) {
    return (
      <div className="container page narrow">
        <div className="result-card">
          <span className="result-icon ok">
            <CheckIcon size={22} />
          </span>
          <p className="eyebrow">Payment confirmed · sandbox</p>
          <h1>Your stay is confirmed</h1>
          <p className="muted">
            This is a sandbox payment, so no money was charged. Your booking is saved.
          </p>
          <dl className="summary-lines boxed">
            <div>
              <dt>Stay</dt>
              <dd>{property.title}</dd>
            </div>
            <div>
              <dt>Dates</dt>
              <dd>
                {formatLongDay(booking.checkIn)} – {formatLongDay(booking.checkOut)}
              </dd>
            </div>
            <div>
              <dt>Total</dt>
              <dd>{formatINR(booking.totalPrice)}</dd>
            </div>
            <div>
              <dt>Booking reference</dt>
              <dd>{bookingRef(booking._id)}</dd>
            </div>
          </dl>
          <div className="button-stack">
            <Link to={`/trips/${booking._id}`} className="btn btn-primary btn-block">
              View booking details
            </Link>
            <Link to="/trips" className="btn btn-outline btn-block">
              My bookings
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (step === "failed") {
    return (
      <div className="container page narrow">
        <div className="result-card">
          <span className="result-icon bad">
            <AlertIcon size={22} />
          </span>
          <p className="eyebrow">Payment failed · sandbox</p>
          <h1>Payment didn&apos;t go through</h1>
          <p className="muted">{failure || "Your booking was not confirmed."}</p>
          <div className="button-stack">
            <button type="button" className="btn btn-primary btn-block" onClick={() => setStep("pay")}>
              Try payment again
            </button>
            <button type="button" className="btn btn-outline btn-block" onClick={() => setStep("review")}>
              Back to checkout
            </button>
            <Link to={stayPath} className="link-button center">
              Choose other dates
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (step === "pending") {
    return (
      <div className="container page narrow">
        <div className="result-card">
          <span className="result-icon wait">
            <ClockIcon size={22} />
          </span>
          <p className="eyebrow">Payment pending · sandbox</p>
          <h1>Waiting for payment confirmation</h1>
          <p className="muted">
            {formatINR(total)} · Razorpay sandbox. Your booking stays unconfirmed until the payment provider reports a
            result.
          </p>
          <p className="callout">
            Prototype only: there is no real payment provider connected yet. Use the buttons to try both outcomes.
          </p>
          <div className="button-stack">
            <button type="button" className="btn btn-primary btn-block" onClick={confirmPayment} disabled={busy}>
              {busy ? "Confirming..." : "Simulate provider confirmation"}
            </button>
            <button type="button" className="btn btn-outline btn-block" onClick={failPayment} disabled={busy}>
              Simulate provider failure
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container page checkout">
      <Link to={stayPath} className="back-link">
        ‹ Back to stay
      </Link>

      <h1>{step === "review" ? "Confirm and pay" : "Choose a payment method"}</h1>
      <p className="muted">
        {step === "review"
          ? "Review your stay and your details before paying."
          : "Razorpay sandbox · no live charge."}
      </p>

      <div className="checkout-layout">
        <div className="checkout-main">
          {step === "review" && (
            <>
              <section className="panel">
                <h3>Your trip</h3>
                <dl className="summary-lines">
                  <div>
                    <dt>Dates</dt>
                    <dd>
                      {formatLongDay(checkIn)} – {formatLongDay(checkOut)} ({plural(nights, "night")})
                    </dd>
                  </div>
                  {guests > 0 && (
                    <div>
                      <dt>Guests</dt>
                      <dd>{plural(guests, "guest")}</dd>
                    </div>
                  )}
                </dl>
                <Link to={stayPath} className="link-button">
                  Change dates
                </Link>
              </section>

              <section className="panel">
                <h3>Guest information</h3>
                <label className="field">
                  <span>Full name</span>
                  <input type="text" value={user.name} readOnly />
                </label>
                <label className="field">
                  <span>Email address</span>
                  <input type="email" value={user.email} readOnly />
                </label>
                <p className="callout">
                  <ShieldIcon size={15} /> You can cancel any time before check-in.
                </p>
              </section>

              <button type="button" className="btn btn-primary btn-block" onClick={continueToPayment}>
                Continue to payment
              </button>
              <p className="form-note">
                Payment is handled by Razorpay in a later release. For now this is a sandbox: no money moves.
              </p>
            </>
          )}

          {step === "pay" && (
            <section className="panel">
              <div className="method-list" role="radiogroup" aria-label="Payment method">
                {METHODS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    role="radio"
                    aria-checked={method === item.id}
                    className={`method${method === item.id ? " is-active" : ""}`}
                    onClick={() => setMethod(item.id)}
                  >
                    <strong>{item.label}</strong>
                    <small>{item.hint}</small>
                  </button>
                ))}
              </div>

              {method === "upi" && (
                <label className="field">
                  <span>UPI address</span>
                  <input
                    type="text"
                    placeholder="name@bank"
                    value={upiId}
                    onChange={(event) => setUpiId(event.target.value)}
                  />
                </label>
              )}

              {method === "qr" && (
                <p className="callout">
                  In the live version a QR code appears here to scan with any UPI app. In this sandbox, just continue.
                </p>
              )}

              {method === "card" && (
                <p className="callout">
                  Card details are entered in Razorpay&apos;s own secure window, never on this site. Nothing to enter in
                  the sandbox.
                </p>
              )}

              {method === "netbanking" && (
                <label className="field">
                  <span>Choose a bank</span>
                  <select value={bank} onChange={(event) => setBank(event.target.value)}>
                    {BANKS.map((name) => (
                      <option key={name}>{name}</option>
                    ))}
                  </select>
                </label>
              )}

              <ErrorNote message={formError} />

              <div className="total-line">
                <span>Total (INR)</span>
                <strong>{formatINR(total)}</strong>
              </div>

              <button type="button" className="btn btn-primary btn-block" onClick={continueInSandbox}>
                Continue in sandbox
              </button>
              <button type="button" className="link-button center" onClick={() => setStep("review")}>
                ‹ Back to checkout
              </button>
            </section>
          )}
        </div>

        <Summary property={property} checkIn={checkIn} checkOut={checkOut} guests={guests} total={total} nights={nights} />
      </div>
    </div>
  );
}
