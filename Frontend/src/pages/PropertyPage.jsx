import { useEffect, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { api } from "../api.js";
import { useAuth } from "../lib/auth.jsx";
import { formatDay, formatINR, nightsBetween, plural } from "../lib/format.js";
import { isGuestFavourite, useProperties, useSaved } from "../lib/data.js";
import { propertyPhotos } from "../lib/photos.js";
import { useSearch } from "../lib/search.jsx";
import { useUi } from "../lib/ui.jsx";
import { FEATURES } from "../config.js";
import Modal from "../components/Modal.jsx";
import { EmptyState, ErrorNote, Spinner } from "../components/Feedback.jsx";
import { CheckIcon, HeartIcon, PinIcon, StarIcon } from "../components/Icons.jsx";

function Gallery({ property }) {
  const { photos } = propertyPhotos(property);
  const [open, setOpen] = useState(false);

  if (photos.length === 0) {
    return (
      <div className="gallery gallery-empty">
        <span>{property.title.charAt(0).toUpperCase()}</span>
      </div>
    );
  }

  return (
    <>
      <div className={`gallery gallery-${Math.min(photos.length, 5)}`}>
        {photos.slice(0, 5).map((photo, index) => (
          <img key={photo} src={photo} alt={`${property.title}, photo ${index + 1}`} />
        ))}
        <button type="button" className="btn btn-light btn-small show-photos" onClick={() => setOpen(true)}>
          Show all photos
        </button>
      </div>

      {open && (
        <Modal eyebrow="Property gallery" title={property.title} onClose={() => setOpen(false)} wide>
          <div className="modal-body photo-grid">
            {photos.map((photo, index) => (
              <img key={photo} src={photo} alt={`${property.title}, photo ${index + 1}`} />
            ))}
          </div>
        </Modal>
      )}
    </>
  );
}

function Reviews({ reviews, summary }) {
  return (
    <section className="reviews">
      <h2>
        {summary.count > 0 ? (
          <>
            <StarIcon size={18} /> {summary.average.toFixed(2)} · {plural(summary.count, "review")}
          </>
        ) : (
          "No reviews yet"
        )}
      </h2>

      {summary.count === 0 && (
        <p className="muted">Guests can review a stay after they have checked out.</p>
      )}

      <div className="review-list">
        {reviews.map((review) => (
          <article key={review._id} className="review">
            <header>
              <strong>{review.guest ? review.guest.name : "Guest"}</strong>
              <span className="muted">
                {"★".repeat(review.rating)}
                {"☆".repeat(5 - review.rating)} · {formatDay(review.createdAt)}
              </span>
            </header>
            <p>{review.comment}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

export default function PropertyPage() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { openModal } = useUi();
  const search = useSearch();
  const saved = useSaved();
  const { properties, loading, error } = useProperties();

  const [reviews, setReviews] = useState([]);

  const property = properties.find((item) => item._id === id);

  // Dates chosen on the explore page arrive in the address
  const urlIn = params.get("checkIn") || "";
  const urlOut = params.get("checkOut") || "";
  const urlGuests = Number(params.get("guests")) || 0;

  useEffect(() => {
    if (urlIn && urlOut) search.setAll({ location: search.location, checkIn: urlIn, checkOut: urlOut, guestCount: urlGuests });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [urlIn, urlOut, urlGuests]);

  useEffect(() => {
    let ignore = false;

    api(`/api/reviews/${id}`)
      .then((data) => {
        if (!ignore) setReviews(data.reviews);
      })
      .catch(() => {});

    return () => {
      ignore = true;
    };
  }, [id]);

  if (loading) return <div className="container page"><Spinner label="Loading stay..." /></div>;

  if (error) return <div className="container page"><ErrorNote message={error} /></div>;

  if (!property) {
    return (
      <div className="container page">
        <EmptyState title="Stay not found" text="It may have been removed by its host.">
          <Link to="/explore" className="btn btn-primary">
            Explore stays
          </Link>
        </EmptyState>
      </div>
    );
  }

  const summary = {
    count: reviews.length,
    average: reviews.length ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length : 0
  };

  const hasDates = Boolean(search.checkIn && search.checkOut);
  const nights = hasDates ? nightsBetween(search.checkIn, search.checkOut) : 0;
  const isOwner = user && String(property.owner) === user.id;
  const cannotBook = user && user.role === "admin";

  const checkoutPath = () => {
    const next = new URLSearchParams({ checkIn: search.checkIn, checkOut: search.checkOut });
    if (search.whoLabel !== "Add guests") next.set("guests", String(search.guestCount));
    return `/stays/${property._id}/checkout?${next.toString()}`;
  };

  const reserve = () => {
    if (!hasDates) {
      openModal("dates", { propertyId: property._id });
      return;
    }

    if (!user) {
      openModal("login", { then: () => navigate(checkoutPath()) });
      return;
    }

    navigate(checkoutPath());
  };

  const description = FEATURES.propertyDetails ? property.description : "";
  const amenities = FEATURES.propertyDetails ? property.amenities || [] : [];

  return (
    <div className="container page property-page">
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <Link to="/explore">Explore</Link> / {property.location}
      </nav>

      <header className="property-head">
        <div>
          <h1>{property.title}</h1>
          <p className="muted">
            <PinIcon size={14} /> {property.location}
            {summary.count > 0 && (
              <>
                {" · "}
                <StarIcon size={13} /> {summary.average.toFixed(2)} ({plural(summary.count, "review")})
              </>
            )}
          </p>
        </div>
        <div className="button-row">
          <button type="button" className="btn btn-outline btn-small" onClick={() => openModal("share", { property })}>
            Share
          </button>
          <button
            type="button"
            className={`btn btn-outline btn-small${saved.isSaved(property._id) ? " is-saved" : ""}`}
            aria-pressed={saved.isSaved(property._id)}
            onClick={() => saved.toggle(property._id)}
          >
            <HeartIcon size={14} /> {saved.isSaved(property._id) ? "Saved" : "Save"}
          </button>
        </div>
      </header>

      <Gallery property={property} />

      <div className="property-layout">
        <div className="property-main">
          <section>
            <h2>Stay in {property.location}</h2>
            {isGuestFavourite(summary) && (
              <p className="callout">
                <strong>Guest favourite.</strong> One of the most loved homes by our guests.
              </p>
            )}
          </section>

          {description && (
            <section>
              <h2>About this place</h2>
              <p>{description}</p>
            </section>
          )}

          {amenities.length > 0 && (
            <section>
              <h2>What this place offers</h2>
              <ul className="amenities">
                {amenities.map((item) => (
                  <li key={item}>
                    <CheckIcon size={16} /> {item}
                  </li>
                ))}
              </ul>
            </section>
          )}

          <Reviews reviews={reviews} summary={summary} />

          <section>
            <h2>Where you&apos;ll be</h2>
            <div className="location-card">
              <PinIcon size={20} />
              <div>
                <strong>{property.location}</strong>
                <p className="muted">The exact address is shared by your host after you book.</p>
              </div>
            </div>
          </section>
        </div>

        <aside className="reserve-card" aria-label="Reserve this stay">
          <p className="reserve-price">
            <strong>{formatINR(property.pricePerNight)}</strong> / night
          </p>

          <div className="reserve-fields">
            <button type="button" onClick={() => openModal("dates", { propertyId: property._id })}>
              <small>CHECK-IN</small>
              <span>{search.checkIn ? formatDay(search.checkIn) : "Add date"}</span>
            </button>
            <button type="button" onClick={() => openModal("dates", { propertyId: property._id })}>
              <small>CHECK-OUT</small>
              <span>{search.checkOut ? formatDay(search.checkOut) : "Add date"}</span>
            </button>
            <button type="button" className="wide" onClick={() => openModal("guests")}>
              <small>GUESTS</small>
              <span>{search.whoLabel === "Add guests" ? "Add guests" : search.whoLabel}</span>
            </button>
          </div>

          <button type="button" className="btn btn-primary btn-block" onClick={reserve} disabled={isOwner || cannotBook}>
            {hasDates ? "Reserve" : "Check availability"}
          </button>

          {isOwner && <p className="form-note">This is your own listing, so you cannot book it.</p>}
          {cannotBook && <p className="form-note">Admin accounts cannot make bookings.</p>}
          {!isOwner && !cannotBook && <p className="form-note center">You won&apos;t be charged yet</p>}

          {hasDates && nights > 0 && (
            <div className="price-lines">
              <div>
                <span>
                  {formatINR(property.pricePerNight)} × {plural(nights, "night")}
                </span>
                <span>{formatINR(property.pricePerNight * nights)}</span>
              </div>
              <div className="total">
                <span>Total (INR)</span>
                <span>{formatINR(property.pricePerNight * nights)}</span>
              </div>
            </div>
          )}

          <p className="form-note center">You can cancel any time before check-in.</p>
        </aside>
      </div>
    </div>
  );
}
