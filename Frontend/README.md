# airbnb: frontend

React + Vite frontend for the airbnb booking app. It talks to the Express/MongoDB backend in `../Backend`.

## Run it

```powershell
cd E:\GANESH\Airbnb\Frontend
npm install
copy .env.example .env      # then edit .env if your backend is not on port 3000
npm run dev                 # opens http://localhost:5173
```

The backend must be running (`node server.js` in `Backend`) and must allow `http://localhost:5173` (it already does, in `server.js`).

| Command | What it does |
|---|---|
| `npm run dev` | development server with live reload |
| `npm run build` | production build into `dist/` |
| `npm test` | 58 automated tests against a fake backend |
| `npm run lint` | code checks |

## Settings (`.env`)

| Name | Meaning |
|---|---|
| `VITE_API_URL` | address of the backend, no trailing slash (default `http://localhost:3000`) |
| `VITE_GOOGLE_CLIENT_ID` | optional; shows "Continue with Google" in the login and signup popups |

Two switches live in `src/config.js`:

- `FEATURES.propertyDetails` (default `false`): turn on after the backend stores description, property type, capacity, amenities and house rules. Until then those parts of the design are switched off, so nothing is shown or typed in that the server would ignore.
- `FEATURES.demoPhotos` (default `true`): shows sample photos for listings that have none. **Turn it off before launch.**

## Pages

| Address | Page | Who |
|---|---|---|
| `/` | Home (hero, search, property rows). **The logo always comes back here** | everyone |
| `/explore` | search results (destination, dates, price range) | everyone |
| `/stays/:id` | property page, reviews, reserve card | everyone |
| `/stays/:id/checkout` | confirm and pay (sandbox) | logged in |
| `/trips`, `/trips/:id` | my bookings, booking details, cancel, extend, review | logged in |
| `/profile`, `/become-a-host` | profile, host application | logged in / everyone |
| `/host` ... | host workspace: overview, properties (add, edit, delete, photos), bookings, profile. **Logo = host dashboard** | host |
| `/admin` ... | admin console: overview, host applications, properties. **Logo = admin dashboard** | admin |

## What is real, what is sandbox, what is missing

**Real (calls your backend):** signup, login, Google login, property list with location and price filters, photo upload and display, availability calendar, booking, my bookings, host bookings, cancel, extend, reviews, host application, admin approve and reject, property create, edit and delete.

**Sandbox:** payment. The design's Razorpay screens are built, but no payment provider is connected. The booking is created when you press "Simulate provider confirmation", and every payment screen says it is a sandbox. Card details are never typed into this site.

**Not available yet (needs backend work), and the screens say so:**

| Missing in the backend | Effect in the frontend |
|---|---|
| property description, type, capacity, amenities, house rules | those form sections are switched off, type chips are disabled |
| number of guests on a booking | the guest count is only used in the search boxes and the checkout summary |
| taxes, discounts, promotions | the price is nights x price per night, exactly what the server charges |
| edit profile endpoint | profile pages are read-only |
| delete a photo endpoint | photos can be added, not removed |
| admin: list all users, all bookings, suspend user | admin shows host applications and properties; users and bookings pages say "not available yet" |
| a rating summary on properties | ratings are worked out from each property's reviews (up to 24 per page) |
| real payments (Razorpay) | sandbox only |

## Differences from the Figma design (on purpose)

- The brand is **airbnb.** instead of "roamstay." The arch mark is a simple drawing of my own, not a logo. Before a public launch, choose your own name and logo; Airbnb's name and logo are trademarks.
- Buttons use a slightly darker red (`--coral-strong`) than the design's desktop red, so white text meets contrast rules. Change `--coral` and `--coral-strong` in `src/styles/base.css` to retune.
- Home rows are named after what they really contain (latest, popular by reviews, guest favourites, luxury by price). "Available near you" and "Available next month" are not built, and the "10% off" banner is replaced by a host banner, because the backend has neither location nor promotions.
- The map is a location card; there is no map service.
- Not built: admin reservation, user-account and property detail pages, the "Make yourself at home" introduction popup, the "Stay a little longer" offer popup, wishlists on the server (the heart saves on this device only).

## Login and security notes

- The login is kept in `sessionStorage`: it survives a refresh and ends when the tab closes. A token that has expired is never restored, and a token the backend rejects logs the user out.
- After an admin approves a host application, the user must log out and log in again to get host rights (the token carries the role).
- Hiding buttons in the page is not security. The backend's own checks decide what is allowed.

## Google sign-in (optional)

1. In Google Cloud Console, create an OAuth client of type **Web application**.
2. Add `http://localhost` and `http://localhost:5173` under **Authorized JavaScript origins**.
3. Put the client ID in `Frontend/.env` as `VITE_GOOGLE_CLIENT_ID`, and the same ID in `Backend/.env` as `GOOGLE_CLIENT_ID`. Restart both.

## Photos in the design

`public/images/demo/` holds sample pictures taken from the Figma file. Check you may use them before publishing, and set `FEATURES.demoPhotos` to `false` for launch.

## Before deploying

- Set `VITE_API_URL` to the real backend address, then run `npm run build` and host the `dist/` folder.
- In `Backend/server.js`, change the allowed CORS address from `http://localhost:5173` to your site's address.
- Photos are stored in the backend's `uploads/` folder. Many hosts erase files that are not in a storage service, so plan cloud storage first.
