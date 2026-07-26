import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FcGoogle } from "react-icons/fc";
import { IoLockClosedOutline, IoMailOutline } from "react-icons/io5";
import useAuth from "../hooks/useAuth";
import {
  getOpsRedirectByRole,
  isInternalRole,
} from "../utils/authRedirect";

function OpsSignIn() {
  const navigate = useNavigate();
  const { currentUser, signInWithEmail } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const nextPath = useMemo(() => getOpsRedirectByRole(currentUser?.role), [currentUser?.role]);

  useEffect(() => {
    if (isInternalRole(currentUser?.role)) {
      navigate(nextPath, { replace: true });
    }
  }, [currentUser?.role, navigate, nextPath]);

  const handleGoogleSignIn = () => {
    window.location.href = "http://localhost:5000/api/auth/google";
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setIsLoading(true);

    try {
      const user = await signInWithEmail({ email, password });
      if (!isInternalRole(user?.role)) {
        setError("This account is not allowed to access Eve Ops.");
        return;
      }
      navigate(getOpsRedirectByRole(user.role), { replace: true });
    } catch (authError) {
      setError(authError instanceof Error ? authError.message : "Sign-in failed.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <section className="auth-page page">
      <div className="auth-page__layout auth-page__layout--single">
        <article className="auth-page__panel">
          <p className="auth-page__eyebrow">Eve Ops</p>
          <h1 className="auth-page__title">Manager Sign-In</h1>
          <p className="auth-page__lead">Sign in with your internal role account to access dashboards.</p>

          {error ? <p className="auth-page__message auth-page__message--error">{error}</p> : null}

          <form className="auth-modal__form" onSubmit={handleSubmit}>
            <label className="auth-modal__field">
              <IoMailOutline />
              <input
                type="email"
                placeholder="Work email"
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
              <button type="submit" className="auth-modal__button auth-modal__button--primary" disabled={isLoading}>
                {isLoading ? "Signing in..." : "Sign In"}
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
        </article>
      </div>
    </section>
  );
}

export default OpsSignIn;
