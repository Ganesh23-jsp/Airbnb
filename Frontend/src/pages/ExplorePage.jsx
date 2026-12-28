import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { FEATURES } from "../config.js";
import { formatRange, plural } from "../lib/format.js";
import { useAvailability, useProperties, useRatings, useSaved } from "../lib/data.js";
import { useSearch } from "../lib/search.jsx";
import PropertyCard from "../components/PropertyCard.jsx";
import { EmptyState, ErrorNote, Spinner } from "../components/Feedback.jsx";

export default function ExplorePage() {
  const [params, setParams] = useSearchParams();
  const search = useSearch();

  const location = params.get("location") || "";
  const checkIn = params.get("checkIn") || "";
  const checkOut = params.get("checkOut") || "";
  const guests = Number(params.get("guests")) || 0;
  const minPrice = params.get("minPrice") || "";
  const maxPrice = params.get("maxPrice") || "";
  const type = params.get("type") || "";

  const [priceForm, setPriceForm] = useState({ min: minPrice, max: maxPrice });
  const [priceError, setPriceError] = useState("");

  // Keep the header search boxes in step with the address
  useEffect(() => {
    search.setAll({ location, checkIn, checkOut, guestCount: guests });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location, checkIn, checkOut, guests]);

  const { properties, loading, error } = useProperties({ location, minPrice, maxPrice });
  const { free, checking } = useAvailability(properties, checkIn, checkOut);
  const ratingOf = useRatings(properties.map((property) => property._id));
  const saved = useSaved();

  const results = useMemo(
    () =>
      properties.filter((property) => {
        if (checkIn && checkOut && free[property._id] === false) return false;
        if (FEATURES.propertyDetails && type && property.propertyType !== type) return false;
        return true;
      }),
    [properties, free, checkIn, checkOut, type]
  );

  const applyPrice = (event) => {
    event.preventDefault();
    setPriceError("");

    const min = priceForm.min.trim();
    const max = priceForm.max.trim();

    if ((min && !(Number(min) >= 0)) || (max && !(Number(max) >= 0))) {
      setPriceError("Prices must be numbers of 0 or more");
      return;
    }

    if (min && max && Number(min) > Number(max)) {
      setPriceError("Minimum price cannot be higher than maximum price");
      return;
    }

    const next = new URLSearchParams(params);
    if (min) next.set("minPrice", min);
    else next.delete("minPrice");
    if (max) next.set("maxPrice", max);
    else next.delete("maxPrice");
    setParams(next);
  };

  const query = (() => {
    const next = new URLSearchParams();
    if (checkIn && checkOut) {
      next.set("checkIn", checkIn);
      next.set("checkOut", checkOut);
    }
    if (guests) next.set("guests", String(guests));
    const text = next.toString();
    return text ? `?${text}` : "";
  })();

  const summary = [
    checkIn && checkOut ? formatRange(checkIn, checkOut) : "",
    guests ? plural(guests, "guest") : ""
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="container page">
      <nav className="breadcrumb" aria-label="Breadcrumb">
        Explore{location ? ` / ${location}` : ""}
      </nav>

      <header className="explore-head">
        <div>
          {summary && <p className="eyebrow">{summary}</p>}
          <h1>{location ? `Stays in ${location}` : "All stays"}</h1>
          <p className="muted">
            {loading || checking
              ? "Looking for stays..."
              : `${plural(results.length, "stay")}${checkIn && checkOut ? " available for your dates" : ""}`}
          </p>
        </div>

        <form className="price-filter" onSubmit={applyPrice} aria-label="Price filter">
          <label>
            <span>Min price</span>
            <input
              type="number"
              min="0"
              inputMode="numeric"
              placeholder="₹0"
              value={priceForm.min}
              onChange={(event) => setPriceForm({ ...priceForm, min: event.target.value })}
            />
          </label>
          <label>
            <span>Max price</span>
            <input
              type="number"
              min="0"
              inputMode="numeric"
              placeholder="Any"
              value={priceForm.max}
              onChange={(event) => setPriceForm({ ...priceForm, max: event.target.value })}
            />
          </label>
          <button type="submit" className="btn btn-outline btn-small">
            Filters
          </button>
        </form>
      </header>

      <ErrorNote message={priceError || error} />
      {(loading || checking) && <Spinner label="Looking for stays..." />}

      {!loading && !checking && !error && results.length === 0 && (
        <EmptyState
          title="No stays found"
          text="Try a different destination, other dates or a wider price range."
        />
      )}

      <div className="property-grid">
        {results.map((property) => (
          <PropertyCard
            key={property._id}
            property={property}
            rating={ratingOf(property._id)}
            saved={saved.isSaved(property._id)}
            onToggleSaved={saved.toggle}
            query={query}
          />
        ))}
      </div>
    </div>
  );
}
