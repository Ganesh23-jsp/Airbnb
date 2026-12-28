import { Link, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../lib/auth.jsx";
import { exploreUrl, useSearch } from "../lib/search.jsx";
import { useUi } from "../lib/ui.jsx";
import Logo from "./Logo.jsx";
import ModalHost from "./modals/ModalHost.jsx";
import { MenuIcon, SearchIcon, UserIcon } from "./Icons.jsx";

const THIS_YEAR = new Date().getFullYear();

function SiteHeader() {
  const { user } = useAuth();
  const search = useSearch();
  const { openModal } = useUi();
  const navigate = useNavigate();

  const runSearch = () => navigate(exploreUrl(search, search.whoLabel !== "Add guests"));

  return (
    <header className="site-header">
      <div className="container header-inner">
        <Logo to="/" />

        <div className="search-pill" role="search">
          <button type="button" onClick={() => openModal("where")}>
            <strong>Where</strong>
            <span>{search.location || ""}</span>
          </button>
          <button type="button" onClick={() => openModal("dates")}>
            <strong>When</strong>
            <span>{search.checkIn && search.checkOut ? search.whenLabel : ""}</span>
          </button>
          <button type="button" onClick={() => openModal("guests")}>
            <strong>Who</strong>
            <span>{search.whoLabel === "Add guests" ? "" : search.whoLabel}</span>
          </button>
          <button type="button" className="pill-search" aria-label="Search stays" onClick={runSearch}>
            <SearchIcon size={15} />
          </button>
        </div>

        <nav className="header-nav">
          {(!user || user.role === "guest") && (
            <Link to="/become-a-host" className="nav-link">
              Become a host
            </Link>
          )}
          {user && user.role === "host" && (
            <Link to="/host" className="nav-link">
              Switch to hosting
            </Link>
          )}
          {user && user.role === "admin" && (
            <Link to="/admin" className="nav-link">
              Admin console
            </Link>
          )}
          <button type="button" className="account-button" onClick={() => openModal("menu")}>
            <MenuIcon size={16} />
            <span className="account-avatar">
              {user ? user.name.charAt(0).toUpperCase() : <UserIcon size={14} />}
            </span>
            <span className="account-text">Account</span>
          </button>
        </nav>
      </div>
    </header>
  );
}

function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <div>
          <Logo to="/" />
          <p className="muted">Extraordinary stays, made simple.</p>
        </div>
        <div>
          <h4>Explore</h4>
          <Link to="/explore">All stays</Link>
          <Link to="/trips">My trips</Link>
        </div>
        <div>
          <h4>Hosting</h4>
          <Link to="/become-a-host">Become a host</Link>
          <Link to="/host">Host workspace</Link>
        </div>
      </div>
      <div className="container footer-base">
        <span>© {THIS_YEAR} airbnb. · Privacy · Terms</span>
      </div>
    </footer>
  );
}

// Header + page + footer used by every guest page
export default function SiteLayout() {
  return (
    <div className="site">
      <SiteHeader />
      <main className="site-main">
        <Outlet />
      </main>
      <SiteFooter />
      <ModalHost />
    </div>
  );
}
