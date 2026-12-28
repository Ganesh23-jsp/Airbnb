import { useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FEATURES } from "../config.js";
import { exploreUrl, useSearch } from "../lib/search.jsx";
import { isGuestFavourite, useProperties, useRatings, useSaved } from "../lib/data.js";
import { demoPhoto, propertyPhotos } from "../lib/photos.js";
import { useUi } from "../lib/ui.jsx";
import PropertyRow from "../components/PropertyRow.jsx";
import { ErrorNote, Spinner } from "../components/Feedback.jsx";
import {
  BuildingIcon,
  CalendarIcon,
  GridIcon,
  HomeIcon,
  MountainIcon,
  PinIcon,
  SearchIcon,
  SparkIcon,
  UsersIcon,
  WaveIcon
} from "../components/Icons.jsx";

const CHIPS = [
  { label: "All stays", icon: <GridIcon size={15} />, type: "" },
  { label: "Homes", icon: <HomeIcon size={15} />, type: "home" },
  { label: "Apartments", icon: <BuildingIcon size={15} />, type: "apartment" },
  { label: "Villas", icon: <HomeIcon size={15} />, type: "villa" },
  { label: "Beach stays", icon: <WaveIcon size={15} />, type: "beach" },
  { label: "Mountain stays", icon: <MountainIcon size={15} />, type: "mountain" },
  { label: "Unique stays", icon: <SparkIcon size={15} />, type: "unique" }
];

export default function HomePage() {
  const { properties, loading, error } = useProperties();
  const ratingOf = useRatings(properties.map((property) => property._id));
  const saved = useSaved();
  const search = useSearch();
  const navigate = useNavigate();
  const { openModal } = useUi();

  const featured = useMemo(
    () => properties.find((property) => (property.images || []).length > 0) || properties[0],
    [properties]
  );

  // Rows are worked out on every render: the lists are short, and the ratings
  // arrive after the first paint
  const byDate = [...properties].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  const byPrice = [...properties].sort((a, b) => b.pricePerNight - a.pricePerNight);
  const reviewed = properties
    .filter((property) => ratingOf(property._id).count > 0)
    .sort((a, b) => ratingOf(b._id).count - ratingOf(a._id).count);

  const rows = {
    latest: byDate.slice(0, 5),
    popular: reviewed.slice(0, 5),
    favourites: properties.filter((property) => isGuestFavourite(ratingOf(property._id))).slice(0, 5),
    luxury: byPrice.slice(0, 5)
  };

  const destinations = useMemo(() => {
    const seen = new Map();

    properties.forEach((property) => {
      if (!seen.has(property.location)) seen.set(property.location, property);
    });

    return [...seen.values()].slice(0, 4);
  }, [properties]);

  const runSearch = () => navigate(exploreUrl(search, search.whoLabel !== "Add guests"));
  const featuredPhoto = featured ? propertyPhotos(featured).photos[0] : demoPhoto(1);

  return (
    <div className="container page">
      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow">
            <SparkIcon size={14} /> The good getaway
          </p>
          <h1>
            Find your kind{" "}
            <br />
            of away.
          </h1>
          <p className="hero-text">
            Handpicked homes for the way you travel. From slow mornings by the sea to nights in the hills.
          </p>

          <div className="hero-search">
            <button type="button" onClick={() => openModal("where")}>
              <PinIcon size={16} />
              <span>
                <strong>Where</strong>
                <small>{search.whereLabel}</small>
              </span>
            </button>
            <button type="button" onClick={() => openModal("dates")}>
              <CalendarIcon size={16} />
              <span>
                <strong>When</strong>
                <small>{search.whenLabel}</small>
              </span>
            </button>
            <button type="button" onClick={() => openModal("guests")}>
              <UsersIcon size={16} />
              <span>
                <strong>Who</strong>
                <small>{search.whoLabel}</small>
              </span>
            </button>
            <button type="button" className="hero-go" aria-label="Search stays" onClick={runSearch}>
              <SearchIcon size={18} />
            </button>
          </div>
        </div>

        <div className="hero-photo" style={{ backgroundImage: `url(${featuredPhoto})` }}>
          {featured && (
            <Link to={`/stays/${featured._id}`} className="featured-tag">
              <small>FEATURED STAY</small>
              <strong>
                {featured.title} · {featured.location}
              </strong>
            </Link>
          )}
        </div>
      </section>

      <div className="chips" role="tablist" aria-label="Types of stay">
        {CHIPS.map((chip, index) => {
          const enabled = index === 0 || FEATURES.propertyDetails;

          return (
            <button
              key={chip.label}
              type="button"
              className={`chip${index === 0 ? " is-active" : ""}`}
              disabled={!enabled}
              title={enabled ? undefined : "Available once the backend stores the property type"}
              onClick={() => enabled && index > 0 && navigate(`/explore?type=${chip.type}`)}
            >
              {chip.icon}
              {chip.label}
            </button>
          );
        })}
      </div>

      <ErrorNote message={error} />
      {loading && <Spinner label="Loading stays..." />}

      {!loading && !error && properties.length === 0 && (
        <p className="state-message">No stays have been listed yet. Hosts can add the first one.</p>
      )}

      <PropertyRow
        title="Latest stays"
        subtitle="Freshly listed homes from our hosts."
        properties={rows.latest}
        ratingOf={ratingOf}
        saved={saved}
      />
      <PropertyRow
        title="Popular homes"
        subtitle="The places travellers keep coming back to."
        properties={rows.popular}
        ratingOf={ratingOf}
        saved={saved}
      />
      <PropertyRow
        title="Guest favourite homes"
        subtitle="Loved for thoughtful hosts and little details."
        properties={rows.favourites}
        ratingOf={ratingOf}
        saved={saved}
      />
      <PropertyRow
        title="Luxury stays"
        subtitle="A little more room to slow down."
        properties={rows.luxury}
        ratingOf={ratingOf}
        saved={saved}
      />

      {destinations.length > 0 && (
        <section className="row-section">
          <div className="row-head">
            <div>
              <h2>Recommended destinations</h2>
              <p className="muted">Where our hosts have stays waiting.</p>
            </div>
          </div>
          <div className="destination-row">
            {destinations.map((property, index) => {
              const photo = propertyPhotos(property).photos[0] || demoPhoto(index + 2);

              return (
                <Link
                  key={property.location}
                  to={`/explore?location=${encodeURIComponent(property.location)}`}
                  className="destination"
                  style={{ backgroundImage: `url(${photo})` }}
                >
                  <span>{property.location}</span>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      <section className="promo">
        <div>
          <h2>Have a place worth sharing?</h2>
          <p>Become a host, add your stay and welcome your first guests.</p>
        </div>
        <Link to="/become-a-host" className="btn btn-light">
          Become a host
        </Link>
      </section>
    </div>
  );
}
