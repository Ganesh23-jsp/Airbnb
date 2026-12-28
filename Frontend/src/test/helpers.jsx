import { render } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { vi } from "vitest";
import App from "../App.jsx";
import { AuthProvider } from "../lib/auth.jsx";
import { SearchProvider } from "../lib/search.jsx";
import { UiProvider } from "../lib/ui.jsx";
import { addDays, todayString } from "../lib/format.js";

const b64 = (object) =>
  btoa(JSON.stringify(object)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

export const makeToken = (role = "guest", expiresInSeconds = 3600) =>
  `${b64({ alg: "HS256", typ: "JWT" })}.${b64({
    userId: "x",
    role,
    exp: Math.floor(Date.now() / 1000) + expiresInSeconds
  })}.sig`;

export const users = {
  guest: { id: "g1", name: "Asha Rao", email: "asha@example.com", role: "guest" },
  host: { id: "host1", name: "Maya Rao", email: "maya@example.com", role: "host" },
  admin: { id: "adm1", name: "Admin User", email: "admin@example.com", role: "admin" }
};

export const signIn = (role) => {
  sessionStorage.setItem("airbnb_auth", JSON.stringify({ token: makeToken(role), user: users[role] }));
};

export const day = (offset) => addDays(todayString(), offset);
const iso = (text) => `${text}T00:00:00.000Z`;

// A small stand-in for the real backend, kept in memory
export function createBackend(overrides = {}) {
  const state = {
    calls: [],
    properties: [
      { _id: "p1", title: "ABC Villa", location: "Hyderabad", pricePerNight: 3500, owner: "host1", images: ["/uploads/a.jpg"], createdAt: "2026-12-13T09:00:00.000Z" },
      { _id: "p2", title: "Beach House", location: "Goa", pricePerNight: 2500, owner: "host2", images: [], createdAt: "2026-10-31T09:00:00.000Z" },
      { _id: "p3", title: "Cedar Cabin", location: "Manali", pricePerNight: 8200, owner: "host2", images: [], createdAt: "2026-11-20T09:00:00.000Z" }
    ],
    reviews: {
      p1: [
        { _id: "r1", rating: 5, comment: "Spotless and quiet", guest: { name: "Rohan" }, createdAt: "2026-12-01T00:00:00.000Z" },
        { _id: "r2", rating: 5, comment: "Lovely host", guest: { name: "Kiara" }, createdAt: "2026-12-02T00:00:00.000Z" },
        { _id: "r3", rating: 5, comment: "Would stay again", guest: { name: "Dev" }, createdAt: "2026-12-03T00:00:00.000Z" }
      ]
    },
    availability: {},
    bookings: [],
    applications: [{ _id: "u9", name: "Priya Nair", email: "priya@example.com", hostApplicationStatus: "pending", createdAt: "2026-12-10T00:00:00.000Z" }],
    accounts: { "asha@example.com": { password: "secret123", user: users.guest } },
    bookingError: null,
    ...overrides
  };

  const reply = (body, status = 200) => ({ ok: status < 400, status, json: async () => body });
  const fail = (message, status) => reply({ success: false, message }, status);

  const handle = async (url, options = {}) => {
    const method = options.method || "GET";
    const path = url.replace("http://localhost:3000", "");
    const [route, query = ""] = path.split("?");
    const params = new URLSearchParams(query);
    let body = options.body;

    if (typeof body === "string") body = JSON.parse(body);

    state.calls.push({ method, route, params, body, headers: options.headers || {} });

    let match;

    if (route === "/api/properties" && method === "GET") {
      const location = (params.get("location") || "").toLowerCase();
      const min = Number(params.get("minPrice") || 0);
      const max = Number(params.get("maxPrice") || Infinity);
      const list = state.properties.filter(
        (p) => p.location.toLowerCase().includes(location) && p.pricePerNight >= min && p.pricePerNight <= max
      );
      return reply({ success: true, count: list.length, properties: list });
    }

    if (route === "/api/properties" && method === "POST") {
      const property = { _id: "new1", images: [], owner: "host1", createdAt: new Date().toISOString(), ...body };
      state.properties.push(property);
      return reply({ success: true, message: "Property created successfully", property }, 201);
    }

    if ((match = route.match(/^\/api\/properties\/(\w+)\/images$/)) && method === "POST") {
      const property = state.properties.find((p) => p._id === match[1]);
      const files = options.body.getAll("photos");
      property.images.push(...files.map((_, i) => `/uploads/new-${i}.jpg`));
      return reply({ success: true, message: "Photos uploaded successfully", property }, 201);
    }

    if ((match = route.match(/^\/api\/properties\/(\w+)$/))) {
      const index = state.properties.findIndex((p) => p._id === match[1]);
      if (method === "PUT") {
        Object.assign(state.properties[index], body);
        return reply({ success: true, property: state.properties[index] });
      }
      if (method === "DELETE") {
        state.properties.splice(index, 1);
        return reply({ success: true, message: "Property deleted successfully" });
      }
    }

    if ((match = route.match(/^\/api\/reviews\/(\w+)$/))) {
      if (method === "GET") {
        const reviews = state.reviews[match[1]] || [];
        return reply({ success: true, totalReviews: reviews.length, reviews });
      }
      if (method === "POST") {
        state.reviews[match[1]] = [...(state.reviews[match[1]] || []), { _id: "rn", ...body, guest: { name: "Asha Rao" }, createdAt: new Date().toISOString() }];
        return reply({ success: true, message: "Review submitted successfully" }, 201);
      }
    }

    if ((match = route.match(/^\/api\/bookings\/availability\/(\w+)$/))) {
      return reply({ success: true, propertyId: match[1], bookedRanges: state.availability[match[1]] || [] });
    }

    if (route === "/api/bookings" && method === "POST") {
      if (state.bookingError) return fail(state.bookingError, 409);
      const property = state.properties.find((p) => p._id === body.propertyId);
      const nights = (new Date(body.checkOut) - new Date(body.checkIn)) / 86400000;
      const booking = {
        _id: "bk0000000001",
        property: body.propertyId,
        guest: "g1",
        checkIn: iso(body.checkIn),
        checkOut: iso(body.checkOut),
        totalPrice: nights * property.pricePerNight,
        status: "confirmed"
      };
      state.bookings.push({ ...booking, property: { _id: property._id, title: property.title, location: property.location, pricePerNight: property.pricePerNight } });
      return reply({ success: true, message: "Booking confirmed", booking }, 201);
    }

    if (route === "/api/bookings/my") return reply({ success: true, count: state.bookings.length, bookings: state.bookings });
    if (route === "/api/bookings/host") return reply({ success: true, count: state.bookings.length, bookings: state.bookings });

    if ((match = route.match(/^\/api\/bookings\/(\w+)\/(cancel|extend)$/))) {
      const booking = state.bookings.find((b) => b._id === match[1]);
      if (match[2] === "cancel") booking.status = "cancelled";
      else booking.checkOut = iso(body.newCheckOut);
      return reply({ success: true, message: match[2] === "cancel" ? "Booking cancelled" : "Booking extended", booking });
    }

    if (route === "/api/auth/login") {
      const account = state.accounts[body.email];
      if (!account || account.password !== body.password) return fail("Invalid email or password", 401);
      return reply({ success: true, message: "Login successful", token: makeToken(account.user.role), user: account.user });
    }

    if (route === "/api/auth/signup") {
      if (state.accounts[body.email]) return fail("Email already registered", 409);
      const user = { id: "g2", name: body.name, email: body.email, role: "guest" };
      state.accounts[body.email] = { password: body.password, user };
      return reply({ success: true, message: "User registered successfully", user }, 201);
    }

    if (route === "/api/host/apply") return reply({ success: true, message: "Host application submitted successfully" });

    if (route === "/api/admin/host-applications") {
      return reply({ success: true, count: state.applications.length, applications: state.applications });
    }

    if ((match = route.match(/^\/api\/admin\/host-applications\/(\w+)\/(approve|reject)$/))) {
      state.applications = state.applications.filter((a) => a._id !== match[1]);
      return reply({ success: true, message: `Host application ${match[2] === "approve" ? "approved" : "rejected"} successfully` });
    }

    return fail(`Unexpected request: ${method} ${route}`, 404);
  };

  state.install = () => vi.stubGlobal("fetch", vi.fn(handle));
  state.callsTo = (method, route) => state.calls.filter((c) => c.method === method && c.route === route);

  return state;
}

export const renderApp = (path = "/") =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <SearchProvider>
          <UiProvider>
            <App />
          </UiProvider>
        </SearchProvider>
      </AuthProvider>
    </MemoryRouter>
  );

export { iso };
