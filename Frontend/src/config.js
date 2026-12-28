// One place for settings. Values come from the .env file (see .env.example).
export const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";
export const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || "";
export const APP_NAME = "airbnb";

export const FEATURES = {
  // Turn this on after the backend stores description, property type, capacity,
  // amenities and house rules. Until then those parts of the design stay
  // switched off, so nothing is shown or entered that the server would ignore.
  propertyDetails: false,

  // Shows sample photos for listings that have none. Turn OFF before launch:
  // real guests must not see photos that are not of the property.
  demoPhotos: true
};

// Most guests one booking may name in the search boxes (the backend does not store guests yet)
export const MAX_GUESTS = 16;
