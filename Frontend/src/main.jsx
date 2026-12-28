import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { AuthProvider } from "./lib/auth.jsx";
import { SearchProvider } from "./lib/search.jsx";
import { UiProvider } from "./lib/ui.jsx";
import App from "./App.jsx";
import "./styles/base.css";
import "./styles/site.css";
import "./styles/workspace.css";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <SearchProvider>
          <UiProvider>
            <App />
          </UiProvider>
        </SearchProvider>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>
);
