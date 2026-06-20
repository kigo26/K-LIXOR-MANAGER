import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { processOfflineQueue } from "./lib/syncQueue";

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("/sw.js")
      .then((registration) => {
        console.log("SW registered: ", registration);
      })
      .catch((registrationError) => {
        console.log("SW registration failed: ", registrationError);
      });
  });

  navigator.serviceWorker.addEventListener("message", async (event) => {
    if (event.data && event.data.type === "EXECUTE_SYNC") {
      await processOfflineQueue();
    }
  });
}

window.addEventListener("online", () => {
  processOfflineQueue();
});

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
