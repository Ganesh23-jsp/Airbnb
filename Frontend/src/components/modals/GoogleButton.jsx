import { useEffect, useRef } from "react";
import { GOOGLE_CLIENT_ID } from "../../config.js";

let scriptPromise = null;

const loadGoogleScript = () => {
  if (!scriptPromise) {
    scriptPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://accounts.google.com/gsi/client";
      script.async = true;
      script.onload = resolve;
      script.onerror = reject;
      document.head.appendChild(script);
    });
  }

  return scriptPromise;
};

// "Continue with Google". Hidden when VITE_GOOGLE_CLIENT_ID is not set.
export default function GoogleButton({ onCredential }) {
  const holder = useRef(null);
  const callback = useRef(onCredential);

  useEffect(() => {
    callback.current = onCredential;
  }, [onCredential]);

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) return undefined;

    let cancelled = false;

    loadGoogleScript()
      .then(() => {
        if (cancelled || !window.google?.accounts?.id || !holder.current) return;

        window.google.accounts.id.initialize({
          client_id: GOOGLE_CLIENT_ID,
          callback: (response) => callback.current(response.credential)
        });

        window.google.accounts.id.renderButton(holder.current, {
          theme: "outline",
          size: "large",
          text: "continue_with",
          width: 320
        });
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, []);

  if (!GOOGLE_CLIENT_ID) return null;

  return (
    <>
      <div className="or-divider">
        <span>or</span>
      </div>
      <div className="google-button" ref={holder} />
    </>
  );
}
