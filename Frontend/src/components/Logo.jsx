import { Link } from "react-router-dom";
import { APP_NAME } from "../config.js";

// The brand mark. Clicking it goes to `to` (the home page unless told otherwise).
export default function Logo({ to = "/", label }) {
  return (
    <Link to={to} className="logo" aria-label={label || `${APP_NAME} home`}>
      <svg viewBox="0 0 32 32" width="26" height="26" aria-hidden="true">
        <path
          d="M6 27V16a10 10 0 0 1 20 0v11"
          fill="none"
          stroke="currentColor"
          strokeWidth="3.4"
          strokeLinecap="round"
        />
        <path d="M11 27v-9.5a5 5 0 0 1 10 0V27" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" opacity="0.55" />
      </svg>
      <span className="logo-text">{APP_NAME}.</span>
    </Link>
  );
}
