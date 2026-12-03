import { useState } from "react";
import { Link } from "react-router-dom";

function Login() {
  const [showPassword, setShowPassword] = useState(false);

  const [formData, setFormData] = useState({
    email: "",
    password: "",
    remember: false,
  });

  const [error, setError] = useState("");

  const handleChange = (event) => {
    const { name, value, checked, type } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: type === "checkbox" ? checked : value,
    }));

    setError("");
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    if (!formData.email || !formData.password) {
      setError("Please enter your email and password.");
      return;
    }

    // Temporary frontend demonstration.
    // Real authentication will be implemented with the backend.

    console.log("Login details:", formData);

    setError("Backend authentication is not connected yet.");
  };

  return (
    <div className="login-page">

      {/* LEFT VISUAL PANEL */}

      <section className="login-visual">

        <Link to="/" className="login-logo">
          ✈ Travel<span>Mate</span>
        </Link>

        <div className="login-visual-content">

          <span className="login-tag">
            WELCOME BACK
          </span>

          <h1>
            Your next adventure
            <br />
            starts here.
          </h1>

          <p>
            Sign in to continue discovering destinations,
            managing your trips and connecting with
            travel communities.
          </p>

          <div className="login-benefits">

            <div>
              <span>✓</span>
              Access your travel plans
            </div>

            <div>
              <span>✓</span>
              Track your travel expenses
            </div>

            <div>
              <span>✓</span>
              Discover local experiences
            </div>

          </div>

        </div>

        <div className="login-visual-footer">
          Explore the world with TravelMate.
        </div>

      </section>

      {/* RIGHT LOGIN FORM */}

      <section className="login-content">

        <div className="login-card">

          <div className="login-heading">

            <span className="login-small-label">
              ACCOUNT ACCESS
            </span>

            <h2>Welcome Back!</h2>

            <p>
              Enter your details to access your account.
            </p>

          </div>

          <form className="login-form" onSubmit={handleSubmit}>

            <div className="login-field">

              <label htmlFor="login-email">
                Email Address
              </label>

              <input
                id="login-email"
                type="email"
                name="email"
                placeholder="you@example.com"
                value={formData.email}
                onChange={handleChange}
                autoComplete="email"
                required
              />

            </div>

            <div className="login-field">

              <label htmlFor="login-password">
                Password
              </label>

              <div className="login-password-wrapper">

                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  name="password"
                  placeholder="Enter your password"
                  value={formData.password}
                  onChange={handleChange}
                  autoComplete="current-password"
                  required
                />

                <button
                  type="button"
                  className="login-password-toggle"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? "Hide" : "Show"}
                </button>

              </div>

            </div>

            <div className="login-options">

              <label className="login-remember">

                <input
                  type="checkbox"
                  name="remember"
                  checked={formData.remember}
                  onChange={handleChange}
                />

                <span>Remember me</span>

              </label>

              <Link to="/forgot-password">
                Forgot password?
              </Link>

            </div>

            {error && (
              <div className="login-error" role="alert">
                {error}
              </div>
            )}

            <button type="submit" className="login-submit">
              Sign In →
            </button>

          </form>

          <div className="login-divider">
            <span>NEW TO TRAVELMATE?</span>
          </div>

          <p className="login-register">
            Don't have an account?

            <Link to="/register">
              Create Account
            </Link>
          </p>

          <Link to="/" className="login-back-home">
            ← Back to Home
          </Link>

        </div>

      </section>

    </div>
  );
}

export default Login;