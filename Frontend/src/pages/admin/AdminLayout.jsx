import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../../lib/auth.jsx";
import Logo from "../../components/Logo.jsx";
import { BuildingIcon, CalendarIcon, GridIcon, LogOutIcon, UsersIcon } from "../../components/Icons.jsx";

const LINKS = [
  { to: "/admin", label: "Overview", icon: <GridIcon size={16} />, end: true },
  { to: "/admin/users", label: "User Management", icon: <UsersIcon size={16} /> },
  { to: "/admin/properties", label: "Property Management", icon: <BuildingIcon size={16} /> },
  { to: "/admin/bookings", label: "Booking Management", icon: <CalendarIcon size={16} /> }
];

// Admin console: the logo opens the admin dashboard (Overview)
export default function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="workspace admin-workspace">
      <aside className="sidebar dark">
        <Logo to="/admin" label="Admin dashboard" />
        <p className="sidebar-label">ADMIN CONSOLE</p>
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
          Sign out
        </button>
      </aside>

      <div className="workspace-main">
        <header className="workspace-top">
          <span className="muted">Admin console</span>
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

        <nav className="workspace-tabs" aria-label="Admin sections">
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
