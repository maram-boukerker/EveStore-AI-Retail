import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { IoCheckmarkCircleOutline, IoMailOutline, IoRefreshOutline } from "react-icons/io5";
import { resendVerificationEmail, verifyEmail } from "../api/productsService";

function VerifyEmail() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");

  const [status, setStatus] = useState("loading");
  const [message, setMessage] = useState("Verifying your email...");
  const [email, setEmail] = useState("");
  const [isResending, setIsResending] = useState(false);
  const [resendMessage, setResendMessage] = useState("");

  useEffect(() => {
    const runVerification = async () => {
      if (!token) {
        setStatus("error");
        setMessage("This verification link is invalid or incomplete.");
        return;
      }

      try {
        const response = await verifyEmail(token);
        setStatus("success");
        setMessage(response?.message || "Email verified successfully. You can now sign in.");
      } catch (error) {
        setStatus("error");
        setMessage(error?.response?.data?.error || "This verification link is invalid or expired.");
      }
    };

    runVerification();
  }, [token]);

  const handleResend = async (event) => {
    event.preventDefault();
    setResendMessage("");
    setIsResending(true);

    try {
      const response = await resendVerificationEmail(email);
      setResendMessage(response?.message || "Verification email sent. Please check your inbox.");
    } catch (error) {
      setResendMessage(error?.response?.data?.error || "Unable to resend verification email.");
    } finally {
      setIsResending(false);
    }
  };

  return (
    <section className="auth-page page">
      <div className="auth-page__layout auth-page__layout--single">
        <article className="auth-page__panel">
          <p className="auth-page__eyebrow">Eve Account</p>
          <h1 className="auth-page__title">Verify Email</h1>
          <p className="auth-page__lead">{message}</p>

          {status === "loading" ? (
            <p className="auth-page__message">Checking your verification link...</p>
          ) : null}

          {status === "success" ? (
            <div className="auth-page__verify-box">
              <p className="auth-page__verify-title">
                <IoCheckmarkCircleOutline />
                <span>Email verified</span>
              </p>
              <p className="auth-page__verify-text">
                Your account is ready. Use the Sign In button in the navigation bar to continue.
              </p>
            </div>
          ) : null}

          {status === "error" ? (
            <form className="auth-page__form" onSubmit={handleResend}>
              <label className="auth-page__field">
                <span>Resend verification email</span>
                <div className="auth-page__input-wrap">
                  <IoMailOutline />
                  <input
                    type="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="your@email.com"
                    required
                  />
                </div>
              </label>

              {resendMessage ? (
                <p className="auth-page__message auth-page__message--success">{resendMessage}</p>
              ) : null}

              <button
                type="submit"
                className="auth-page__button auth-page__button--primary"
                disabled={isResending}
              >
                <IoRefreshOutline />
                <span>{isResending ? "Sending..." : "Resend verification email"}</span>
              </button>
            </form>
          ) : null}

          <Link to="/shop" className="auth-page__inline-link">
            Continue shopping
          </Link>
        </article>
      </div>
    </section>
  );
}

export default VerifyEmail;
