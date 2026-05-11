import { useState } from "react";
import { useNavigate, Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { LogIn } from "lucide-react";
import { motion } from "framer-motion";
import Logo from "../components/Logo"
export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState("");
  const [loading, setLoading] = useState(false);

  if (user) return <Navigate to="/dashboard" replace />;

  function validate() {
    const e = {};
    if (!email.trim()) e.email = "Email is required";
    if (!password.trim()) e.password = "Password is required";
    return e;
  }

  async function handleSubmit(ev) {
    ev.preventDefault();
    const e = validate();
    if (Object.keys(e).length) {
      setErrors(e);
      return;
    }
    setErrors({});
    setApiError("");
    setLoading(true);
    try {
      await login(email, password);
      navigate("/dashboard");
    } catch (err) {
      setApiError(err.response?.data?.error || "Invalid credentials");
    } finally {
      setLoading(false);
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, filter: "blur(12px)" }}
      animate={{ opacity: 1, filter: "blur(0px)" }}
      exit={{ opacity: 0, filter: "blur(12px)" }}
      transition={{ duration: 0.8, ease: "easeInOut" }}
      style={{
        minHeight: "100vh",
        position: "absolute",
        inset: 0,
        backgroundImage: "url('/images/5.png')",
        backgroundSize: "cover",
        backgroundPosition: "center",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 20,
        zIndex: 0,
      }}
    >
      <Logo/>
      <div style={{ width: "100%", maxWidth: 400 }}>
        {/* Brand */}
        <div style={{ textAlign: "center", marginBottom: 36 }}>
          <div
            style={{
              width: 52,
              height: 52,
              background: "var(--text)",
              color: "#fff",
              borderRadius: 12,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 26,
              fontWeight: 900,
              margin: "0 auto 14px",
            }}
          >
            L
          </div>
          <h1 style={{ fontSize: 24, fontWeight: 800 }}>lumen</h1>
          <p style={{ fontSize: 13, color: "var(--text3)", marginTop: 4 }}>
            Turn Chaos into a Brief
          </p>
        </div>

        {/* <div className="card" style={{ boxShadow: "var(--shadow-md)" }}> */}
          {/* <h2 style={{ fontSize: 17, fontWeight: 700, marginBottom: 22 }}>
            Sign in to your workspace
          </h2> */}

          {apiError && (
            <div className="alert alert-error" style={{ marginBottom: 18 }}>
              <span>{apiError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="form_front">
            <div className="form_details">Sign in to your workspace</div>

            <div style={{ width: "100%" }}>
              <input
                className={`input ${errors.email ? "error" : ""}`}
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email address"
                autoFocus
              />
              {errors.email && <p className="field-error">{errors.email}</p>}
            </div>

            <div style={{ width: "100%" }}>
              <input
                className={`input ${errors.password ? "error" : ""}`}
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password"
              />
              {errors.password && (
                <p className="field-error">{errors.password}</p>
              )}
            </div>

            <button type="submit" className="btn" disabled={loading}>
              {loading ? (
                <>
                  <span className="spinner" /> Signing in...
                </>
              ) : (
                <>
                  <LogIn size={16} /> Sign in
                </>
              )}
            </button>
          </form>
        </div>
      {/* </div> */}
    </motion.div>
  );
}
