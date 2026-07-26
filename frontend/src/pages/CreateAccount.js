import { useState } from "react";
import { Link } from "react-router-dom";
import { FcGoogle } from "react-icons/fc";
import {
  IoCheckmarkCircleOutline,
  IoLockClosedOutline,
  IoMailOutline,
  IoPersonOutline,
} from "react-icons/io5";
import useAuth from "../hooks/useAuth";

function CreateAccount() {
  const { registerWithEmail } = useAuth();

  const handleGoogleSignIn = () => {
    window.location.href = "http://localhost:5000/api/auth/google";
  };

  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
  });
  const [status, setStatus] = useState({ type: "", text: "" });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleFieldChange = (key) => (event) => {
    setForm((previousForm) => ({
      ...previousForm,
      [key]: event.target.value,
    }));
  };

  const handleRegister = async (event) => {
    event.preventDefault();
    setStatus({ type: "", text: "" });
    setIsSubmitting(true);

    try {
      if (form.password !== form.confirmPassword) {
        throw new Error("Password confirmation does not match.");
      }

      if (form.password.length < 6) {
        throw new Error("Password must be at least 6 characters.");
      }

      const response = await registerWithEmail({
        firstName: form.firstName,
        lastName: form.lastName,
        email: form.email,
        phone: form.phone,
        password: form.password,
      });

      setStatus({
        type: "success",
        text:
          response?.message ||
          "Account created successfully. Please verify your email before signing in.",
      });
    } catch (error) {
      setStatus({
        type: "error",
        text: error instanceof Error ? error.message : "Unable to create account.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="auth-page page">
      <div className="auth-page__layout auth-page__layout--single">
        <article className="auth-page__panel">
          <p className="auth-page__eyebrow">Eve Account</p>
          <h1 className="auth-page__title">Create Account</h1>
          <p className="auth-page__lead">
            Register with email and password to access your profile, orders, and wishlist.
          </p>

          <form className="auth-page__form" onSubmit={handleRegister}>
            <div className="auth-page__row">
              <label className="auth-page__field">
                <span>First name</span>
                <div className="auth-page__input-wrap">
                  <IoPersonOutline />
                  <input
                    type="text"
                    value={form.firstName}
                    onChange={handleFieldChange("firstName")}
                    placeholder="First name"
                    autoComplete="given-name"
                    required
                  />
                </div>
              </label>

              <label className="auth-page__field">
                <span>Last name</span>
                <div className="auth-page__input-wrap">
                  <IoPersonOutline />
                  <input
                    type="text"
                    value={form.lastName}
                    onChange={handleFieldChange("lastName")}
                    placeholder="Last name"
                    autoComplete="family-name"
                    required
                  />
                </div>
              </label>
            </div>

            <label className="auth-page__field">
              <span>Email</span>
              <div className="auth-page__input-wrap">
                <IoMailOutline />
                <input
                  type="email"
                  value={form.email}
                  onChange={handleFieldChange("email")}
                  placeholder="your@email.com"
                  required
                />
              </div>
            </label>

            <label className="auth-page__field">
              <span>Phone</span>
              <div className="auth-page__input-wrap">
                <IoPersonOutline />
                <input
                  type="text"
                  value={form.phone}
                  onChange={handleFieldChange("phone")}
                  placeholder="+213 ..."
                  autoComplete="tel"
                />
              </div>
            </label>

            <div className="auth-page__row">
              <label className="auth-page__field">
                <span>Password</span>
                <div className="auth-page__input-wrap">
                  <IoLockClosedOutline />
                  <input
                    type="password"
                    value={form.password}
                    onChange={handleFieldChange("password")}
                    placeholder="At least 6 characters"
                    required
                  />
                </div>
              </label>

              <label className="auth-page__field">
                <span>Confirm password</span>
                <div className="auth-page__input-wrap">
                  <IoLockClosedOutline />
                  <input
                    type="password"
                    value={form.confirmPassword}
                    onChange={handleFieldChange("confirmPassword")}
                    placeholder="Repeat password"
                    required
                  />
                </div>
              </label>
            </div>

            {status.text ? (
              <p className={`auth-page__message auth-page__message--${status.type}`}>{status.text}</p>
            ) : null}

            {status.type === "success" ? (
              <div className="auth-page__verify-box">
                <p className="auth-page__verify-title">
                  <IoCheckmarkCircleOutline />
                  <span>Email verification required</span>
                </p>
                <p className="auth-page__verify-text">
                  We sent a verification link to <strong>{form.email}</strong>. Open that link, then sign in.
                </p>
              </div>
            ) : null}

            <button type="submit" className="auth-page__button auth-page__button--primary" disabled={isSubmitting}>
              {isSubmitting ? "Creating..." : "Create Account"}
            </button>
          </form>

          <div className="auth-page__socials">
            <button
              type="button"
              className="auth-page__social auth-page__social--google"
              onClick={handleGoogleSignIn}
            >
              <FcGoogle />
              <span>Continue with Google</span>
            </button>
          </div>

          <p className="auth-page__hint">
            Already registered? Use the Sign In button in the navigation bar.
          </p>
          <Link to="/shop" className="auth-page__inline-link">
            Continue shopping
          </Link>
        </article>
      </div>
    </section>
  );
}

export default CreateAccount;
