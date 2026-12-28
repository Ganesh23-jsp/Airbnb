import { useEffect, useMemo, useState } from "react";
import { api } from "../../api.js";
import { MAX_GUESTS } from "../../config.js";
import { formatRange, nightsBetween, plural } from "../../lib/format.js";
import { useProperties } from "../../lib/data.js";
import { useSearch } from "../../lib/search.jsx";
import { useUi } from "../../lib/ui.jsx";
import Modal from "../Modal.jsx";
import DateRangePicker from "../DateRangePicker.jsx";
import { LinkIcon, MailIcon, MinusIcon, PinIcon, PlusIcon, SearchIcon } from "../Icons.jsx";

// "Where are you going?"
export function WhereModal() {
  const search = useSearch();
  const { closeModal } = useUi();
  const { properties } = useProperties();
  const [text, setText] = useState(search.location);

  const destinations = useMemo(() => {
    const counts = new Map();

    properties.forEach((property) => {
      counts.set(property.location, (counts.get(property.location) || 0) + 1);
    });

    return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6);
  }, [properties]);

  const choose = (place) => {
    search.setLocation(place);
    closeModal();
  };

  const visible = destinations.filter(([place]) => place.toLowerCase().includes(text.trim().toLowerCase()));

  return (
    <Modal eyebrow="Find your stay" title="Where are you going?" onClose={closeModal}>
      <div className="modal-body">
        <p className="muted">Explore a destination from our listed stays.</p>

        <label className="field">
          <span>Search destinations</span>
          <span className="input-icon">
            <SearchIcon size={16} />
            <input
              type="text"
              placeholder="City, region, or country"
              value={text}
              onChange={(event) => setText(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") choose(text.trim());
              }}
            />
          </span>
        </label>

        <p className="eyebrow">Available stays</p>

        <div className="menu-list">
          {visible.length === 0 && <p className="muted">No listed destination matches. Press Enter to search anyway.</p>}
          {visible.map(([place, count]) => (
            <button key={place} type="button" className="menu-item" onClick={() => choose(place)}>
              <span className="menu-icon">
                <PinIcon size={18} />
              </span>
              <span>
                {place}
                <small>{plural(count, "stay")}</small>
              </span>
            </button>
          ))}
        </div>

        <div className="modal-actions">
          <button type="button" className="btn btn-primary btn-block" onClick={() => choose(text.trim())}>
            Apply destination
          </button>
        </div>
      </div>
    </Modal>
  );
}

// Nights that are already booked for one property, from the availability endpoint
export function useBlockedNights(propertyId) {
  const [blocked, setBlocked] = useState(new Set());

  useEffect(() => {
    if (!propertyId) return undefined;

    let ignore = false;

    api(`/api/bookings/availability/${propertyId}`)
      .then((data) => {
        if (ignore) return;

        const nights = new Set();

        data.bookedRanges.forEach((range) => {
          const start = new Date(range.checkIn);
          const end = new Date(range.checkOut);

          for (let t = start.getTime(); t < end.getTime(); t += 86400000) {
            nights.add(new Date(t).toISOString().slice(0, 10));
          }
        });

        setBlocked(nights);
      })
      .catch(() => {});

    return () => {
      ignore = true;
    };
  }, [propertyId]);

  return blocked;
}

