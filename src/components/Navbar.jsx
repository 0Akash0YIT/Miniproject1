import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/useAuth";

function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const isProvider = user?.role === "provider";

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  return (
    <header className="home-navbar">
      <nav className="home-nav-inner" aria-label="Main navigation">
        <Link to="/" className="home-logo">
          ✈ Travel<span>Mate</span>
        </Link>
        <div className="home-nav-links">
          <NavLink to="/explore">Explore</NavLink>
          <NavLink to="/community">Community</NavLink>
          {isAuthenticated && (
            <NavLink to={isProvider ? "/provider/dashboard" : "/traveller/dashboard"}>
              Dashboard
            </NavLink>
          )}
        </div>
        <div className="home-nav-actions">
          {isAuthenticated ? (
            <>
              <span className="nav-user-name">Hi, {user.fullName}</span>
              <button className="nav-login nav-logout" onClick={handleLogout}>
                Sign out
              </button>
            </>
          ) : (
            <>
              <Link className="nav-login" to="/login">
                Log in
              </Link>
              <Link className="nav-register" to="/register">
                Get started
              </Link>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}

export default Navbar;
