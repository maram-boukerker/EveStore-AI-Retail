import { useEffect, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { FiHeart } from "react-icons/fi";
import { HiOutlineShoppingBag } from "react-icons/hi2";
import { IoCloseOutline, IoMenuOutline, IoNotificationsOutline } from "react-icons/io5";
import useCart from "../hooks/useCart";
import useAuth from "../hooks/useAuth";
import useNotifications from "../hooks/useNotifications";
import NotificationsBell from "./admin/NotificationsBell";
import { lockBodyScroll, unlockBodyScroll } from "../utils/bodyScrollLock";

function Navbar({ onOpenSignIn }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { totalItems } = useCart();
  const { currentUser } = useAuth();
  const isHome = location.pathname === "/";
  const [isHomeScrolled, setIsHomeScrolled] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  const {
    notifications,
    unreadCount,
    markAsRead,
    markAllAsRead,
  } = useNotifications(!!currentUser);

  useEffect(() => {
    if (!isHome) {
      setIsHomeScrolled(false);
      return undefined;
    }

    const onScroll = () => {
      setIsHomeScrolled(window.scrollY > 40);
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [isHome]);

  useEffect(() => {
    setIsMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setIsMenuOpen(false);
      }
    };

    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, []);

  useEffect(() => {
    if (typeof document === "undefined") {
      return undefined;
    }

    const mq = window.matchMedia("(max-width: 1024px)");
    let wasLocked = false;

    const syncBodyScrollLock = () => {
      const shouldLock = isMenuOpen && mq.matches;
      document.body.classList.toggle("is-mobile-menu-open", shouldLock);
      if (shouldLock && !wasLocked) {
        lockBodyScroll();
        wasLocked = true;
      } else if (!shouldLock && wasLocked) {
        unlockBodyScroll();
        wasLocked = false;
      }
    };

    syncBodyScrollLock();
    if (typeof mq.addEventListener === "function") {
      mq.addEventListener("change", syncBodyScrollLock);
    } else if (typeof mq.addListener === "function") {
      mq.addListener(syncBodyScrollLock);
    }

    return () => {
      if (typeof mq.removeEventListener === "function") {
        mq.removeEventListener("change", syncBodyScrollLock);
      } else if (typeof mq.removeListener === "function") {
        mq.removeListener(syncBodyScrollLock);
      }
      document.body.classList.remove("is-mobile-menu-open");
      if (wasLocked) {
        unlockBodyScroll();
      }
    };
  }, [isMenuOpen]);

  const handleSignInClick = () => {
    if (currentUser) {
      navigate("/account");
      setIsMenuOpen(false);
      return;
    }
    setIsMenuOpen(false);
    onOpenSignIn?.();
  };

  return (
    <header
      className={`navbar ${isHome ? "navbar--home" : ""} ${
        isHome && isHomeScrolled ? "navbar--home-scrolled" : ""
      } ${isMenuOpen ? "navbar--menu-open" : ""}`.trim()}
    >
      <div className="navbar__tape">Free shipping in orders over 20000 DA</div>
      <div className="navbar__top">
        <div className="navbar__inner">
          <Link to="/" className="navbar__brand" onClick={() => setIsMenuOpen(false)}>
            <img src="/images/logo3-removebg-preview.png" alt="Eve logo" className="navbar__logo" />
          </Link>

          <button
            type="button"
            className="navbar__menu-toggle"
            aria-label={isMenuOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={isMenuOpen}
            onClick={() => setIsMenuOpen((previous) => !previous)}
          >
            {isMenuOpen ? <IoCloseOutline /> : <IoMenuOutline />}
          </button>

          <nav className="navbar__nav">
            <NavLink
              to="/shop"
              className={({ isActive }) =>
                `navbar__link ${isActive ? "navbar__link--active" : ""}`.trim()
              }
              onClick={() => setIsMenuOpen(false)}
            >
              SHOP
            </NavLink>
            <a
              href={isHome ? "#story" : "/#story"}
              className="navbar__link"
              onClick={() => setIsMenuOpen(false)}
            >
              ABOUT
            </a>
            <NavLink
              to="/contact"
              className={({ isActive }) =>
                `navbar__link ${isActive ? "navbar__link--active" : ""}`.trim()
              }
              onClick={() => setIsMenuOpen(false)}
            >
              CONTACT
            </NavLink>
            <NavLink
              to="/dressing-room"
              className={({ isActive }) =>
                `navbar__link ${isActive ? "navbar__link--active" : ""}`.trim()
              }
              onClick={() => setIsMenuOpen(false)}
            >
              DRESSING ROOM
            </NavLink>
          </nav>

          <div className="navbar__actions">
            {currentUser ? (
              <>
                <NotificationsBell
                  notifications={notifications}
                  notificationsOpen={notificationsOpen}
                  unreadNotifications={unreadCount}
                  onToggle={() => setNotificationsOpen((prev) => !prev)}
                  onMarkAllAsRead={markAllAsRead}
                  onNotificationClick={async (notification) => {
                    if (!notification.read && notification.id) {
                      await markAsRead(notification.id);
                    }
                    setNotificationsOpen(false);
                    if (notification.href || notification.data?.href) {
                      navigate(notification.href || notification.data.href);
                    }
                  }}
                />
                <button
                  type="button"
                  className="navbar__avatar-button"
                  onClick={handleSignInClick}
                  aria-label="My account"
                >
                  <img
                    src={currentUser.avatar || "/images/user.jpg"}
                    alt={currentUser.name || "User profile"}
                    className="navbar__avatar-image"
                    onError={(event) => {
                      event.currentTarget.src = "/images/user.jpg";
                    }}
                  />
                </button>
              </>
            ) : (
              <button type="button" className="navbar__signin" onClick={handleSignInClick}>
                Sign In
              </button>
            )}
            <NavLink
              to="/wishlist"
              className={`navbar__wishlist ${isHome ? "navbar__wishlist--home" : ""}`}
              aria-label="Wishlist"
              onClick={() => setIsMenuOpen(false)}
            >
              <FiHeart />
            </NavLink>
            <NavLink
              to="/cart"
              className={`navbar__cart ${isHome ? "navbar__cart--home" : ""}`}
              aria-label={`Cart (${totalItems} item${totalItems === 1 ? "" : "s"})`}
              onClick={() => setIsMenuOpen(false)}
            >
              <HiOutlineShoppingBag />
              {isHome ? null : <span>{totalItems}</span>}
            </NavLink>
          </div>
        </div>

        <div className={`navbar__mobile-panel ${isMenuOpen ? "is-open" : ""}`.trim()}>
          <button
            type="button"
            className="navbar__mobile-backdrop"
            onClick={() => setIsMenuOpen(false)}
            aria-label="Close mobile menu"
          />
          <div className="navbar__mobile-surface">
            <button
              type="button"
              className="navbar__mobile-signin"
              onClick={handleSignInClick}
            >
              {currentUser ? (
                <>
                  <img
                    src={currentUser.avatar || "/images/user.jpg"}
                    alt={currentUser.name || "User profile"}
                    className="navbar__mobile-avatar"
                    onError={(event) => {
                      event.currentTarget.src = "/images/user.jpg";
                    }}
                  />
                  <span>My Account</span>
                </>
              ) : (
                <span>Sign In</span>
              )}
            </button>
            <nav className="navbar__mobile-nav">
              <NavLink
                to="/shop"
                className={({ isActive }) =>
                  `navbar__mobile-link ${isActive ? "is-active" : ""}`.trim()
                }
                onClick={() => setIsMenuOpen(false)}
              >
                SHOP
              </NavLink>
              <a
                href={isHome ? "#story" : "/#story"}
                className="navbar__mobile-link"
                onClick={() => setIsMenuOpen(false)}
              >
                ABOUT
              </a>
              <NavLink
                to="/contact"
                className={({ isActive }) =>
                  `navbar__mobile-link ${isActive ? "is-active" : ""}`.trim()
                }
                onClick={() => setIsMenuOpen(false)}
              >
                CONTACT
              </NavLink>
              <NavLink
                to="/dressing-room"
                className={({ isActive }) =>
                  `navbar__mobile-link ${isActive ? "is-active" : ""}`.trim()
                }
                onClick={() => setIsMenuOpen(false)}
              >
                DRESSING ROOM
              </NavLink>
            </nav>

            <div className="navbar__mobile-actions">
              <NavLink
                to="/wishlist"
                className="navbar__mobile-action"
                onClick={() => setIsMenuOpen(false)}
              >
                <FiHeart />
                <span>Wishlist</span>
              </NavLink>
              <NavLink
                to="/cart"
                className="navbar__mobile-action"
                aria-label={`Cart (${totalItems} item${totalItems === 1 ? "" : "s"})`}
                onClick={() => setIsMenuOpen(false)}
              >
                <HiOutlineShoppingBag />
                <span>Cart</span>
                <strong>{totalItems}</strong>
              </NavLink>
            </div>
          </div>
        </div>
        <span className="sr-only" aria-live="polite" aria-atomic="true">
          Cart contains {totalItems} item{totalItems === 1 ? "" : "s"}.
        </span>
      </div>
    </header>
  );
}

export default Navbar;
