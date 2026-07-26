import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { IoArrowBack } from "react-icons/io5";
import { requestPasswordReset } from "../api/productsService";

function ForgotPassword() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      await requestPasswordReset(email);
      setSent(true);
    } catch (err) {
      setError(err.response?.data?.error || "Failed to send reset email");
    } finally {
      setLoading(false);
    }
  };

  const handleBackToSignIn = () => {
    navigate("/");
    window.dispatchEvent(new CustomEvent("eve:open-signin"));
  };

  if (sent) {
    return (
      <div className="page page--centered">
        <div style={{ 
          maxWidth: "400px", 
          textAlign: "center",
          padding: "40px",
          background: "#fff",
          borderRadius: "12px",
          boxShadow: "0 4px 20px rgba(0,0,0,0.1)"
        }}>
          <h1 style={{ marginBottom: "16px" }}>Check Your Email</h1>
          <p style={{ color: "#666", marginBottom: "24px" }}>
            We've sent password reset instructions to <strong>{email}</strong>
          </p>
          <button type="button" className="admin-btn" onClick={handleBackToSignIn}>
            Back to Sign In
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="page page--centered">
      <div style={{ 
        maxWidth: "400px", 
        width: "100%",
        padding: "40px",
        background: "#fff",
        borderRadius: "12px",
        boxShadow: "0 4px 20px rgba(0,0,0,0.1)"
      }}>
        <button type="button" onClick={handleBackToSignIn} style={{ 
          display: "inline-flex", 
          alignItems: "center", 
          gap: "8px",
          color: "#666",
          marginBottom: "24px",
          textDecoration: "none",
          background: "transparent",
          border: "none",
          padding: 0,
          cursor: "pointer"
        }}>
          <IoArrowBack /> Back to Sign In
        </button>

        <h1 style={{ marginBottom: "8px" }}>Forgot Password</h1>
        <p style={{ color: "#666", marginBottom: "24px" }}>
          Enter your email address and we'll send you instructions to reset your password.
        </p>

        {error && (
          <div style={{ 
            padding: "12px", 
            background: "#fef2f2", 
            color: "#dc2626",
            borderRadius: "8px",
            marginBottom: "16px"
          }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: "20px" }}>
            <label style={{ 
              display: "block", 
              marginBottom: "8px", 
              fontWeight: "500" 
            }}>
              Email Address
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="your@email.com"
              required
              style={{
                width: "100%",
                padding: "12px 16px",
                border: "1px solid #ddd",
                borderRadius: "8px",
                fontSize: "16px"
              }}
            />
          </div>

          <button
            type="submit"
            className="admin-btn"
            disabled={loading}
            style={{ width: "100%" }}
          >
            {loading ? "Sending..." : "Send Reset Link"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default ForgotPassword;