// "Choose your dates"
export function DatesModal({ propertyId }) {
  const search = useSearch();
  const { closeModal } = useUi();
  const [checkIn, setCheckIn] = useState(search.checkIn);
  const [checkOut, setCheckOut] = useState(search.checkOut);
  const blocked = useBlockedNights(propertyId);

  const ready = checkIn && checkOut;

  return (
    <Modal eyebrow="Plan your trip" title="Choose your dates" onClose={closeModal} wide>
      <div className="modal-body">
        <p className="muted">
          {ready
            ? `Check in ${formatRange(checkIn, checkOut).split("–")[0]} · ${plural(nightsBetween(checkIn, checkOut), "night")}`
            : checkIn
              ? "Now choose your check-out day"
              : "Choose your check-in day"}
        </p>

        <DateRangePicker
          checkIn={checkIn}
          checkOut={checkOut}
          blockedNights={blocked}
          onChange={(inDate, outDate) => {
            setCheckIn(inDate);
            setCheckOut(outDate);
          }}
        />

        <div className="modal-footer">
          <div>
            {ready && (
              <>
                <strong>{formatRange(checkIn, checkOut)}</strong>
                <small>{plural(nightsBetween(checkIn, checkOut), "night")}</small>
              </>
            )}
          </div>
          <div className="button-row">
            {(checkIn || checkOut) && (
              <button
                type="button"
                className="btn btn-outline btn-small"
                onClick={() => {
                  setCheckIn("");
                  setCheckOut("");
                }}
              >
                Clear
              </button>
            )}
            <button
              type="button"
              className="btn btn-primary btn-small"
              disabled={!ready}
              onClick={() => {
                search.setDates(checkIn, checkOut);
                closeModal();
              }}
            >
              Apply dates
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
}

function Counter({ label, hint, value, min = 0, canAdd, onChange }) {
  return (
    <div className="counter-row">
      <div>
        <strong>{label}</strong>
        <small>{hint}</small>
      </div>
      <div className="counter">
        <button
          type="button"
          className="icon-button small"
          aria-label={`Fewer ${label.toLowerCase()}`}
          disabled={value <= min}
          onClick={() => onChange(value - 1)}
        >
          <MinusIcon size={14} />
        </button>
        <span aria-live="polite">{value}</span>
        <button
          type="button"
          className="icon-button small"
          aria-label={`More ${label.toLowerCase()}`}
          disabled={!canAdd}
          onClick={() => onChange(value + 1)}
        >
          <PlusIcon size={14} />
        </button>
      </div>
    </div>
  );
}

// "Who's coming?"
export function GuestsModal({ maxGuests = MAX_GUESTS }) {
  const search = useSearch();
  const { closeModal } = useUi();
  const [guests, setGuests] = useState(search.guests);

  const total = guests.adults + guests.children;
  const room = total < maxGuests;
  const set = (key) => (value) => setGuests({ ...guests, [key]: value });

  return (
    <Modal eyebrow="Plan your trip" title="Who's coming?" onClose={closeModal}>
      <div className="modal-body">
        <p className="muted">Up to {maxGuests} guests, not counting infants.</p>

        <Counter label="Adults" hint="Ages 13 and above" value={guests.adults} min={1} canAdd={room} onChange={set("adults")} />
        <Counter label="Children" hint="Ages 2–12" value={guests.children} canAdd={room} onChange={set("children")} />
        <Counter label="Infants" hint="Under 2" value={guests.infants} canAdd={guests.infants < 5} onChange={set("infants")} />
        <Counter label="Pets" hint="Assistance animals welcome" value={guests.pets} canAdd={guests.pets < 3} onChange={set("pets")} />

        <div className="modal-actions">
          <button
            type="button"
            className="btn btn-primary btn-block"
            onClick={() => {
              search.setGuests(guests);
              closeModal();
            }}
          >
            Apply guests
          </button>
        </div>
      </div>
    </Modal>
  );
}

// "Share this stay"
export function ShareModal({ property }) {
  const { closeModal } = useUi();
  const [copied, setCopied] = useState(false);
  const link = `${window.location.origin}/stays/${property._id}`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <Modal eyebrow={property.title} title="Share this stay" onClose={closeModal}>
      <div className="modal-body">
        <p className="muted">Send a little inspiration for your next trip together.</p>

        <div className="share-row">
          <span className="menu-icon">
            <LinkIcon size={16} />
          </span>
          <div>
            <strong>Property link</strong>
            <small>{link}</small>
          </div>
          <button type="button" className="btn btn-outline btn-small" onClick={copy}>
            {copied ? "Copied" : "Copy link"}
          </button>
        </div>

        <a
          className="share-row"
          href={`mailto:?subject=${encodeURIComponent(property.title)}&body=${encodeURIComponent(link)}`}
        >
          <span className="menu-icon">
            <MailIcon size={16} />
          </span>
          <div>
            <strong>Email</strong>
            <small>Share the property link in an email</small>
          </div>
        </a>

        <div className="modal-actions">
          <button type="button" className="btn btn-outline btn-block" onClick={closeModal}>
            Done
          </button>
        </div>
      </div>
    </Modal>
  );
}
