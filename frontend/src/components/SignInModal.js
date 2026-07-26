import { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { FcGoogle } from "react-icons/fc";
import {
  IoCloseOutline,
  IoLockClosedOutline,
  IoMailOutline,
  IoPersonOutline,
} from "react-icons/io5";
import useAuth from "../hooks/useAuth";
import { resendVerificationEmail } from "../api/productsService";
import { getStoreRedirectByRole } from "../utils/authRedirect";
import { lockBodyScroll, unlockBodyScroll } from "../utils/bodyScrollLock";
import { getBackendAssetBaseUrl } from "../utils/assetUrls";

function SignInModal({ isOpen, onClose }) {
  const navigate = useNavigate();
  const { signInWithEmail, registerWithEmail } = useAuth();

  const [mode, setMode] = useState("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [needsVerification, setNeedsVerification] = useState(false);
  const [isResendingVerification, setIsResendingVerification] = useState(false);

  const handleGoogleSignIn = () => {
    window.location.href = `${getBackendAssetBaseUrl()}/api/auth/google`;
  };

  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }

    lockBodyScroll();

    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        onClose?.();
      }
    };

    window.addEventListener("keydown", onKeyDown);

    return () => {
      unlockBodyScroll();
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    setMode("signin");
    setEmail("");
    setPassword("");
    setName("");
    setError("");
    setSuccessMessage("");
    setNeedsVerification(false);
    setIsResendingVerification(false);
  }, [isOpen]);

  if (!isOpen) {
    return null;
  }

  const handleSignIn = async (event) => {
    event.preventDefault();
    setError("");
    setSuccessMessage("");
    setNeedsVerification(false);
    setIsLoading(true);

    try {
      const user = await signInWithEmail({ email, password });
      onClose?.();
      navigate(getStoreRedirectByRole(user?.role));
    } catch (authError) {
      setError(authError instanceof Error ? authError.message : "Invalid email or password.");
      setNeedsVerification(Boolean(authError?.requiresEmailVerification));
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegister = async (event) => {
    event.preventDefault();
    setError("");
    setSuccessMessage("");
    setIsLoading(true);

    try {
      const response = await registerWithEmail({ name, email, password });
      setMode("signin");
      setPassword("");
      setName("");
      setSuccessMessage(
        response?.message || `We sent a verification link to ${email}. Please verify your email before signing in.`
      );
    } catch (regError) {
      setError(regError instanceof Error ? regError.message : "Registration failed.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendVerification = async () => {
    if (!email) {
      setError("Enter your email first so we know where to send the verification link.");
      return;
    }

    setIsResendingVerification(true);
    setError("");

    try {
      const response = await resendVerificationEmail(email);
      setSuccessMessage(response?.message || "Verification email sent. Please check your inbox.");
    } catch (requestError) {
      setError(
        requestError?.response?.data?.error ||
          (requestError instanceof Error ? requestError.message : "Unable to resend verification email.")
      );
    } finally {
      setIsResendingVerification(false);
    }
  };

  return (
    <div
      className="auth-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose?.();
        }
      }}
    >
      <section className="auth-modal__panel">
        <button type="button" className="auth-modal__close" onClick={onClose} aria-label="Close sign in">
          <IoCloseOutline />
        </button>

        <img
          src="/images/cornerlace.jpg"
          alt=""
          aria-hidden="true"
          className="auth-modal__corner-lace"
        />

        <div className="auth-modal__content">
          <p className="auth-modal__eyebrow">Eve Account</p>
          <h2 id="auth-modal-title" className="auth-modal__title">
            {mode === "register" ? "Create Account" : "Sign In"}
          </h2>

          {error ? <p className="auth-modal__message auth-modal__message--error">{error}</p> : null}
          {successMessage ? (
            <p className="auth-modal__message auth-modal__message--success">{successMessage}</p>
          ) : null}

          {mode === "signin" ? (
            <form className="auth-modal__form" onSubmit={handleSignIn}>
              <label className="auth-modal__field">
                <IoMailOutline />
                <input
                  type="email"
                  placeholder="Email"
                  autoComplete="username"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                />
              </label>

              <label className="auth-modal__field">
                <IoLockClosedOutline />
                <input
                  type="password"
                  placeholder="Password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                />
              </label>

              <div className="auth-modal__actions">
                <button 
                  type="submit" 
                  className="auth-modal__button auth-modal__button--primary"
                  disabled={isLoading}
                >
                  {isLoading ? "Signing in..." : "Sign In"}
                </button>
                <button
                  type="button"
                  className="auth-modal__button auth-modal__button--secondary"
                  onClick={() => setMode("register")}
                >
                  Create Account
                </button>
              </div>
              
              <Link 
                to="/forgot-password" 
                className="auth-modal__link"
                onClick={onClose}
              >
                Forgot your password?
              </Link>

              {needsVerification ? (
                <button
                  type="button"
                  className="auth-modal__button auth-modal__button--secondary"
                  onClick={handleResendVerification}
                  disabled={isResendingVerification}
                >
                  {isResendingVerification ? "Sending verification..." : "Resend verification email"}
                </button>
              ) : null}

              <div className="auth-modal__divider">
                <span>or continue with</span>
              </div>

              <div className="auth-modal__socials">
                <button
                  type="button"
                  className="auth-modal__social auth-modal__social--google"
                  onClick={handleGoogleSignIn}
                >
                  <FcGoogle />
                  <span>Google</span>
                </button>
              </div>
            </form>
          ) : (
            <form className="auth-modal__form" onSubmit={handleRegister}>
              <label className="auth-modal__field">
                <IoPersonOutline />
                <input
                  type="text"
                  placeholder="Full Name"
                  autoComplete="name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  required
                />
              </label>

              <label className="auth-modal__field">
                <IoMailOutline />
                <input
                  type="email"
                  placeholder="Email"
                  autoComplete="username"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                />
              </label>

              <label className="auth-modal__field">
                <IoLockClosedOutline />
                <input
                  type="password"
                  placeholder="Password"
                  autoComplete="new-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                  minLength={8}
                />
              </label>

              <div className="auth-modal__actions">
                <button 
                  type="submit" 
                  className="auth-modal__button auth-modal__button--primary"
                  disabled={isLoading}
                >
                  {isLoading ? "Creating account..." : "Create Account"}
                </button>
                <button
                  type="button"
                  className="auth-modal__button auth-modal__button--secondary"
                  onClick={() => setMode("signin")}
                >
                  Back to Sign In
                </button>
              </div>

              <div className="auth-modal__divider">
                <span>or continue with</span>
              </div>

              <div className="auth-modal__socials">
                <button
                  type="button"
                  className="auth-modal__social auth-modal__social--google"
                  onClick={handleGoogleSignIn}
                >
                  <FcGoogle />
                  <span>Google</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </section>
    </div>
  );
}

export default SignInModal;
