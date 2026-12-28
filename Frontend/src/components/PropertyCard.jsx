import { Link } from "react-router-dom";
import { formatINR } from "../lib/format.js";
import { propertyPhotos } from "../lib/photos.js";
import { isGuestFavourite } from "../lib/data.js";
import { HeartIcon, StarIcon } from "./Icons.jsx";

// Picture used on cards: the first real photo, a sample photo, or a plain colour block
export function Cover({ property, className = "" }) {
  const { photos } = propertyPhotos(property);

  if (photos.length === 0) {
    return (
      <div className={`cover cover-empty ${className}`}>
        <span>{property.title.charAt(0).toUpperCase()}</span>
      </div>
    );
  }

  return (
    <div className={`cover ${className}`}>
      <img src={photos[0]} alt={property.title} loading="lazy" />
    </div>
  );
}

export default function PropertyCard({ property, rating, saved, onToggleSaved, query = "" }) {
  const favourite = rating && isGuestFavourite(rating);

  return (
    <article className="card">
      <Link to={`/stays/${property._id}${query}`} className="card-link">
        <div className="card-media">
          <Cover property={property} />
          {favourite && <span className="pill-badge">Guest favourite</span>}
        </div>
        <div className="card-body">
          <div className="card-top">
            <h3>{property.title}</h3>
            <span className="card-rating">
              {rating && rating.count > 0 ? (
                <>
                  <StarIcon size={12} /> {rating.average.toFixed(2)}
                </>
              ) : (
                "New"
              )}
            </span>
          </div>
          <p className="card-location">{property.location}</p>
          <p className="card-price">
            <strong>{formatINR(property.pricePerNight)}</strong> / night
          </p>
        </div>
      </Link>
      <button
        type="button"
        className={`heart${saved ? " is-saved" : ""}`}
        aria-label={saved ? `Remove ${property.title} from saved` : `Save ${property.title}`}
        aria-pressed={Boolean(saved)}
        onClick={() => onToggleSaved(property._id)}
      >
        <HeartIcon size={16} />
      </button>
    </article>
  );
}
