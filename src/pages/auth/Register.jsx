import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { apiRequest } from "../../lib/api";

function Register() {
  const navigate = useNavigate();

  const [role, setRole] = useState("traveller");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
    terms: false,
  });

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleChange = (event) => {
    const { name, value, checked, type } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: type === "checkbox" ? checked : value,
    }));

    setError("");
    setSuccess("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (loading) return;

    if (formData.password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    if (!formData.terms) {
      setError("Please accept the Terms and Conditions.");
      return;
    }

    setError("");
    setSuccess("");
    setLoading(true);

    try {
      await apiRequest("/auth/register", {
        method: "POST",
        body: {
          fullName: formData.name.trim(),
          email: formData.email.trim().toLowerCase(),
          phone: formData.phone.trim(),
          password: formData.password,
          confirmPassword: formData.confirmPassword,
          role,
        },
      });

      setSuccess(
        "Account created successfully! Redirecting to login..."
      );

      setTimeout(() => {
        navigate("/login", {
          state: {
            email: formData.email.trim().toLowerCase(),
          },
        });
      }, 1500);

    } catch (err) {
      setError(
        err.message || "Unable to connect to the server."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="register-page">

      {/* LEFT VISUAL SECTION */}

      <section className="register-visual">

        <Link to="/" className="register-logo">
          ✈ Travel<span>Mate</span>
        </Link>

        <div className="register-visual-content">

          <span className="register-tag">
            YOUR JOURNEY STARTS HERE
          </span>

          <h1>
            Travel more.
            <br />
            Experience more.
          </h1>

          <p>
            Discover destinations, plan memorable journeys
            and connect with people who make travelling better.
          </p>

          <div className="register-benefits">

            <div>
              <span>✓</span>
              Discover amazing destinations
            </div>

            <div>
              <span>✓</span>
              Plan trips within your budget
            </div>

            <div>
              <span>✓</span>
              Connect with local providers
            </div>

          </div>

        </div>

        <div className="register-visual-footer">
          Explore the world with TravelMate.
        </div>

      </section>

      {/* RIGHT FORM SECTION */}

      <section className="register-content">

        <div className="register-card">

          <div className="register-heading">

            <span className="register-small-label">
              CREATE YOUR ACCOUNT
            </span>

            <h2>Join TravelMate</h2>

            <p>
              Create an account to get started.
            </p>

          </div>

          {/* ROLE SELECTION */}

          <div className="register-role-section">

            <label className="register-input-label">
              I want to join as
            </label>

            <div className="register-role-options">

              <button
                type="button"
                className={`register-role ${
                  role === "traveller" ? "active" : ""
                }`}
                onClick={() => setRole("traveller")}
              >

                <span className="role-icon">🧳</span>

                <span className="role-text">
                  <strong>Traveller</strong>
                  <small>Explore and plan trips</small>
                </span>

                <span className="role-radio">
                  {role === "traveller" ? "●" : "○"}
                </span>

              </button>

              <button
                type="button"
                className={`register-role ${
                  role === "provider" ? "active" : ""
                }`}
                onClick={() => setRole("provider")}
              >

                <span className="role-icon">🏡</span>

                <span className="role-text">
                  <strong>Provider</strong>
                  <small>List your services</small>
                </span>

                <span className="role-radio">
                  {role === "provider" ? "●" : "○"}
                </span>

              </button>

            </div>

          </div>

          {/* REGISTRATION FORM */}

          <form className="register-form" onSubmit={handleSubmit}>

            <div className="register-field">

              <label htmlFor="name">Full Name</label>

              <input
                id="name"
                type="text"
                name="name"
                placeholder="Enter your full name"
                value={formData.name}
                onChange={handleChange}
                autoComplete="name"
                required
              />

            </div>

            <div className="register-field">

              <label htmlFor="email">Email Address</label>

              <input
                id="email"
                type="email"
                name="email"
                placeholder="you@example.com"
                value={formData.email}
                onChange={handleChange}
                autoComplete="email"
                required
              />

            </div>

            <div className="register-field">

              <label htmlFor="phone">Phone Number</label>

              <input
                id="phone"
                type="tel"
                name="phone"
                placeholder="Enter your phone number"
                value={formData.phone}
                onChange={handleChange}
                autoComplete="tel"
                required
              />

            </div>

            <div className="register-field">

              <label htmlFor="password">Password</label>

              <div className="password-wrapper">

                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  name="password"
                  placeholder="At least 8 characters"
                  value={formData.password}
                  onChange={handleChange}
                  autoComplete="new-password"
                  required
                />

                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? "Hide" : "Show"}
                </button>

              </div>

            </div>

            <div className="register-field">

              <label htmlFor="confirmPassword">
                Confirm Password
              </label>

              <div className="password-wrapper">

                <input
                  id="confirmPassword"
                  type={showConfirmPassword ? "text" : "password"}
                  name="confirmPassword"
                  placeholder="Re-enter your password"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  autoComplete="new-password"
                  required
                />

                <button
                  type="button"
                  className="password-toggle"
                  onClick={() =>
                    setShowConfirmPassword(!showConfirmPassword)
                  }
                >
                  {showConfirmPassword ? "Hide" : "Show"}
                </button>

              </div>

            </div>

            <label className="register-terms">

              <input
                type="checkbox"
                name="terms"
                checked={formData.terms}
                onChange={handleChange}
              />

              <span>
                I agree to the Terms and Conditions and Privacy Policy.
              </span>

            </label>

            {error && (
              <div className="register-error" role="alert">
                {error}
              </div>
            )}

            {success && (
              <div className="register-success" role="status">
                {success}
              </div>
            )}

            <button
              type="submit"
              className="register-submit"
              disabled={loading}
            >
              {loading ? "Creating Account..." : "Create Account →"}
            </button>

          </form>

          <div className="register-divider">
            <span>ALREADY HAVE AN ACCOUNT?</span>
          </div>

          <p className="register-login">
            <Link to="/login">
              Sign in to your account
            </Link>
          </p>

          <Link to="/" className="register-back-home">
            ← Back to Home
          </Link>

        </div>

      </section>

    </div>
  );
}

export default Register;