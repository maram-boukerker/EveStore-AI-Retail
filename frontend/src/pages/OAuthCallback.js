import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import useAuth from "../hooks/useAuth";
import { getStoreRedirectByRole } from "../utils/authRedirect";

function OAuthCallback({ resolveRedirect = getStoreRedirectByRole }) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { completeOAuthSignIn } = useAuth();
  const [status, setStatus] = useState("loading");
  const [message, setMessage] = useState("Completing Google sign-in...");

  const accessToken = useMemo(() => searchParams.get("accessToken"), [searchParams]);
  const refreshToken = useMemo(() => searchParams.get("refreshToken"), [searchParams]);
  const error = useMemo(() => searchParams.get("error"), [searchParams]);

  useEffect(() => {
    const finalize = async () => {
      if (error) {
        setStatus("error");
        setMessage(error);
        return;
      }

      if (!accessToken || !refreshToken) {
        setStatus("error");
        setMessage("Google sign-in did not return a valid session.");
        return;
      }

      try {
        const user = await completeOAuthSignIn({ accessToken, refreshToken });
        setStatus("success");
        setMessage("Google sign-in complete. Redirecting...");
        navigate(resolveRedirect(user.role), { replace: true });
      } catch (oauthError) {
        setStatus("error");
        setMessage(
          oauthError instanceof Error
            ? oauthError.message
            : "Unable to complete Google sign-in."
        );
      }
    };

    finalize();
  }, [accessToken, completeOAuthSignIn, error, navigate, refreshToken, resolveRedirect]);

  return (
    <section className="auth-page page">
      <div className="auth-page__layout auth-page__layout--single">
        <article className="auth-page__panel">
          <p className="auth-page__eyebrow">Eve Account</p>
          <h1 className="auth-page__title">Google Sign-In</h1>
          <p className="auth-page__lead">{message}</p>
          <p
            className={`auth-page__message ${
              status === "error" ? "auth-page__message--error" : "auth-page__message--success"
            }`}
          >
            {status === "loading" ? "Please wait a moment." : message}
          </p>
        </article>
      </div>
    </section>
  );
}

export default OAuthCallback;
