import { useEffect, useState } from "react";
import { api } from "../api.js";
import { useAuth } from "./auth.jsx";

// Loads the property list. Pass { location, minPrice, maxPrice } to filter on the server.
export function useProperties(filters = {}) {
  const [state, setState] = useState({ properties: [], loading: true, error: "" });
  const [version, setVersion] = useState(0);
  const key = JSON.stringify(filters);

  useEffect(() => {
    let ignore = false;
    const params = new URLSearchParams();
    const parsed = JSON.parse(key);

    if (parsed.location) params.set("location", parsed.location);
    if (parsed.minPrice) params.set("minPrice", parsed.minPrice);
    if (parsed.maxPrice) params.set("maxPrice", parsed.maxPrice);

    const query = params.toString();

    api(`/api/properties${query ? `?${query}` : ""}`)
      .then((data) => {
        if (!ignore) setState({ properties: data.properties, loading: false, error: "" });
      })
      .catch((error) => {
        if (!ignore) setState({ properties: [], loading: false, error: error.message });
      });

    return () => {
      ignore = true;
    };
  }, [key, version]);

  return { ...state, reload: () => setVersion((n) => n + 1) };
}

// Only the logged-in host's own properties
export function useMyProperties() {
  const { user } = useAuth();
  const all = useProperties();

  return {
    ...all,
    properties: all.properties.filter((property) => user && String(property.owner) === user.id)
  };
}

// Average rating and review count per property, from the real reviews.
// Results are remembered, so a card never asks twice.
const ratingCache = new Map();

export const clearRatingCache = () => ratingCache.clear();

export function useRatings(propertyIds) {
  const [, refresh] = useState(0);
  const key = propertyIds.join(",");

  useEffect(() => {
    let ignore = false;
    const missing = key.split(",").filter((id) => id && !ratingCache.has(id)).slice(0, 24);

    if (missing.length === 0) return undefined;

    Promise.allSettled(missing.map((id) => api(`/api/reviews/${id}`))).then((results) => {
      results.forEach((result, index) => {
        if (result.status !== "fulfilled") return;

        const reviews = result.value.reviews || [];
        const total = reviews.reduce((sum, review) => sum + review.rating, 0);

        ratingCache.set(missing[index], {
          count: reviews.length,
          average: reviews.length ? total / reviews.length : 0
        });
      });

      if (!ignore) refresh((n) => n + 1);
    });

    return () => {
      ignore = true;
    };
  }, [key]);

  return (id) => ratingCache.get(id) || { count: 0, average: 0 };
}

// A "Guest favourite" has a high average from at least 3 real reviews
export const isGuestFavourite = ({ average, count }) => count >= 3 && average >= 4.8;

// Stays the guest saved with the heart button. Kept in this browser only.
const SAVED_KEY = "airbnb_saved";

const readSaved = () => {
  try {
    return JSON.parse(localStorage.getItem(SAVED_KEY)) || [];
  } catch {
    return [];
  }
};

export function useSaved() {
  const [saved, setSaved] = useState(readSaved);

  const toggle = (id) => {
    setSaved((current) => {
      const next = current.includes(id) ? current.filter((x) => x !== id) : [...current, id];
      localStorage.setItem(SAVED_KEY, JSON.stringify(next));
      return next;
    });
  };

  return { saved, toggle, isSaved: (id) => saved.includes(id) };
}

// The logged-in user's own bookings (guests and hosts)
export function useMyBookings() {
  const [state, setState] = useState({ bookings: [], loading: true, error: "" });
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let ignore = false;

    api("/api/bookings/my")
      .then((data) => {
        if (!ignore) setState({ bookings: data.bookings, loading: false, error: "" });
      })
      .catch((error) => {
        if (!ignore) setState({ bookings: [], loading: false, error: error.message });
      });

    return () => {
      ignore = true;
    };
  }, [version]);

  return { ...state, reload: () => setVersion((n) => n + 1) };
}

// Bookings made on the logged-in host's own properties
export function useHostBookings() {
  const [state, setState] = useState({ bookings: [], loading: true, error: "" });
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let ignore = false;

    api("/api/bookings/host")
      .then((data) => {
        if (!ignore) setState({ bookings: data.bookings, loading: false, error: "" });
      })
      .catch((error) => {
        if (!ignore) setState({ bookings: [], loading: false, error: error.message });
      });

    return () => {
      ignore = true;
    };
  }, [version]);

  return { ...state, reload: () => setVersion((n) => n + 1) };
}

// Whether each property is free for the chosen dates (asks the availability endpoint)
export function useAvailability(properties, checkIn, checkOut) {
  const [result, setResult] = useState({ key: "", free: {} });
  const ids = properties.map((property) => property._id).slice(0, 24).join(",");
  const key = `${ids}|${checkIn}|${checkOut}`;
  const hasDates = Boolean(checkIn && checkOut && ids);

  useEffect(() => {
    if (!hasDates) return undefined;

    let ignore = false;
    const list = ids.split(",");

    Promise.allSettled(list.map((id) => api(`/api/bookings/availability/${id}`))).then((results) => {
      if (ignore) return;

      const next = {};

      results.forEach((outcome, index) => {
        if (outcome.status !== "fulfilled") {
          next[list[index]] = true; // unknown: let the booking itself decide
          return;
        }

        next[list[index]] = !outcome.value.bookedRanges.some(
          (range) => range.checkIn.slice(0, 10) < checkOut && range.checkOut.slice(0, 10) > checkIn
        );
      });

      setResult({ key, free: next });
    });

    return () => {
      ignore = true;
    };
  }, [hasDates, ids, checkIn, checkOut, key]);

  return {
    free: result.key === key ? result.free : {},
    checking: hasDates && result.key !== key
  };
}

export const isPast = (booking, today) => booking.checkOut.slice(0, 10) < today;
