import { useNavigate } from "react-router-dom";
import { useAuth } from "../../lib/auth.jsx";
import { useUi } from "../../lib/ui.jsx";
import Modal from "../Modal.jsx";
import {
  CalendarIcon,
  ChevronRightIcon,
  HomeIcon,
  LogOutIcon,
  PlusIcon,
  ShieldIcon,
  UserIcon
} from "../Icons.jsx";

function MenuItem({ icon, children, onClick, highlight = false }) {
  return (
    <button type="button" className={`menu-item${highlight ? " is-highlight" : ""}`} onClick={onClick}>
      <span className="menu-icon">{icon}</span>
      <span>{children}</span>
      <ChevronRightIcon size={16} />
    </button>
  );
}

export default function AccountMenuModal() {
  const { user, logout } = useAuth();
  const { openModal, closeModal } = useUi();
  const navigate = useNavigate();

  const go = (path) => () => {
    closeModal();
    navigate(path);
  };

  const handleLogout = () => {
    logout();
    closeModal();
    navigate("/");
  };

  if (!user) {
    return (
      <Modal eyebrow="Guest menu" title="Your account" onClose={closeModal}>
        <div className="menu-list">
          <MenuItem icon={<UserIcon size={18} />} onClick={() => openModal("login")}>
            Log in
          </MenuItem>
          <MenuItem icon={<PlusIcon size={18} />} onClick={() => openModal("signup")}>
            Sign up
          </MenuItem>
          <MenuItem icon={<HomeIcon size={18} />} onClick={go("/become-a-host")} highlight>
            Become a host
          </MenuItem>
        </div>
      </Modal>
    );
  }

  return (
    <Modal eyebrow={`Signed in · ${user.role}`} title="Your account" onClose={closeModal}>
      <div className="menu-list">
        {user.role !== "admin" && (
          <>
            <MenuItem icon={<CalendarIcon size={18} />} onClick={go("/trips")}>
              My bookings
            </MenuItem>
            <MenuItem icon={<UserIcon size={18} />} onClick={go("/profile")}>
              My profile
            </MenuItem>
          </>
        )}
        {user.role === "guest" && (
          <MenuItem icon={<HomeIcon size={18} />} onClick={go("/become-a-host")}>
            Become a host
          </MenuItem>
        )}
        {user.role === "host" && (
          <MenuItem icon={<HomeIcon size={18} />} onClick={go("/host")}>
            Switch to hosting
          </MenuItem>
        )}
        {user.role === "admin" && (
          <MenuItem icon={<ShieldIcon size={18} />} onClick={go("/admin")}>
            Admin console
          </MenuItem>
        )}
        <MenuItem icon={<LogOutIcon size={18} />} onClick={handleLogout}>
          Log out
        </MenuItem>
      </div>
    </Modal>
  );
}
