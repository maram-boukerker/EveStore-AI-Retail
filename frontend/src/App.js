import { useCallback, useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import SignInModal from "./components/SignInModal";
import useAuth from "./hooks/useAuth";
import OpsRouter from "./routes/OpsRouter";
import StoreRouter from "./routes/StoreRouter";
import { isInternalRole } from "./utils/authRedirect";

function App({ forcedBoundary = null }) {
  const location = useLocation();
  const { currentUser } = useAuth();
  const [isSignInOpen, setIsSignInOpen] = useState(false);
  const isOpsPath = ["/admin", "/catalogue", "/finance", "/marketing", "/delivery"].some((prefix) =>
    location.pathname.startsWith(prefix)
  );
  const shouldRenderOpsRouter =
    forcedBoundary === "ops"
      ? true
      : forcedBoundary === "store"
        ? false
        : isInternalRole(currentUser?.role) || isOpsPath;

  const openSignInModal = useCallback(() => setIsSignInOpen(true), []);
  const closeSignInModal = useCallback(() => setIsSignInOpen(false), []);

  useEffect(() => {
    const handleOpenSignIn = () => {
      setIsSignInOpen(true);
    };

    window.addEventListener("eve:open-signin", handleOpenSignIn);
    return () => window.removeEventListener("eve:open-signin", handleOpenSignIn);
  }, []);

  useEffect(() => {
    const selector = [
      "main section",
      "main .page",
      "main .shop__filters",
      "main .shop__grid > *",
      "main .product-page__layout",
      "main .product-page__reviews",
      "main .contact__shell",
      "main .auth-page__panel",
      "main .account-page__card",
      "main .cart-page__item",
      "footer .footer__inner",
      "footer .footer__bottom",
    ].join(", ");

    const revealed = new WeakSet();
    const revealTarget = (target) => {
      if (revealed.has(target)) {
        return;
      }

      target.classList.add("is-revealed");
      revealed.add(target);
    };

    const targets = Array.from(document.querySelectorAll(selector));
    targets.forEach((target, index) => {
      if (!target.dataset.revealRegistered) {
        target.dataset.revealRegistered = "1";
        target.classList.add("reveal-on-scroll");
        target.classList.remove("is-revealed");
      }

      if (!target.dataset.revealDelay) {
        target.dataset.revealDelay = "1";
        target.style.setProperty("--reveal-delay", `${Math.min(index * 70, 480)}ms`);
      }
    });

    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReducedMotion) {
      targets.forEach((target) => revealTarget(target));
      return undefined;
    }

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting && entry.intersectionRatio <= 0) {
            return;
          }

          const target = entry.target;
          revealTarget(target);
          io.unobserve(target);
        });
      },
      {
        threshold: 0.08,
        rootMargin: "0px 0px -12% 0px",
      }
    );

    targets.forEach((target) => {
      if (!revealed.has(target)) {
        io.observe(target);
      }
    });

    let rafId = null;
    const mutationObserver = new MutationObserver(() => {
      if (rafId) {
        return;
      }

      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        const dynamicTargets = Array.from(document.querySelectorAll(selector));
        dynamicTargets.forEach((target, index) => {
          if (!target.dataset.revealRegistered) {
            target.dataset.revealRegistered = "1";
            target.classList.add("reveal-on-scroll");
            target.classList.remove("is-revealed");
          }

          if (!target.dataset.revealDelay) {
            target.dataset.revealDelay = "1";
            target.style.setProperty("--reveal-delay", `${Math.min(index * 70, 480)}ms`);
          }

          if (!revealed.has(target)) {
            io.observe(target);
          }
        });
      });
    });

    const observationRoot = document.querySelector(".app-main") || document.body;
    mutationObserver.observe(observationRoot, { childList: true, subtree: true });

    return () => {
      io.disconnect();
      mutationObserver.disconnect();
      if (rafId) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [location.pathname]);

  return (
    <>
      {shouldRenderOpsRouter ? <OpsRouter /> : <StoreRouter onOpenSignIn={openSignInModal} />}
      {forcedBoundary !== "ops" ? <SignInModal isOpen={isSignInOpen} onClose={closeSignInModal} /> : null}
    </>
  );
}

export default App;
