import { MS_PER_DAY, parseDate, toDateOnly } from "./format.js";

const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// Booked nights per month for the last `months` months (confirmed bookings only)
export function monthlyNights(bookings, today, months = 6) {
  const now = parseDate(today);
  const result = [];

  for (let back = months - 1; back >= 0; back -= 1) {
    const first = Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - back, 1);
    const next = Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - back + 1, 1);

    const nights = bookings
      .filter((booking) => booking.status === "confirmed")
      .reduce((sum, booking) => {
        const start = parseDate(toDateOnly(booking.checkIn)).getTime();
        const end = parseDate(toDateOnly(booking.checkOut)).getTime();
        return sum + Math.max(0, Math.min(end, next) - Math.max(start, first)) / MS_PER_DAY;
      }, 0);

    result.push({ label: MONTH_NAMES[new Date(first).getUTCMonth()], nights });
  }

  return result;
}

// Groups host bookings the way the host dashboard counts them
export function countBookings(bookings, today) {
  const confirmed = bookings.filter((booking) => booking.status === "confirmed");

  return {
    total: bookings.length,
    confirmed: confirmed.length,
    cancelled: bookings.filter((booking) => booking.status === "cancelled").length,
    upcoming: confirmed.filter((booking) => toDateOnly(booking.checkOut) >= today && toDateOnly(booking.checkIn) >= today),
    completed: confirmed.filter((booking) => toDateOnly(booking.checkOut) < today).length
  };
}
