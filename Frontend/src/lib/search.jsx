import { createContext, useContext, useMemo, useState } from "react";
import { formatRange, plural } from "./format.js";

const SearchContext = createContext(null);

const emptyGuests = { adults: 1, children: 0, infants: 0, pets: 0 };

// What the guest typed in the Where / When / Who boxes
export function SearchProvider({ children }) {
  const [location, setLocation] = useState("");
  const [checkIn, setCheckIn] = useState("");
  const [checkOut, setCheckOut] = useState("");
  const [guests, setGuests] = useState(emptyGuests);
  const [guestsChosen, setGuestsChosen] = useState(false);

  const value = useMemo(() => {
    const guestCount = guests.adults + guests.children;

    return {
      location,
      checkIn,
      checkOut,
      guests,
      guestCount,
      setLocation,
      setDates: (inDate, outDate) => {
        setCheckIn(inDate);
        setCheckOut(outDate);
      },
      setGuests: (next) => {
        setGuests(next);
        setGuestsChosen(true);
      },
      setAll: ({ location: l = "", checkIn: i = "", checkOut: o = "", guestCount: g = 0 }) => {
        setLocation(l);
        setCheckIn(i);
        setCheckOut(o);
        setGuests(g > 0 ? { ...emptyGuests, adults: g } : emptyGuests);
        setGuestsChosen(g > 0);
      },
      clear: () => {
        setLocation("");
        setCheckIn("");
        setCheckOut("");
        setGuests(emptyGuests);
        setGuestsChosen(false);
      },
      whereLabel: location || "Search destinations",
      whenLabel: checkIn && checkOut ? formatRange(checkIn, checkOut) : "Add dates",
      whoLabel: guestsChosen ? plural(guestCount, "guest") : "Add guests"
    };
  }, [location, checkIn, checkOut, guests, guestsChosen]);

  return <SearchContext.Provider value={value}>{children}</SearchContext.Provider>;
}

export const useSearch = () => useContext(SearchContext);

// Builds the /explore address for the current search
export const exploreUrl = ({ location, checkIn, checkOut, guestCount }, guestsChosen = true) => {
  const params = new URLSearchParams();

  if (location) params.set("location", location);
  if (checkIn && checkOut) {
    params.set("checkIn", checkIn);
    params.set("checkOut", checkOut);
  }
  if (guestsChosen && guestCount > 0) params.set("guests", String(guestCount));

  const query = params.toString();
  return query ? `/explore?${query}` : "/explore";
};
