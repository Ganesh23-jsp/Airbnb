import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import DateRangePicker from "../components/DateRangePicker.jsx";
import { checkPhotos } from "../pages/host/HostPropertyForm.jsx";
import { addDays, bookingRef, formatINR, formatRange, nightsBetween, todayString } from "../lib/format.js";
import { propertyPhotos } from "../lib/photos.js";
import { countBookings, monthlyNights } from "../lib/stats.js";

describe("format helpers", () => {
  it("formats rupees the Indian way", () => {
    expect(formatINR(1234567)).toBe("₹12,34,567");
    expect(formatINR(3500)).toBe("₹3,500");
  });

  it("counts nights and formats ranges", () => {
    expect(nightsBetween("2027-01-22", "2027-01-25")).toBe(3);
    expect(nightsBetween("2027-01-22T00:00:00.000Z", "2027-02-01T00:00:00.000Z")).toBe(10);
    expect(formatRange("2027-01-22", "2027-01-25")).toBe("22–25 Jan");
    expect(formatRange("2027-01-30", "2027-02-02")).toBe("30 Jan – 2 Feb");
  });

  it("makes a short booking reference from the id", () => {
    expect(bookingRef("6b1f5592191f73a960c64eed")).toBe("AB-C64EED");
  });

  it("adds days across month ends", () => {
    expect(addDays("2027-01-30", 3)).toBe("2027-02-02");
  });
});

describe("host dashboard numbers", () => {
  const booking = (status, checkIn, checkOut) => ({ status, checkIn: `${checkIn}T00:00:00.000Z`, checkOut: `${checkOut}T00:00:00.000Z` });

  it("counts booked nights per month, splitting stays that cross a month end", () => {
    const data = monthlyNights(
      [booking("confirmed", "2027-01-30", "2027-02-03"), booking("cancelled", "2027-02-10", "2027-02-20")],
      "2027-03-15",
      3
    );

    expect(data).toEqual([
      { label: "Jan", nights: 2 },
      { label: "Feb", nights: 2 },
      { label: "Mar", nights: 0 }
    ]);
  });

  it("groups bookings the way the dashboard shows them", () => {
    const counts = countBookings(
      [
        booking("confirmed", "2027-05-01", "2027-05-03"),
        booking("confirmed", "2027-01-01", "2027-01-03"),
        booking("cancelled", "2027-06-01", "2027-06-03")
      ],
      "2027-03-01"
    );

    expect(counts).toMatchObject({ total: 3, confirmed: 2, cancelled: 1, completed: 1 });
    expect(counts.upcoming).toHaveLength(1);
  });
});

describe("photos", () => {
  it("uses real photos first and sample photos only as a fallback", () => {
    const real = propertyPhotos({ _id: "a", title: "x", images: ["/uploads/1.jpg"] });
    expect(real).toEqual({ photos: ["http://localhost:3000/uploads/1.jpg"], demo: false });

    const fallback = propertyPhotos({ _id: "a", title: "x", images: [] });
    expect(fallback.demo).toBe(true);
    expect(fallback.photos).toHaveLength(5);
    expect(fallback.photos[0]).toMatch(/^\/images\/demo\/stay-\d\d\.jpg$/);
  });

  it("applies the same limits as the backend", () => {
    const file = (type, size = 10) => ({ name: "p.jpg", type, size });

    expect(checkPhotos([file("image/jpeg"), file("image/png"), file("image/webp")])).toBe("");
    expect(checkPhotos([file("application/pdf")])).toMatch(/not a JPEG, PNG or WebP/);
    expect(checkPhotos([file("image/png", 6 * 1024 * 1024)])).toMatch(/larger than 5 MB/);
    expect(checkPhotos(Array.from({ length: 6 }, () => file("image/png")))).toMatch(/at most 5 photos at a time/);
    expect(checkPhotos([file("image/png"), file("image/png")], 9)).toMatch(/at most 10 photos/);
  });
});

describe("DateRangePicker", () => {
  function Harness({ blocked }) {
    const [range, setRange] = useState({ checkIn: "", checkOut: "" });

    return (
      <>
        <DateRangePicker
          checkIn={range.checkIn}
          checkOut={range.checkOut}
          blockedNights={blocked}
          onChange={(checkIn, checkOut) => setRange({ checkIn, checkOut })}
        />
        <p data-testid="range">{`${range.checkIn}|${range.checkOut}`}</p>
      </>
    );
  }

  it("cannot pick yesterday, and picks check-in then check-out", async () => {
    const user = userEvent.setup();
    const today = todayString();
    render(<Harness blocked={new Set()} />);

    expect(screen.getByRole("button", { name: addDays(today, -1) })).toBeDisabled();

    await user.click(screen.getByRole("button", { name: addDays(today, 5) }));
    await user.click(screen.getByRole("button", { name: addDays(today, 8) }));

    expect(screen.getByTestId("range")).toHaveTextContent(`${addDays(today, 5)}|${addDays(today, 8)}`);
  });

  it("will not let a stay run across a night that is already booked", async () => {
    const user = userEvent.setup();
    const today = todayString();
    render(<Harness blocked={new Set([addDays(today, 7)])} />);

    await user.click(screen.getByRole("button", { name: addDays(today, 5) }));

    expect(screen.getByRole("button", { name: addDays(today, 7) })).toBeEnabled(); // check-out on the booked day is fine
    expect(screen.getByRole("button", { name: addDays(today, 9) })).toBeDisabled();
  });
});
