import { BrowserRouter, Routes, Route } from "react-router-dom";

import Home from "./pages/traveller/Home";
import Register from "./pages/auth/Register";
import Login from "./pages/auth/Login";
import ForgotPassword from "./pages/auth/ForgotPassword";

import "./App.css";

function NotFound() {
  return (
    <div className="container" style={{ padding: "80px 0" }}>
      <h1>404</h1>
      <p>Page not found.</p>
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>

      <Routes>

        <Route path="/" element={<Home />} />

        <Route path="/register" element={<Register />} />

        <Route path="/login" element={<Login />} />

        <Route
          path="/forgot-password"
          element={<ForgotPassword />}
        />

        <Route path="*" element={<NotFound />} />

      </Routes>

    </BrowserRouter>
  );
}

export default App;