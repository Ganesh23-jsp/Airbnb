import { describe, expect, it } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createBackend, day, iso, makeToken, renderApp, signIn, users } from "./helpers.jsx";

const setup = (overrides) => {
  const backend = createBackend(overrides);
  backend.install();
  return backend;
};

describe("Home page and logo", () => {
  it("shows the hero, the property rows and rupee prices", async () => {
    setup();
    renderApp("/");

    expect(screen.getByRole("heading", { name: /find your kind of away/i })).toBeInTheDocument();
    expect((await screen.findAllByText("ABC Villa")).length).toBeGreaterThan(0);
    expect(screen.getByRole("heading", { name: "Latest stays" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Luxury stays" })).toBeInTheDocument();
    expect(screen.getAllByText("₹3,500").length).toBeGreaterThan(0);
  });

  it("marks a Guest favourite only when the real reviews earn it", async () => {
    setup();
    renderApp("/");

    expect(await screen.findByRole("heading", { name: "Guest favourite homes" })).toBeInTheDocument();
    expect(screen.getAllByText("Guest favourite").length).toBeGreaterThan(0);
    expect(screen.getAllByText("5.00").length).toBeGreaterThan(0);
    expect(screen.getAllByText("New").length).toBeGreaterThan(0);
  });

  it("clicking the logo from another page opens the home page", async () => {
    setup();
    const user = userEvent.setup();
    renderApp("/explore");

    await screen.findAllByRole("heading", { name: "All stays" });
    await user.click(screen.getAllByRole("link", { name: /airbnb home/i })[0]);

    expect(await screen.findByRole("heading", { name: /find your kind of away/i })).toBeInTheDocument();
  });

  it("disables the type chips the backend cannot support yet", async () => {
    setup();
    renderApp("/");
    await screen.findAllByText("ABC Villa");

    expect(screen.getByRole("button", { name: /all stays/i })).toBeEnabled();
    expect(screen.getByRole("button", { name: /villas/i })).toBeDisabled();
  });
});

describe("Accounts", () => {
  it("logs in from the popup, remembers the session and shows the user", async () => {
    const backend = setup();
    const user = userEvent.setup();
    renderApp("/");

    await user.click(screen.getByRole("button", { name: /^account/i }));
    await user.click(screen.getByRole("button", { name: /log in/i }));
    await user.type(screen.getByLabelText(/email address/i), "asha@example.com");
    await user.type(screen.getByLabelText(/^password/i), "secret123");
    await user.click(screen.getByRole("button", { name: "Log in" }));

    await waitFor(() => expect(sessionStorage.getItem("airbnb_auth")).toContain("Asha Rao"));
    expect(backend.callsTo("POST", "/api/auth/login")[0].body).toEqual({ email: "asha@example.com", password: "secret123" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("shows the backend's message for a wrong password", async () => {
    setup();
    const user = userEvent.setup();
    renderApp("/");

    await user.click(screen.getByRole("button", { name: /^account/i }));
    await user.click(screen.getByRole("button", { name: /log in/i }));
    await user.type(screen.getByLabelText(/email address/i), "asha@example.com");
    await user.type(screen.getByLabelText(/^password/i), "wrong");
    await user.click(screen.getByRole("button", { name: "Log in" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Invalid email or password");
  });

  it("checks the signup form before sending anything", async () => {
    const backend = setup();
    const user = userEvent.setup();
    renderApp("/");

    await user.click(screen.getByRole("button", { name: /^account/i }));
    await user.click(screen.getByRole("button", { name: /sign up/i }));
    await user.type(screen.getByLabelText("Full name"), "New Guest");
    await user.type(screen.getByLabelText("Email address"), "new@example.com");
    await user.type(screen.getByLabelText("Password"), "short");
    await user.type(screen.getByLabelText("Confirm password"), "short");
    await user.click(screen.getByRole("button", { name: "Create account" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("at least 8 characters");

    await user.clear(screen.getByLabelText("Password"));
    await user.type(screen.getByLabelText("Password"), "longenough1");
    await user.click(screen.getByRole("button", { name: "Create account" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("do not match");
    expect(backend.callsTo("POST", "/api/auth/signup")).toHaveLength(0);
  });

  it("creates an account and logs in straight away", async () => {
    const backend = setup();
    const user = userEvent.setup();
    renderApp("/");

    await user.click(screen.getByRole("button", { name: /^account/i }));
    await user.click(screen.getByRole("button", { name: /sign up/i }));
    await user.type(screen.getByLabelText("Full name"), "New Guest");
    await user.type(screen.getByLabelText("Email address"), "new@example.com");
    await user.type(screen.getByLabelText("Password"), "longenough1");
    await user.type(screen.getByLabelText("Confirm password"), "longenough1");
    await user.click(screen.getByRole("button", { name: "Create account" }));

    await waitFor(() => expect(sessionStorage.getItem("airbnb_auth")).toContain("New Guest"));
    expect(backend.callsTo("POST", "/api/auth/signup")[0].body).toEqual({
      name: "New Guest",
      email: "new@example.com",
      password: "longenough1"
    });
  });

  it("hides the Google button when no client ID is configured", async () => {
    setup();
    const user = userEvent.setup();
    renderApp("/");

    await user.click(screen.getByRole("button", { name: /^account/i }));
    await user.click(screen.getByRole("button", { name: /log in/i }));

    expect(screen.queryByText("or")).not.toBeInTheDocument();
  });

  it("restores a saved login and ignores an expired one", async () => {
    setup();
    signIn("guest");
    const first = renderApp("/");
    expect(await screen.findByText("A")).toBeInTheDocument();
    first.unmount();

    sessionStorage.setItem(
      "airbnb_auth",
      JSON.stringify({ token: makeToken("guest", -60), user: users.guest })
    );
    renderApp("/");
    await screen.findAllByText("ABC Villa");
    expect(screen.queryByText("A")).not.toBeInTheDocument();
    expect(sessionStorage.getItem("airbnb_auth")).toBeNull();
  });

  it("logs out when the backend rejects the token", async () => {
    setup();
    signIn("guest");
    renderApp("/");

    expect(await screen.findByText("A")).toBeInTheDocument();
    window.dispatchEvent(new Event("airbnb:unauthorized"));

    await waitFor(() => expect(sessionStorage.getItem("airbnb_auth")).toBeNull());
    expect(screen.queryByText("A")).not.toBeInTheDocument();
  });
});

describe("Route guards", () => {
  it("asks a logged-out visitor to log in for trips", async () => {
    setup();
    renderApp("/trips");
    expect(await screen.findByRole("heading", { name: "Log in to continue" })).toBeInTheDocument();
  });

  it("sends a guest away from the host workspace and a host away from admin", async () => {
    setup();
    signIn("guest");
    const first = renderApp("/host");
    expect(await screen.findByRole("heading", { name: /find your kind of away/i })).toBeInTheDocument();
    first.unmount();

    signIn("host");
    renderApp("/admin");
    expect(await screen.findByRole("heading", { name: /find your kind of away/i })).toBeInTheDocument();
  });

  it("shows a friendly page for an unknown address", async () => {
    setup();
    renderApp("/nowhere");
    expect(await screen.findByRole("heading", { name: /can't find that page/i })).toBeInTheDocument();
  });
});

describe("Explore", () => {
  it("sends the destination and price range to the backend", async () => {
    const backend = setup();
    renderApp("/explore?location=goa&minPrice=1000&maxPrice=3000");

    expect(await screen.findByText("Beach House")).toBeInTheDocument();
    expect(screen.queryByText("ABC Villa")).not.toBeInTheDocument();

    const call = backend.callsTo("GET", "/api/properties").at(-1);
    expect(call.params.get("location")).toBe("goa");
    expect(call.params.get("minPrice")).toBe("1000");
    expect(call.params.get("maxPrice")).toBe("3000");
  });

  it("hides stays that are booked for the chosen dates", async () => {
    setup({ availability: { p1: [{ checkIn: iso(day(10)), checkOut: iso(day(14)) }] } });
    renderApp(`/explore?checkIn=${day(11)}&checkOut=${day(13)}`);

    expect(await screen.findByText("Beach House")).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByText("ABC Villa")).not.toBeInTheDocument());
    expect(screen.getByText(/available for your dates/i)).toBeInTheDocument();
  });

  it("rejects a minimum price above the maximum", async () => {
    setup();
    const user = userEvent.setup();
    renderApp("/explore");
    await screen.findByText("ABC Villa");

    await user.type(screen.getByLabelText("Min price"), "5000");
    await user.type(screen.getByLabelText("Max price"), "1000");
    await user.click(screen.getByRole("button", { name: "Filters" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Minimum price cannot be higher");
  });
});

describe("Stay page", () => {
  it("shows the reviews and the price for the chosen dates", async () => {
    setup();
    renderApp(`/stays/p1?checkIn=${day(20)}&checkOut=${day(23)}`);

    expect(await screen.findByRole("heading", { name: "ABC Villa" })).toBeInTheDocument();
    expect((await screen.findAllByText(/3 reviews/)).length).toBeGreaterThan(0);
    expect(screen.getByText("Spotless and quiet")).toBeInTheDocument();
    expect(await screen.findByText("₹10,500", { selector: ".total span:last-child" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Reserve" })).toBeEnabled();
  });

  it("asks a visitor to log in before reserving, then continues to checkout", async () => {
    setup();
    const user = userEvent.setup();
    renderApp(`/stays/p2?checkIn=${day(20)}&checkOut=${day(22)}`);

    await user.click(await screen.findByRole("button", { name: "Reserve" }));
    await user.type(screen.getByLabelText(/email address/i), "asha@example.com");
    await user.type(screen.getByLabelText(/^password/i), "secret123");
    await user.click(screen.getByRole("button", { name: "Log in" }));

    expect(await screen.findByRole("heading", { name: "Confirm and pay" })).toBeInTheDocument();
  });

  it("stops a host from booking their own listing", async () => {
    setup();
    signIn("host");
    renderApp(`/stays/p1?checkIn=${day(20)}&checkOut=${day(23)}`);

    expect(await screen.findByRole("button", { name: "Reserve" })).toBeDisabled();
    expect(screen.getByText(/your own listing/i)).toBeInTheDocument();
  });

  it("does not offer booked nights in the calendar", async () => {
    setup({ availability: { p1: [{ checkIn: iso(day(5)), checkOut: iso(day(7)) }] } });
    const user = userEvent.setup();
    renderApp("/stays/p1");

    await user.click(await screen.findByRole("button", { name: "Check availability" }));
    const dialog = await screen.findByRole("dialog", { name: "Choose your dates" });

    await waitFor(() => expect(within(dialog).getByRole("button", { name: day(5) })).toBeDisabled());
    expect(within(dialog).getByRole("button", { name: day(6) })).toBeDisabled();
    expect(within(dialog).getByRole("button", { name: day(8) })).toBeEnabled();
    expect(within(dialog).getByRole("button", { name: "Apply dates" })).toBeDisabled();
  });
});

describe("Checkout and sandbox payment", () => {
  const open = (path) => {
    signIn("guest");
    return renderApp(path);
  };

  it("walks through review, payment method and confirmation, then creates the booking", async () => {
    const backend = setup();
    const user = userEvent.setup();
    open(`/stays/p2/checkout?checkIn=${day(20)}&checkOut=${day(22)}&guests=2`);

    expect(await screen.findByRole("heading", { name: "Confirm and pay" })).toBeInTheDocument();
    expect(screen.getByDisplayValue("Asha Rao")).toBeInTheDocument();
    expect(backend.callsTo("POST", "/api/bookings")).toHaveLength(0);

    await user.click(screen.getByRole("button", { name: "Continue to payment" }));
    await user.click(screen.getByRole("button", { name: "Continue in sandbox" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("name@bank");

    await user.type(screen.getByLabelText("UPI address"), "asha@okbank");
    await user.click(screen.getByRole("button", { name: "Continue in sandbox" }));

    expect(await screen.findByRole("heading", { name: "Waiting for payment confirmation" })).toBeInTheDocument();
    expect(backend.callsTo("POST", "/api/bookings")).toHaveLength(0);

    await user.click(screen.getByRole("button", { name: "Simulate provider confirmation" }));

    expect(await screen.findByRole("heading", { name: "Your stay is confirmed" })).toBeInTheDocument();
    const post = backend.callsTo("POST", "/api/bookings")[0];
    expect(post.body).toEqual({ propertyId: "p2", checkIn: day(20), checkOut: day(22) });
    expect(post.headers.Authorization).toMatch(/^Bearer /);
    expect(screen.getByText("AB-000001")).toBeInTheDocument();
    expect(screen.getAllByText("₹5,000").length).toBeGreaterThan(0);
  });

  it("never asks for card details on this site", async () => {
    setup();
    const user = userEvent.setup();
    open(`/stays/p2/checkout?checkIn=${day(20)}&checkOut=${day(22)}`);

    await user.click(await screen.findByRole("button", { name: "Continue to payment" }));
    await user.click(screen.getByRole("radio", { name: /debit or credit card/i }));

    expect(screen.getByText(/entered in Razorpay's own secure window/i)).toBeInTheDocument();
    expect(screen.queryByPlaceholderText(/card number/i)).not.toBeInTheDocument();
  });

  it("a simulated failure creates no booking", async () => {
    const backend = setup();
    const user = userEvent.setup();
    open(`/stays/p2/checkout?checkIn=${day(20)}&checkOut=${day(22)}`);

    await user.click(await screen.findByRole("button", { name: "Continue to payment" }));
    await user.type(screen.getByLabelText("UPI address"), "asha@okbank");
    await user.click(screen.getByRole("button", { name: "Continue in sandbox" }));
    await user.click(await screen.findByRole("button", { name: "Simulate provider failure" }));

    expect(await screen.findByRole("heading", { name: "Payment didn't go through" })).toBeInTheDocument();
    expect(backend.callsTo("POST", "/api/bookings")).toHaveLength(0);
  });

  it("shows the backend's reason when the dates were taken meanwhile", async () => {
    setup({ bookingError: "Property is not available for the selected dates" });
    const user = userEvent.setup();
    open(`/stays/p2/checkout?checkIn=${day(20)}&checkOut=${day(22)}`);

    await user.click(await screen.findByRole("button", { name: "Continue to payment" }));
    await user.type(screen.getByLabelText("UPI address"), "asha@okbank");
    await user.click(screen.getByRole("button", { name: "Continue in sandbox" }));
    await user.click(await screen.findByRole("button", { name: "Simulate provider confirmation" }));

    expect(await screen.findByText("Property is not available for the selected dates")).toBeInTheDocument();
  });

  it("sends a missing or past date back to the stay page", async () => {
    setup();
    open(`/stays/p2/checkout?checkIn=2020-01-01&checkOut=2020-01-03`);
    expect(await screen.findByRole("heading", { name: "Beach House" })).toBeInTheDocument();
  });
});

describe("Trips", () => {
  const booking = (id, status, from, to, title = "ABC Villa") => ({
    _id: id,
    property: { _id: "p1", title, location: "Hyderabad", pricePerNight: 3500 },
    guest: "g1",
    checkIn: iso(day(from)),
    checkOut: iso(day(to)),
    totalPrice: 3500 * (to - from),
    status
  });

  it("splits upcoming trips from the history", async () => {
    setup({
      bookings: [
        booking("bk0000000001", "confirmed", 10, 12),
        booking("bk0000000002", "cancelled", 20, 22),
        booking("bk0000000003", "confirmed", -10, -8)
      ]
    });
    signIn("guest");
    renderApp("/trips");

    expect(await screen.findByRole("heading", { name: "Upcoming trip" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Booking history" })).toBeInTheDocument();
    expect(screen.getAllByText("cancelled").length).toBeGreaterThan(0);
    expect(screen.getAllByRole("link", { name: "View booking" })).toHaveLength(3);
  });

  it("cancels a booking after confirming in a popup", async () => {
    const backend = setup({ bookings: [booking("bk0000000001", "confirmed", 10, 12)] });
    const user = userEvent.setup();
    signIn("guest");
    renderApp("/trips/bk0000000001");

    await user.click(await screen.findByRole("button", { name: "Cancel booking" }));
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Cancel booking" }));

    expect(await screen.findByText("Booking cancelled")).toBeInTheDocument();
    expect(backend.callsTo("PATCH", "/api/bookings/bk0000000001/cancel")).toHaveLength(1);
  });

  it("extends a stay with a later check-out day", async () => {
    const backend = setup({ bookings: [booking("bk0000000001", "confirmed", 10, 12)] });
    const user = userEvent.setup();
    signIn("guest");
    renderApp("/trips/bk0000000001");

    await user.type(await screen.findByLabelText("New check-out date"), day(15));
    await user.click(screen.getByRole("button", { name: "Extend stay" }));

    expect(await screen.findByText("Booking extended")).toBeInTheDocument();
    expect(backend.callsTo("PATCH", "/api/bookings/bk0000000001/extend")[0].body).toEqual({ newCheckOut: day(15) });
  });

  it("offers a review only after the stay has ended", async () => {
    const backend = setup({ bookings: [booking("bk0000000009", "confirmed", -10, -8)] });
    const user = userEvent.setup();
    signIn("guest");
    renderApp("/trips/bk0000000009");

    await user.click(await screen.findByRole("button", { name: "Write a review" }));
    await user.click(screen.getByRole("radio", { name: "4 stars" }));
    await user.type(screen.getByLabelText("Your review"), "Great stay, very calm");
    await user.click(screen.getByRole("button", { name: "Submit review" }));

    expect(await screen.findByText(/your review is published/i)).toBeInTheDocument();
    expect(backend.callsTo("POST", "/api/reviews/p1")[0].body).toEqual({
      bookingId: "bk0000000009",
      rating: 4,
      comment: "Great stay, very calm"
    });
  });

  it("does not offer a review for an upcoming stay", async () => {
    setup({ bookings: [booking("bk0000000001", "confirmed", 10, 12)] });
    signIn("guest");
    renderApp("/trips/bk0000000001");

    await screen.findByRole("heading", { name: "Booking details" });
    expect(screen.queryByRole("button", { name: "Write a review" })).not.toBeInTheDocument();
  });
});

describe("Become a host", () => {
  it("sends the host application and explains what happens next", async () => {
    const backend = setup();
    const user = userEvent.setup();
    signIn("guest");
    renderApp("/become-a-host");

    await user.click(await screen.findByRole("button", { name: "Get started" }));

    expect(await screen.findByRole("status")).toHaveTextContent(/log out and log in again/i);
    expect(backend.callsTo("POST", "/api/host/apply")).toHaveLength(1);
  });
});
