const isLocalhost = () => {
  const hostname = window.location.hostname;
  return (
    hostname === "localhost" ||
    hostname === "127.0.0.1" ||
    hostname === "[::1]"
  );
};

const registerValidSW = (swUrl) => {
  navigator.serviceWorker
    .register(swUrl)
    .then((registration) => {
      registration.onupdatefound = () => {
        const installing = registration.installing;
        if (!installing) {
          return;
        }
        installing.onstatechange = () => {
          if (installing.state === "installed" && navigator.serviceWorker.controller) {
            console.info("[PWA] New content available; refresh to update.");
          }
        };
      };
    })
    .catch((error) => {
      console.warn("[PWA] Service worker registration failed:", error);
    });
};

export function registerStoreServiceWorker() {
  if (!("serviceWorker" in navigator)) {
    return;
  }

  if (process.env.NODE_ENV !== "production") {
    if (isLocalhost()) {
      console.info(
        "[PWA] Service worker runs in production builds. Use `npm run build:store` and serve build-store for PWA testing."
      );
    }
    return;
  }

  const publicUrl = process.env.PUBLIC_URL || "";
  const swUrl = `${publicUrl}/service-worker.js`;

  if (isLocalhost()) {
    registerValidSW(swUrl);
    return;
  }

  const isSecure =
    window.location.protocol === "https:" ||
    window.location.hostname === "localhost" ||
    window.location.hostname === "127.0.0.1";

  if (!isSecure) {
    console.warn(
      "[PWA] Service workers require HTTPS or localhost. LAN HTTP (e.g. 192.168.x.x) will not register — use a tunnel or deploy."
    );
    return;
  }

  window.addEventListener("load", () => {
    registerValidSW(swUrl);
  });
}

export function unregisterStoreServiceWorker() {
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.ready
      .then((registration) => registration.unregister())
      .catch(() => {});
  }
}
