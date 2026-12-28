import { API_URL, FEATURES } from "../config.js";

const DEMO_COUNT = 16;

const hash = (text) =>
  Array.from(String(text)).reduce((sum, character) => (sum * 31 + character.charCodeAt(0)) >>> 0, 7);

export const photoUrl = (path) => (/^https?:/.test(path) ? path : `${API_URL}${path}`);

// Returns { photos, demo }. Real uploaded photos come first. A listing with no
// photos gets sample pictures only while FEATURES.demoPhotos is on.
export function propertyPhotos(property) {
  const real = (property.images || []).map(photoUrl);

  if (real.length > 0) return { photos: real, demo: false };
  if (!FEATURES.demoPhotos) return { photos: [], demo: false };

  const start = hash(property._id || property.title || "");
  const photos = Array.from({ length: 5 }, (_, index) => {
    const number = ((start + index * 3) % DEMO_COUNT) + 1;
    return `/images/demo/stay-${String(number).padStart(2, "0")}.jpg`;
  });

  return { photos, demo: true };
}

export const demoPhoto = (number) =>
  `/images/demo/stay-${String(((number - 1) % DEMO_COUNT) + 1).padStart(2, "0")}.jpg`;
