export const MS_PER_DAY = 24 * 60 * 60 * 1000;

export const formatINR = (amount) => `₹${Number(amount || 0).toLocaleString("en-IN")}`;

// "2027-01-22T00:00:00.000Z" or a Date -> "2027-01-22"
export const toDateOnly = (value) =>
  typeof value === "string" ? value.slice(0, 10) : new Date(value).toISOString().slice(0, 10);

export const parseDate = (text) => new Date(`${text}T00:00:00Z`);

export const todayString = () => new Date().toISOString().slice(0, 10);

export const addDays = (text, days) =>
  toDateOnly(new Date(parseDate(text).getTime() + days * MS_PER_DAY));

export const nightsBetween = (checkIn, checkOut) =>
  Math.round((parseDate(toDateOnly(checkOut)) - parseDate(toDateOnly(checkIn))) / MS_PER_DAY);

const dayOptions = { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" };

export const formatDay = (value) =>
  parseDate(toDateOnly(value)).toLocaleDateString("en-IN", dayOptions);

export const formatLongDay = (value) =>
  parseDate(toDateOnly(value)).toLocaleDateString("en-IN", {
    weekday: "short",
    ...dayOptions
  });

export const formatMonthYear = (value) =>
  parseDate(toDateOnly(value)).toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
    timeZone: "UTC"
  });

// "22–25 Jan" (or "22 Jan – 3 Feb" when the months differ)
export const formatRange = (checkIn, checkOut) => {
  const a = parseDate(toDateOnly(checkIn));
  const b = parseDate(toDateOnly(checkOut));
  const month = (d) => d.toLocaleDateString("en-IN", { month: "short", timeZone: "UTC" });

  if (a.getUTCMonth() === b.getUTCMonth() && a.getUTCFullYear() === b.getUTCFullYear()) {
    return `${a.getUTCDate()}–${b.getUTCDate()} ${month(a)}`;
  }

  return `${a.getUTCDate()} ${month(a)} – ${b.getUTCDate()} ${month(b)}`;
};

export const bookingRef = (id) => `AB-${String(id).slice(-6).toUpperCase()}`;

export const plural = (count, one, many = `${one}s`) => `${count} ${count === 1 ? one : many}`;
