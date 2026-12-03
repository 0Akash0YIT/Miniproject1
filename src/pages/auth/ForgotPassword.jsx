import { useState } from "react";
import { Link } from "react-router-dom";

function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = (event) => {
    event.preventDefault();

    if (!email.trim()) {
      setError("Please enter your registered email address.");
      return;
    }

    setError("");

    // Frontend demonstration only.
    // Actual password recovery requires backend integration.

    console.log("Password recovery requested for:", email);

    setSubmitted(true);
  };

  return (
    <div className="forgot-page">

      {/* LEFT PANEL */}

      <section className="forgot-visual">

        <Link to="/" className="forgot-logo">
          ✈ Travel<span>Mate</span>
        </Link>

        <div className="forgot-visual-content">

          <span className="forgot-tag">
            ACCOUNT RECOVERY
          </span>

          <h1>
            Every journey
            <br />
            deserves a fresh start.
          </h1>

          <p>
            Having trouble accessing your account?
            Don't worry. We'll help you get back to
            planning your next adventure.
          </p>

          <div className="forgot-benefits">
            <div>
              <span>✓</span>
              Simple account recovery
            </div>

            <div>
              <span>✓</span>
              Secure password reset process
            </div>

            <div>
              <span>✓</span>
              Get back to exploring
            </div>
          </div>

        </div>

        <div className="forgot-visual-footer">
          Travel smarter with TravelMate.
        </div>

      </section>

      {/* RIGHT PANEL */}

      <section className="forgot-content">

        <div className="forgot-card">

          <div className="forgot-icon">
            ✉
          </div>

          {!submitted ? (

            <>
              <div className="forgot-heading">

                <span className="forgot-small-label">
                  PASSWORD RECOVERY
                </span>

                <h2>Forgot Password?</h2>

                <p>
                  Enter the email address associated with
                  your account. We'll help you reset your password.
                </p>

              </div>

              <form
                className="forgot-form"
                onSubmit={handleSubmit}
              >

                <div className="forgot-field">

                  <label htmlFor="recovery-email">
                    Email Address
                  </label>

                  <input
                    id="recovery-email"
                    type="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(event) => {
                      setEmail(event.target.value);
                      setError("");
                    }}
                    autoComplete="email"
                    required
                  />

                </div>

                {error && (
                  <div className="forgot-error" role="alert">
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  className="forgot-submit"
                >
                  Send Reset Instructions →
                </button>

              </form>

            </>

          ) : (

            <div className="forgot-success">

              <div className="forgot-success-icon">
                ✓
              </div>

              <h2>Request Submitted</h2>

              <p>
                Your password recovery request has been
                recorded for:
              </p>

              <strong>{email}</strong>

              <p className="forgot-success-note">
                This is a frontend demonstration. No email
                has actually been sent because backend
                password recovery is not connected yet.
              </p>

              <button
                className="forgot-submit"
                onClick={() => {
                  setSubmitted(false);
                  setEmail("");
                }}
              >
                Try Another Email
              </button>

            </div>

          )}

          <div className="forgot-divider">
            REMEMBERED YOUR PASSWORD?
          </div>

          <Link to="/login" className="forgot-login-link">
            ← Back to Login
          </Link>

          <Link to="/" className="forgot-home-link">
            Return to Homepage
          </Link>

        </div>

      </section>

    </div>
  );
}

export default ForgotPassword;