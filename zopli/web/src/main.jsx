import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./styles/index.css";
import "./styles/unslop.css";
import App from "./App.jsx";
import { inject } from "@vercel/analytics";
import { captureAttribution } from "./lib/attribution";

// Vercel Web Analytics: cookieless page views. Turn it on in the Vercel
// project (Analytics tab); until then the script is a no-op.
inject({ mode: import.meta.env.DEV ? "development" : "production" });
captureAttribution();

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch(() => {
      // Service worker optional in non-HTTPS local preview frames
    });
  });
}

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App />
  </StrictMode>
);
