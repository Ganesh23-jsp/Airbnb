import { useUi } from "../../lib/ui.jsx";
import LoginModal from "./LoginModal.jsx";
import SignupModal from "./SignupModal.jsx";
import AccountMenuModal from "./AccountMenuModal.jsx";
import { DatesModal, GuestsModal, ShareModal, WhereModal } from "./SearchModals.jsx";

// Shows whichever popup is currently open
export default function ModalHost() {
  const { modal } = useUi();

  if (!modal) return null;

  const props = modal.props || {};

  switch (modal.name) {
    case "login":
      return <LoginModal {...props} />;
    case "signup":
      return <SignupModal {...props} />;
    case "menu":
      return <AccountMenuModal />;
    case "where":
      return <WhereModal />;
    case "dates":
      return <DatesModal {...props} />;
    case "guests":
      return <GuestsModal {...props} />;
    case "share":
      return <ShareModal {...props} />;
    default:
      return null;
  }
}
