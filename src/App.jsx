import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import Explore from "./pages/traveller/Explore";
import TripPlanner from "./pages/traveller/TripPlanner";
import BudgetCalculator from "./pages/traveller/BudgetCalculator";
import Accommodations from "./pages/traveller/Accommodations";
import Community from "./pages/traveller/Community";

import MyServices from "./pages/provider/MyServices";
import AddService from "./pages/provider/AddService";
import Bookings from "./pages/provider/Bookings";
import BusinessProfile from "./pages/provider/BusinessProfile";

import Navbar from "./components/Navbar";
import Home from "./pages/traveller/Home";

import Register from "./pages/auth/Register";
import Login from "./pages/auth/Login";
import ForgotPassword from "./pages/auth/ForgotPassword";
import ResetPassword from "./pages/auth/ResetPassword";

import TravellerDashboard from "./pages/traveller/Dashboard";
import ProviderDashboard from "./pages/provider/Dashboard";

import { useAuth } from "./context/useAuth";
import "./App.css";
import "./platform.css";

function ProtectedRoute({ children, allowedRole }) {
  const { user, isAuthenticated } = useAuth();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRole && user.role !== allowedRole) {
    return (
      <Navigate
        to={user.role === "provider" ? "/provider/dashboard" : "/traveller/dashboard"}
        replace
      />
    );
  }

  return children;
}

function NotFound() {
  return (
    <div className="container" style={{ padding: "80px 24px" }}>
      <h1>404</h1>
      <p>Page not found.</p>
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <Navbar />

      <Routes>
        <Route path="/" element={<Home />} />

        <Route path="/register" element={<Register />} />
        <Route path="/login" element={<Login />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />

        <Route
          path="/explore"
          element={<Explore />}
        />
        <Route path="/community" element={<Community />} />

        <Route
          path="/traveller/dashboard"
          element={
            <ProtectedRoute allowedRole="traveller">
              <TravellerDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/trip-planner"
          element={
            <ProtectedRoute allowedRole="traveller">
              <TripPlanner />
            </ProtectedRoute>
          }
        />
        <Route
          path="/budget-calculator"
          element={
            <ProtectedRoute allowedRole="traveller">
              <BudgetCalculator />
            </ProtectedRoute>
          }
        />
        <Route
          path="/accommodations"
          element={
            <ProtectedRoute allowedRole="traveller">
              <Accommodations />
            </ProtectedRoute>
          }
        />

        <Route
          path="/provider/dashboard"
          element={
            <ProtectedRoute allowedRole="provider">
              <ProviderDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/provider/services"
          element={
            <ProtectedRoute allowedRole="provider">
              <MyServices />
            </ProtectedRoute>
          }
        />
        <Route
          path="/provider/add-service"
          element={
            <ProtectedRoute allowedRole="provider">
              <AddService />
            </ProtectedRoute>
          }
        />
        <Route
          path="/provider/add-service/:id"
          element={
            <ProtectedRoute allowedRole="provider">
              <AddService />
            </ProtectedRoute>
          }
        />
        <Route
          path="/provider/bookings"
          element={
            <ProtectedRoute allowedRole="provider">
              <Bookings />
            </ProtectedRoute>
          }
        />
        <Route
          path="/provider/profile"
          element={
            <ProtectedRoute allowedRole="provider">
              <BusinessProfile />
            </ProtectedRoute>
          }
        />

        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
