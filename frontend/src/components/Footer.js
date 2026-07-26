import { useState } from "react";
import { Link } from "react-router-dom";
import { FiFacebook, FiInstagram } from "react-icons/fi";
import { FaTiktok } from "react-icons/fa6";
import { IoCheckmarkCircle } from "react-icons/io5";
import LaceStrip from "./LaceStrip";
import { subscribeEmail } from "../api/productsService";

function Footer() {
  const [email, setEmail] = useState("");
  const [subscribing, setSubscribing] = useState(false);
  const [subscribed, setSubscribed] = useState(false);
  const [error, setError] = useState("");

  const handleSubscribe = async (e) => {
    e.preventDefault();
    if (!email || !email.includes("@")) {
      setError("Please enter a valid email");
      return;
    }
    setSubscribing(true);
    setError("");
    try {
      await subscribeEmail(email.toLowerCase());
      setSubscribed(true);
      setEmail("");
    } catch (err) {
      setError(err.response?.data?.error || "Failed to subscribe");
    } finally {
      setSubscribing(false);
    }
  };

  return (
    <footer className="footer">
      <LaceStrip className="footer__lace" />
      <div className="footer__inner">
        <div className="footer__brand">
          <h3 className="footer__logo">Eve</h3>
          <p className="footer__tagline">Elevate her</p>
        </div>

        <div className="footer__col">
          <h4 className="footer__heading">Shop</h4>
          <Link to="/shop" className="footer__link">
            Spring Collection
          </Link>
          <Link to="/shop" className="footer__link">
            Valentine Collection
          </Link>
          <Link to="/shop" className="footer__link">
            Eid Collection
          </Link>
          <Link to="/shop" className="footer__link">
            Corporate Girl Collection
          </Link>
          <Link to="/shop" className="footer__link">
            Soiree Collection
          </Link>
        </div>

        <div className="footer__col">
          <h4 className="footer__heading">Customer Care</h4>
          <Link to="/contact" className="footer__link">
            Contact Us
          </Link>
          <span className="footer__link footer__link--muted">Shipping And Return (coming soon)</span>
          <span className="footer__link footer__link--muted">Size Guide (coming soon)</span>
          <span className="footer__link footer__link--muted">FAQ (coming soon)</span>
        </div>

        <div className="footer__col">
          <h4 className="footer__heading">Connect</h4>
          <div className="footer__social" aria-label="Social channels coming soon">
            <span aria-hidden="true">
              <FiInstagram />
            </span>
            <span aria-hidden="true">
              <FiFacebook />
            </span>
            <span aria-hidden="true">
              <FaTiktok />
            </span>
          </div>
          {subscribed ? (
            <div className="footer__success">
              <IoCheckmarkCircle />
              <span>Thanks for subscribing!</span>
            </div>
          ) : (
            <form onSubmit={handleSubscribe}>
              <label htmlFor="newsletter-email" className="footer__link footer__label">
                Subscribe To Our Newsletter
              </label>
              <div className="footer__subscribe">
                <input
                  id="newsletter-email"
                  type="email"
                  className="footer__input"
                  placeholder="Your email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={subscribing}
                />
                <button 
                  type="submit" 
                  className="footer__btn"
                  disabled={subscribing}
                >
                  {subscribing ? "..." : "Join"}
                </button>
              </div>
              {error && <p className="footer__error">{error}</p>}
            </form>
          )}
        </div>
      </div>

      <div className="footer__bottom">
        <p className="footer__copyright">© 2026 Eve. All rights reserved.</p>
      </div>
    </footer>
  );
}

export default Footer;
