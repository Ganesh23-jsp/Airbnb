import { useState } from "react";
import { addDays, formatMonthYear, parseDate, todayString, toDateOnly } from "../lib/format.js";
import { ChevronLeftIcon, ChevronRightIcon } from "./Icons.jsx";

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

const monthStart = (text) => `${text.slice(0, 7)}-01`;

const addMonths = (start, count) => {
  const date = parseDate(start);
  return toDateOnly(new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + count, 1)));
};

const daysInMonth = (start) => {
  const date = parseDate(start);
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate();
};

function Month({ start, today, checkIn, checkOut, canSelect, onPick }) {
  const blanks = parseDate(start).getUTCDay();
  const total = daysInMonth(start);
  const cells = [];

  for (let i = 0; i < blanks; i += 1) cells.push(<span key={`b${i}`} className="cal-blank" />);

  for (let day = 1; day <= total; day += 1) {
    const date = `${start.slice(0, 8)}${String(day).padStart(2, "0")}`;
    const selectable = canSelect(date);
    const isStart = date === checkIn;
    const isEnd = date === checkOut;
    const inRange = checkIn && checkOut && date > checkIn && date < checkOut;

    const classes = ["cal-day"];
    if (isStart || isEnd) classes.push("cal-selected");
    if (inRange) classes.push("cal-range");
    if (date === today) classes.push("cal-today");

    cells.push(
      <button
        key={date}
        type="button"
        className={classes.join(" ")}
        disabled={!selectable}
        aria-label={date}
        aria-pressed={isStart || isEnd}
        onClick={() => onPick(date)}
      >
        {day}
      </button>
    );
  }

  return (
    <div className="cal-month">
      <p className="cal-title">{formatMonthYear(start)}</p>
      <div className="cal-grid">
        {WEEKDAYS.map((name) => (
          <span key={name} className="cal-weekday">
            {name}
          </span>
        ))}
        {cells}
      </div>
    </div>
  );
}

// Pick a check-in day, then a check-out day. Days before today, and nights that
// are already booked (blockedNights), cannot be chosen.
export default function DateRangePicker({ checkIn, checkOut, onChange, blockedNights = new Set() }) {
  const today = todayString();
  const [first, setFirst] = useState(() => monthStart(checkIn || today));

  const nightBlockedBetween = (from, to) => {
    for (let day = from; day < to; day = addDays(day, 1)) {
      if (blockedNights.has(day)) return true;
    }

    return false;
  };

  const choosingCheckOut = Boolean(checkIn) && !checkOut;

  const canSelect = (date) => {
    if (date < today) return false;

    if (choosingCheckOut && date > checkIn) return !nightBlockedBetween(checkIn, date);

    return !blockedNights.has(date);
  };

  const handlePick = (date) => {
    if (!canSelect(date)) return;

    if (choosingCheckOut && date > checkIn) onChange(checkIn, date);
    else onChange(date, "");
  };

  const canGoBack = first > monthStart(today);

  return (
    <div className="calendar">
      <div className="cal-nav">
        <button
          type="button"
          className="icon-button small"
          aria-label="Previous month"
          disabled={!canGoBack}
          onClick={() => setFirst(addMonths(first, -1))}
        >
          <ChevronLeftIcon size={14} />
        </button>
        <button
          type="button"
          className="icon-button small"
          aria-label="Next month"
          onClick={() => setFirst(addMonths(first, 1))}
        >
          <ChevronRightIcon size={14} />
        </button>
      </div>

      <div className="cal-months">
        {[first, addMonths(first, 1)].map((start) => (
          <Month
            key={start}
            start={start}
            today={today}
            checkIn={checkIn}
            checkOut={checkOut}
            canSelect={canSelect}
            onPick={handlePick}
          />
        ))}
      </div>
    </div>
  );
}
