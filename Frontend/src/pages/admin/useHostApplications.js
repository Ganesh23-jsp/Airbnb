import { useEffect, useState } from "react";
import { api } from "../../api.js";

// Pending host applications (the one user list the backend offers admins)
export default function useHostApplications() {
  const [state, setState] = useState({ applications: [], loading: true, error: "" });
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let ignore = false;

    api("/api/admin/host-applications")
      .then((data) => {
        if (!ignore) setState({ applications: data.applications, loading: false, error: "" });
      })
      .catch((error) => {
        if (!ignore) setState({ applications: [], loading: false, error: error.message });
      });

    return () => {
      ignore = true;
    };
  }, [version]);

  return { ...state, reload: () => setVersion((n) => n + 1) };
}
