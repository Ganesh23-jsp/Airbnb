import { describe, expect, it } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createBackend, day, iso, renderApp, signIn } from "./helpers.jsx";

const hostBooking = (id, status, from, to, guest = "Ananya Mehta") => ({
  _id: id,
  property: { _id: "p1", title: "ABC Villa", location: "Hyderabad", pricePerNight: 3500 },
  guest: { _id: "g1", name: guest, email: `${guest.split(" ")[0].toLowerCase()}@example.com` },
  checkIn: iso(day(from)),
  checkOut: iso(day(to)),
  totalPrice: 3500 * (to - from),
  status
});

const setup = (overrides) => {
  const backend = createBackend(overrides);
  backend.install();
  return backend;
};

const png = () => new File(["fake image bytes"], "front.png", { type: "image/png" });

describe("Host workspace", () => {
  it("opens the host dashboard when the logo is clicked", async () => {
    setup();
    const user = userEvent.setup();
    signIn("host");
    renderApp("/host/properties");

    await screen.findByRole("heading", { name: "My Properties" });
    await user.click(screen.getByRole("link", { name: "Host dashboard" }));

    expect(await screen.findByRole("heading", { name: /good morning, maya/i })).toBeInTheDocument();
  });

  it("counts the host's own properties and upcoming reservations", async () => {
    setup({
      bookings: [
        hostBooking("bk0000000001", "confirmed", 10, 12),
        hostBooking("bk0000000002", "confirmed", 20, 23, "Rohan Mehta"),
        hostBooking("bk0000000003", "cancelled", 30, 32)
      ]
    });
    signIn("host");
    renderApp("/host");

    const properties = (await screen.findByText("Total properties")).closest(".stat");
    expect(within(properties).getByText("1")).toBeInTheDocument();

    const upcoming = screen.getByText("Upcoming bookings").closest(".stat");
    await waitFor(() => expect(within(upcoming).getByText("2")).toBeInTheDocument());

    const total = screen.getByText("Total bookings").closest(".stat");
    expect(within(total).getByText("3")).toBeInTheDocument();
    expect(within(total).getByText("2 confirmed")).toBeInTheDocument();

    expect(screen.getByRole("img", { name: /booked nights over the last 6 months/i })).toBeInTheDocument();
    expect(screen.getByText("Rohan Mehta")).toBeInTheDocument();
  });

  it("lists only the host's properties and deletes one after confirming", async () => {
    const backend = setup();
    const user = userEvent.setup();
    signIn("host");
    renderApp("/host/properties");

    expect(await screen.findByText("ABC Villa")).toBeInTheDocument();
    expect(screen.queryByText("Beach House")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Delete" }));
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Delete property" }));

    expect(await screen.findByText("ABC Villa was deleted")).toBeInTheDocument();
    expect(backend.callsTo("DELETE", "/api/properties/p1")).toHaveLength(1);
  });

  it("creates a property and then uploads its photos", async () => {
    const backend = setup();
    const user = userEvent.setup();
    signIn("host");
    renderApp("/host/properties/new");

    await user.type(await screen.findByLabelText("Property title"), "Lake Cottage");
    await user.type(screen.getByLabelText("Location"), "Udaipur");
    await user.type(screen.getByLabelText(/price per night/i), "5200");
    await user.upload(screen.getByLabelText(/upload photos/i), [png()]);
    await user.click(screen.getByRole("button", { name: "Create listing" }));

    expect(await screen.findByRole("heading", { name: "My Properties" })).toBeInTheDocument();

    expect(backend.callsTo("POST", "/api/properties")[0].body).toEqual({
      title: "Lake Cottage",
      location: "Udaipur",
      pricePerNight: 5200
    });

    const upload = backend.callsTo("POST", "/api/properties/new1/images")[0];
    expect(upload).toBeTruthy();
  });

  it("checks the title and price before sending anything", async () => {
    const backend = setup();
    const user = userEvent.setup();
    signIn("host");
    renderApp("/host/properties/new");

    await user.click(await screen.findByRole("button", { name: "Create listing" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Enter a property title");

    await user.type(screen.getByLabelText("Property title"), "Lake Cottage");
    await user.type(screen.getByLabelText("Location"), "Udaipur");
    await user.type(screen.getByLabelText(/price per night/i), "-5");
    await user.click(screen.getByRole("button", { name: "Create listing" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("positive number");

    expect(backend.callsTo("POST", "/api/properties")).toHaveLength(0);
  });

  it("refuses a photo that is not an image before it is uploaded", async () => {
    setup();
    const user = userEvent.setup({ applyAccept: false });
    signIn("host");
    renderApp("/host/properties/new");

    await user.upload(await screen.findByLabelText(/upload photos/i), [
      new File(["hello"], "notes.txt", { type: "text/plain" })
    ]);

    expect(await screen.findByRole("alert")).toHaveTextContent("notes.txt is not a JPEG, PNG or WebP image");
  });

  it("marks the details the backend cannot store yet as switched off", async () => {
    setup();
    signIn("host");
    renderApp("/host/properties/new");

    const group = await screen.findByRole("group", { name: /description, capacity and house rules/i });
    expect(group).toBeDisabled();
    expect(screen.getAllByText(/nothing you enter here is stored/i).length).toBeGreaterThan(0);
  });

  it("edits an existing property with the values filled in", async () => {
    const backend = setup();
    const user = userEvent.setup();
    signIn("host");
    renderApp("/host/properties/p1/edit");

    const title = await screen.findByLabelText("Property title");
    expect(title).toHaveValue("ABC Villa");
    expect(screen.getByLabelText(/price per night/i)).toHaveValue(3500);

    await user.clear(screen.getByLabelText(/price per night/i));
    await user.type(screen.getByLabelText(/price per night/i), "3900");
    await user.click(screen.getByRole("button", { name: "Update property" }));

    expect(await screen.findByRole("heading", { name: "My Properties" })).toBeInTheDocument();
    expect(backend.callsTo("PUT", "/api/properties/p1")[0].body).toEqual({
      title: "ABC Villa",
      location: "Hyderabad",
      pricePerNight: 3900
    });
  });

  it("does not let a host open another host's property for editing", async () => {
    setup();
    signIn("host");
    renderApp("/host/properties/p2/edit");

    expect(await screen.findByRole("alert")).toHaveTextContent(/not found, or it is not yours/i);
  });

  it("filters the reservations table by status and opens a reservation", async () => {
    setup({
      bookings: [
        hostBooking("bk0000000001", "confirmed", 10, 12, "Ananya Mehta"),
        hostBooking("bk0000000002", "cancelled", 20, 22, "Rohan Mehta")
      ]
    });
    const user = userEvent.setup();
    signIn("host");
    renderApp("/host/bookings");

    expect(await screen.findByText("Ananya Mehta")).toBeInTheDocument();
    expect(screen.getByText("Rohan Mehta")).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText("Filter by status"), "cancelled");
    expect(screen.queryByText("Ananya Mehta")).not.toBeInTheDocument();
    expect(screen.getByText("Rohan Mehta")).toBeInTheDocument();

    await user.click(screen.getByRole("link", { name: "Details" }));
    expect(await screen.findByRole("heading", { name: /reservation AB-000002/i })).toBeInTheDocument();
    expect(screen.getByText("rohan@example.com")).toBeInTheDocument();
  });
});

describe("Admin console", () => {
  it("opens the admin dashboard when the logo is clicked", async () => {
    setup();
    const user = userEvent.setup();
    signIn("admin");
    renderApp("/admin/properties");

    await screen.findByRole("heading", { name: "Property Management" });
    await user.click(screen.getByRole("link", { name: "Admin dashboard" }));

    expect(await screen.findByRole("heading", { name: "Platform overview" })).toBeInTheDocument();
  });

  it("shows real counts and says which numbers are not available yet", async () => {
    setup();
    signIn("admin");
    renderApp("/admin");

    const properties = (await screen.findByText("Total properties")).closest(".stat");
    await waitFor(() => expect(within(properties).getByText("3")).toBeInTheDocument());

    const pending = screen.getByText("Pending host applications").closest(".stat");
    await waitFor(() => expect(within(pending).getByText("1")).toBeInTheDocument());

    expect(screen.getAllByText("Needs a backend endpoint")).toHaveLength(2);
  });

  it("approves a host application and refreshes the list", async () => {
    const backend = setup();
    const user = userEvent.setup();
    signIn("admin");
    renderApp("/admin/users");

    expect(await screen.findByText("Priya Nair")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Approve" }));

    expect(await screen.findByText(/approved successfully/i)).toBeInTheDocument();
    expect(backend.callsTo("PATCH", "/api/admin/host-applications/u9/approve")).toHaveLength(1);
    expect(await screen.findByText("No pending applications")).toBeInTheDocument();
  });

  it("rejects a host application", async () => {
    const backend = setup();
    const user = userEvent.setup();
    signIn("admin");
    renderApp("/admin/users");

    await user.click(await screen.findByRole("button", { name: "Reject" }));
    expect(await screen.findByText(/rejected successfully/i)).toBeInTheDocument();
    expect(backend.callsTo("PATCH", "/api/admin/host-applications/u9/reject")).toHaveLength(1);
  });

  it("deletes any property after confirming", async () => {
    const backend = setup();
    const user = userEvent.setup();
    signIn("admin");
    renderApp("/admin/properties");

    const row = (await screen.findByText("Beach House")).closest("tr");
    await user.click(within(row).getByRole("button", { name: "Delete" }));
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Delete property" }));

    expect(await screen.findByText("Beach House was deleted")).toBeInTheDocument();
    expect(backend.callsTo("DELETE", "/api/properties/p2")).toHaveLength(1);
  });

  it("is honest that the booking directory is not available yet", async () => {
    setup();
    signIn("admin");
    renderApp("/admin/bookings");

    expect(await screen.findByRole("heading", { name: "Not available yet" })).toBeInTheDocument();
  });
});
