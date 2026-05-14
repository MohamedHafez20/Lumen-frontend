import { Link, useNavigate } from "react-router-dom";
import { Bell, LogOut, Settings, X, ChevronRight } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { useState, useEffect, useRef } from "react";
import api from "../services/api";
import { io } from "socket.io-client";

const TYPE_COLOR = {
  BRIEF_CONFIRMED: "#22d3a0",
  BRIEF_REJECTED: "#ff4d6d",
  BRIEF_RESENT: "#60a5fa",
};
const TYPE_ICON = {
  BRIEF_CONFIRMED: "✓",
  BRIEF_REJECTED: "✕",
  BRIEF_RESENT: "→",
};

const SOCKET_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";

const navStyles = `
      // background: "rgba(255,255,255,0.03)",
      // backdropFilter: "blur(20px)",
      // WebkitBackdropFilter: "blur(20px)",
`;

export default function Nav() {
  const { user, logout } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [notifs, setNotifs] = useState([]);
  const [open, setOpen] = useState(false);
  const panelRef = useRef();

  const unread = notifs.filter((n) => !n.is_read).length;

  useEffect(() => {
    if (!user) return;
    api
      .get("/notifications")
      .then((r) => setNotifs(r.data))
      .catch(() => {});
    const token = localStorage.getItem("lumen_token");
    const socket = io(SOCKET_URL, { transports: ["websocket"] });
    socket.on("connect", () => socket.emit("authenticate", token));
    socket.on("notification", (n) => {
      setNotifs((prev) => [{ ...n, is_read: false }, ...prev]);
      toast(
        n.type === "BRIEF_CONFIRMED"
          ? "success"
          : n.type === "BRIEF_REJECTED"
            ? "error"
            : "info",
        n.title,
        n.body,
        n.brief_id ? () => navigate(`/briefs/${n.brief_id}`) : null,
      );
    });
    return () => socket.disconnect();
  }, [user]);

  useEffect(() => {
    function handler(e) {
      if (open && panelRef.current && !panelRef.current.contains(e.target))
        setOpen(false);
    }
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  async function openPanel() {
    setOpen((o) => !o);
    if (!open && unread > 0) {
      await api.patch("/notifications/read-all").catch(() => {});
      setNotifs((n) => n.map((x) => ({ ...x, is_read: true })));
    }
  }

  function handleNotifClick(n) {
    setOpen(false);
    if (n.brief_id) navigate(`/briefs/${n.brief_id}`);
  }

  function handleLogout() {
    logout();
    navigate("/login");
  }

  return (
    <>
      <style>{navStyles}</style>
      <nav className="lumen-nav">
        {/* Left: Role Pill */}
        {user ? (
          <span className="lumen-role-pill">{user.role.replace("_", " ")}</span>
        ) : (
          <div style={{ minWidth: 80 }} />
        )}

        {/* Center: Logo */}
        <Link
          to={
            user?.role === "admin" || user?.role === "super_admin"
              ? "/admin"
              : "/home"
          }
          className="lumen-logo-link"
        >
          <img
            src="/images/logo.png"
            alt="lumen"
            style={{ height: 50, width: "auto" }}
          />
          <div>
            <div className="lumen-logo-wordmark">Lumen</div>
            <div className="lumen-logo-tagline">Turn Chaos into a Brief</div>
          </div>
        </Link>

        {/* Right: Actions */}
        {user && (
          <div className="lumen-nav-actions">
            {user.role === "super_admin" && (
              <Link to="/settings/api" style={{ textDecoration: "none" }}>
                <button
                  className="lumen-icon-btn settings"
                  title="API Settings"
                >
                  <Settings size={16} />
                </button>
              </Link>
            )}

            {/* Bell + Notification Panel */}
            <div style={{ position: "relative" }} ref={panelRef}>
              <button
                className="lumen-icon-btn"
                onClick={openPanel}
                title="Notifications"
              >
                <Bell size={16} />
                {unread > 0 && (
                  <span className="lumen-badge">
                    {unread > 99 ? "99+" : unread}
                  </span>
                )}
              </button>

              {open && (
                <div className="lumen-notif-panel">
                  {/* Header */}
                  <div className="lumen-notif-header">
                    <span className="lumen-notif-title">Notifications</span>
                    <button
                      className="lumen-notif-close"
                      onClick={() => setOpen(false)}
                    >
                      <X size={13} />
                    </button>
                  </div>

                  {/* List */}
                  <div className="lumen-notif-list">
                    {notifs.length === 0 ? (
                      <div className="lumen-notif-empty">
                        No notifications yet
                      </div>
                    ) : (
                      notifs.slice(0, 20).map((n) => (
                        <div
                          key={n._id || n.id}
                          className={`lumen-notif-item ${!n.is_read ? "unread" : ""}`}
                          onClick={() => handleNotifClick(n)}
                          style={{ cursor: n.brief_id ? "pointer" : "default" }}
                        >
                          {/* Avatar */}
                          <div
                            className="lumen-notif-avatar"
                            style={{
                              background: `${TYPE_COLOR[n.type]}15`,
                              color: TYPE_COLOR[n.type],
                              border: `1px solid ${TYPE_COLOR[n.type]}30`,
                              boxShadow: `0 0 10px ${TYPE_COLOR[n.type]}18`,
                            }}
                          >
                            {TYPE_ICON[n.type] || "·"}
                          </div>

                          {/* Content */}
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div
                              className={`lumen-notif-item-title${n.is_read ? " read" : ""}`}
                            >
                              {n.title}
                            </div>
                            <div className="lumen-notif-item-body">
                              {n.body}
                            </div>
                            <div className="lumen-notif-item-time">
                              {new Date(
                                n.createdAt || n.created_at,
                              ).toLocaleString("en-GB", {
                                day: "numeric",
                                month: "short",
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </div>
                          </div>

                          {n.brief_id && (
                            <ChevronRight
                              size={13}
                              color="rgba(255,255,255,0.2)"
                              style={{ flexShrink: 0, marginTop: 9 }}
                            />
                          )}
                        </div>
                      ))
                    )}
                  </div>

                  {/* Footer */}
                  {notifs.length > 0 && (
                    <div className="lumen-notif-footer">
                      <button
                        className="lumen-mark-read-btn"
                        onClick={async () => {
                          await api.patch("/notifications/read-all");
                          setNotifs((n) =>
                            n.map((x) => ({ ...x, is_read: true })),
                          );
                          setOpen(false);
                        }}
                      >
                        Mark all as read
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Logout */}
            <button
              className="lumen-icon-btn logout"
              title="Sign out"
              onClick={handleLogout}
            >
              <LogOut size={16} />
            </button>
          </div>
        )}
      </nav>
    </>
  );
}
