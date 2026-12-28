import { Link } from "react-router-dom";
import PropertyCard from "./PropertyCard.jsx";
import { ArrowRightIcon } from "./Icons.jsx";

// A titled strip of property cards, like "Popular homes"
export default function PropertyRow({ title, subtitle, properties, ratingOf, saved, to = "/explore" }) {
  if (properties.length === 0) return null;

  return (
    <section className="row-section">
      <div className="row-head">
        <div>
          <h2>{title}</h2>
          {subtitle && <p className="muted">{subtitle}</p>}
        </div>
        <Link to={to} className="view-all">
          View all
          <span className="circle-arrow">
            <ArrowRightIcon size={14} />
          </span>
        </Link>
      </div>
      <div className="card-row">
        {properties.map((property) => (
          <PropertyCard
            key={property._id}
            property={property}
            rating={ratingOf(property._id)}
            saved={saved.isSaved(property._id)}
            onToggleSaved={saved.toggle}
          />
        ))}
      </div>
    </section>
  );
}
