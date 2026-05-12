import { useState } from "react";
import { useNavigate, Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { LogIn } from "lucide-react";
import { motion } from "framer-motion";
import Logo from "../components/Logo";
export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState("");
  const [loading, setLoading] = useState(false);
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 768);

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
      <Logo />

      {/* كل الـ content في div واحد centered */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          textAlign: "center",
          width: "100%",
          maxWidth: 400,
        }}
      >
        <h3
          style={{
            fontSize: isMobile ? "14px" : "20px",
            fontWeight: 100,
            color: "#FFCC00",
            letterSpacing: "-1px",
            marginBottom: 0,
            lineHeight: 1.1,
          }}
        >
          Now Live
        </h3>
        <h3
          style={{
            fontSize: isMobile ? "24px" : "40px",
            fontWeight: 200,
            color: "#ffffff",
            letterSpacing: "-1px",
            marginBottom: -10,
            lineHeight: 1.1,
          }}
        >
          Introducing
        </h3>
        <h1
          style={{
            fontSize: isMobile ? "72px" : "clamp(72px, 8vw, 100px)",
            fontWeight: 900,
            color: "#ffffff",
            letterSpacing: "-1px",
            marginBottom: 16,
            lineHeight: 1.1,
          }}
        >
          Lumen
        </h1>

        {apiError && (
          <div
            className="alert alert-error"
            style={{ marginBottom: 18, width: "100%" }}
          >
            <span>{apiError}</span>
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          className="form_front"
          style={{ width: "100%" }}
        >
          <div
            style={{
              fontSize: isMobile ? "24px" : "26px",
              fontWeight: 300,
              color: "#000000",
              letterSpacing: "-1px",
              marginBottom: 10,
              lineHeight: 1.1,
              alignSelf: "flex-start",
            }}
          >
            Sign in to your workspace
          </div>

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

          <button
            type="submit"
            disabled={loading}
            className="glow-btn"
            style={{
              width: "100%",
              padding: "14px 24px",
              border: "none",
              fontSize: "1rem",
              cursor: "pointer",
              position: "relative",
              background: "linear-gradient(90deg, #0b64ff, #D4C9BE, #FFCC00)",
              borderRadius: "12px",
              color: "#fff",
              transition: "all 0.3s ease",
              boxShadow:
                "inset 0px 0px 5px #ffffffa9, inset 0px 35px 30px #131548, 0px 5px 10px #575454cc",
              textShadow: "1px 1px 1px #000",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "8px",
              fontWeight: 400,
              marginTop: 8,
            }}
          >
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
    </motion.div>
  );
}
