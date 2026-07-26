import { useCallback, useEffect, useMemo, useState } from "react";
import { useLocation } from "react-router-dom";

const DISMISS_KEY = "eve_pwa_install_dismissed";
const DISMISS_MS = 7 * 24 * 60 * 60 * 1000;

const isIosSafari = () => {
  if (typeof navigator === "undefined") {
    return false;
  }
  const ua = navigator.userAgent || "";
  const isIos = /iphone|ipad|ipod/i.test(ua);
  const isStandalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    window.navigator.standalone === true;
  return isIos && !isStandalone;
};

const isStandaloneDisplay = () =>
  typeof window !== "undefined" &&
  (window.matchMedia("(display-mode: standalone)").matches ||
    window.navigator.standalone === true);

const isDismissedRecently = () => {
  try {
    const raw = localStorage.getItem(DISMISS_KEY);
    if (!raw) {
      return false;
    }
    const ts = Number(raw);
    if (!Number.isFinite(ts)) {
      return false;
    }
    return Date.now() - ts < DISMISS_MS;
  } catch {
    return false;
  }
};

const isBlockedRoute = (pathname) =>
  ["/checkout", "/order-confirmation", "/oauth/callback", "/verify-email", "/reset-password"].some(
    (prefix) => pathname.startsWith(prefix)
  );

function PwaInstallPrompt() {
  const location = useLocation();
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [visible, setVisible] = useState(false);
  const [showIosHint, setShowIosHint] = useState(false);

  const canShow = useMemo(() => {
    if (isStandaloneDisplay()) {
      return false;
    }
    if (isDismissedRecently()) {
      return false;
    }
    if (isBlockedRoute(location.pathname)) {
      return false;
    }
    return true;
  }, [location.pathname]);

  useEffect(() => {
    if (!canShow) {
      setVisible(false);
      return undefined;
    }

    const handleBeforeInstall = (event) => {
      event.preventDefault();
      setDeferredPrompt(event);
      setShowIosHint(false);
      setVisible(true);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);

    if (isIosSafari()) {
      setShowIosHint(true);
      setVisible(true);
    }

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
    };
  }, [canShow]);

  const dismiss = useCallback(() => {
    try {
      localStorage.setItem(DISMISS_KEY, String(Date.now()));
    } catch {
      /* ignore */
    }
    setVisible(false);
    setDeferredPrompt(null);
  }, []);

  const handleInstall = useCallback(async () => {
    if (!deferredPrompt) {
      return;
    }
    deferredPrompt.prompt();
    try {
      await deferredPrompt.userChoice;
    } catch {
      /* ignore */
    }
    setDeferredPrompt(null);
    setVisible(false);
  }, [deferredPrompt]);

  if (!visible) {
    return null;
  }

  return (
    <aside className="pwa-install" role="dialog" aria-label="Install EveStore app">
      <div className="pwa-install__inner">
        <p className="pwa-install__title">Install EveStore</p>
        {showIosHint && !deferredPrompt ? (
          <p className="pwa-install__text">
            To install: tap <strong>Share</strong> → <strong>Add to Home Screen</strong>.
          </p>
        ) : (
          <p className="pwa-install__text">Add EveStore to your home screen for a faster app-like experience.</p>
        )}
        <div className="pwa-install__actions">
          {deferredPrompt ? (
            <button type="button" className="pwa-install__btn pwa-install__btn--primary" onClick={handleInstall}>
              Install
            </button>
          ) : null}
          <button type="button" className="pwa-install__btn pwa-install__btn--ghost" onClick={dismiss}>
            Not now
          </button>
        </div>
      </div>
    </aside>
  );
}

export default PwaInstallPrompt;
