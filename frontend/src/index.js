import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import StoreEntryApp from "./entries/StoreEntryApp";
import OpsEntryApp from "./entries/OpsEntryApp";
import { CartProvider } from "./context/CartContext";
import { AuthProvider } from "./context/AuthContext";
import { FeatureFlagsProvider } from "./context/FeatureFlagsContext";
import "./index.css";
import { registerStoreServiceWorker } from "./serviceWorkerRegistration";

const entryMode = String(process.env.REACT_APP_ENTRY || "store").trim().toLowerCase();
const isStoreEntry = entryMode !== "ops";
const EntryComponent = isStoreEntry ? StoreEntryApp : OpsEntryApp;

if (isStoreEntry) {
  registerStoreServiceWorker();
}

const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(
  <React.StrictMode>
    <BrowserRouter>
      <FeatureFlagsProvider>
        <AuthProvider>
          <CartProvider>
            <EntryComponent />
          </CartProvider>
        </AuthProvider>
      </FeatureFlagsProvider>
    </BrowserRouter>
  </React.StrictMode>
);
