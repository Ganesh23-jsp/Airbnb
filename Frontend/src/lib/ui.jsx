import { createContext, useCallback, useContext, useMemo, useState } from "react";

const UiContext = createContext(null);

// Controls which popup (login, signup, account menu, search boxes...) is open
export function UiProvider({ children }) {
  const [modal, setModal] = useState(null);

  const openModal = useCallback((name, props = {}) => setModal({ name, props }), []);
  const closeModal = useCallback(() => setModal(null), []);

  const value = useMemo(() => ({ modal, openModal, closeModal }), [modal, openModal, closeModal]);

  return <UiContext.Provider value={value}>{children}</UiContext.Provider>;
}

export const useUi = () => useContext(UiContext);
