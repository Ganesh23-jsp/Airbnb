import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../../lib/auth.jsx";
import Logo from "../../components/Logo.jsx";
import { BuildingIcon, CalendarIcon, GridIcon, LogOutIcon, PlusIcon, UserIcon } from "../../components/Icons.jsx";

const LINKS = [
  { to: "/host", label: "Overview", icon: <GridIcon size={16} />, end: true },
  { to: "/host/properties", label: "My Properties", icon: <BuildingIcon size={16} /> },
  { to: "/host/properties/new", label: "Add Property", icon: <PlusIcon size={16} /> },
  { to: "/host/bookings", label: "Manage Bookings", icon: <CalendarIcon size={16} /> },
  { to: "/host/profile", label: "Profile", icon: <UserIcon size={16} /> }
];

// Host workspace: the logo opens the host dashboard (Overview)
export default function HostLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="workspace host-workspace">
      <aside className="sidebar">
        <Logo to="/host" label="Host dashboard" />
        <p className="sidebar-label">HOST WORKSPACE</p>
        <nav>
          {LINKS.map((link) => (
            <NavLink key={link.to} to={link.to} end={link.end} className="side-link">
              {link.icon}
              {link.label}
            </NavLink>
          ))}
        </nav>
        <button
          type="button"
          className="side-link side-logout"
          onClick={() => {
            logout();
            navigate("/");
          }}
        >
          <LogOutIcon size={16} />
          Log out
        </button>
      </aside>

      <div className="workspace-main">
        <header className="workspace-top">
          <span className="muted">Hosting</span>
          <div className="top-actions">
            <Link to="/" className="btn btn-outline btn-small">
              Guest site ↗
            </Link>
            <span className="user-chip">
              <span className="account-avatar">{user.name.charAt(0).toUpperCase()}</span>
              {user.name}
            </span>
          </div>
        </header>

        <nav className="workspace-tabs" aria-label="Host sections">
          {LINKS.map((link) => (
            <NavLink key={link.to} to={link.to} end={link.end}>
              {link.label}
            </NavLink>
          ))}
        </nav>

        <div className="workspace-body">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
