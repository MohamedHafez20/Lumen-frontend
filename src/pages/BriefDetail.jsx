import { useEffect, useState, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import Nav from "../components/Nav";
import Sidebar from "../components/Sidebar";
import Footer from "../components/Footer";
import api from "../services/api";
import { useToast } from "../context/ToastContext";
import {
  ChevronLeft,
  Send,
  RefreshCw,
  CheckCircle,
  FileText,
  Paperclip,
  Clock,
  Play,
  Pause,
  ExternalLink,
  X,
  Sparkles,
  Copy,
  MessageSquare,
  Target,
  HelpCircle,
  Wand2,
} from "lucide-react";

const STATUS = {
  DRAFT:          { label: "Draft",           icon: FileText,    color: "rgba(255,255,255,0.72)", bg: "rgba(255,255,255,0.08)", border: "rgba(255,255,255,0.14)" },
  SENT:           { label: "Awaiting client", icon: Clock,       color: "#60a5fa",                bg: "rgba(96,165,250,0.12)",   border: "rgba(96,165,250,0.28)" },
  NEEDS_REVISION: { label: "Needs revision",  icon: RefreshCw,   color: "#f59e0b",                bg: "rgba(245,158,11,0.12)",   border: "rgba(245,158,11,0.28)" },
  CONFIRMED:      { label: "Confirmed",       icon: CheckCircle, color: "#22d3a0",                bg: "rgba(34,211,160,0.12)",   border: "rgba(34,211,160,0.28)" },
};

const pageStyles = `
  @keyframes briefRise {
    from { opacity: 0; transform: translateY(14px); }
    to { opacity: 1; transform: translateY(0); }
  }

  @keyframes premiumGlow {
    0%, 100% { box-shadow: 0 0 16px rgba(220,176,0,0.08); }
    50% { box-shadow: 0 0 30px rgba(220,176,0,0.18); }
  }

  .brief-detail-shell {
    display: flex;
    flex-direction: column;
    min-height: 100vh;
    background-image: url('/images/Body.png');
    background-size: cover;
    background-position: center;
  }

  .brief-detail-page {
    max-width: 1180px;
    margin: 0 auto;
    padding-bottom: 110px;
    animation: briefRise 0.45s ease both;
  }

  .brief-topbar {
    display: flex;
    align-items: center;
    gap: 12px;
    margin-bottom: 18px;
  }

  .brief-back-btn {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 8px 14px;
    border-radius: 10px;
    font-size: 12.5px;
    font-weight: 600;
    cursor: pointer;
    background: rgba(255,255,255,0.06);
    border: 1px solid rgba(255,255,255,0.11);
    color: rgba(255,255,255,0.72);
    transition: all 0.2s ease;
  }

  .brief-back-btn:hover {
    background: rgba(255,255,255,0.11);
    color: rgba(255,255,255,0.96);
    transform: translateX(-2px);
  }

  .brief-hero {
    position: relative;
    overflow: hidden;
    border-radius: 18px;
    padding: 26px;
    margin-bottom: 18px;
    background:
      radial-gradient(circle at top right, rgba(220,176,0,0.16), transparent 34%),
      linear-gradient(135deg, rgba(255,255,255,0.075), rgba(255,255,255,0.035));
    border: 1px solid rgba(255,255,255,0.12);
    backdrop-filter: blur(18px);
    -webkit-backdrop-filter: blur(18px);
    box-shadow:
      0 24px 70px rgba(0,0,0,0.28),
      inset 0 1px 0 rgba(255,255,255,0.08);
  }

  .brief-client-ready {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 5px 11px;
    border-radius: 999px;
    color: #dcb000;
    background: rgba(220,176,0,0.12);
    border: 1px solid rgba(220,176,0,0.28);
    font-size: 11.5px;
    font-weight: 700;
    letter-spacing: 0.05em;
    text-transform: uppercase;
    margin-bottom: 12px;
  }

  .brief-pill-icon,
  .brief-section-icon {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    color: #dcb000;
  }

  .brief-title {
    font-size: clamp(28px, 4vw, 46px);
    line-height: 1.05;
    color: rgba(255,255,255,0.98);
    font-weight: 900;
    letter-spacing: -0.02em;
    margin: 0;
  }

  .brief-meta {
    margin-top: 10px;
    color: rgba(255,255,255,0.68);
    font-size: 14px;
  }

  .brief-status-badge {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 6px 12px;
    border-radius: 999px;
    font-size: 12px;
    font-weight: 700;
    border: 1px solid;
  }

  .brief-layout {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 310px;
    gap: 18px;
    align-items: start;
  }

  .brief-card {
    background: rgba(255,255,255,0.055);
    border: 1px solid rgba(255,255,255,0.12);
    border-radius: 16px;
    padding: 22px;
    backdrop-filter: blur(18px);
    -webkit-backdrop-filter: blur(18px);
    box-shadow:
      0 18px 48px rgba(0,0,0,0.22),
      inset 0 1px 0 rgba(255,255,255,0.06);
  }

  .brief-card + .brief-card {
    margin-top: 16px;
  }

  .brief-project-title {
    color: rgba(255,255,255,0.96);
    font-size: 22px;
    font-weight: 800;
    margin: 0 0 14px 0;
  }

  .brief-tag {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 6px 11px;
    border-radius: 999px;
    background: rgba(255,255,255,0.08);
    border: 1px solid rgba(255,255,255,0.13);
    color: rgba(255,255,255,0.68);
    font-size: 12.5px;
    font-weight: 600;
  }

  .brief-tag strong {
    color: rgba(255,255,255,0.94);
  }

  .brief-section {
    padding: 20px 0;
    border-top: 1px solid rgba(255,255,255,0.09);
  }

  .brief-section:first-of-type {
    border-top: none;
    padding-top: 4px;
  }

  .brief-section-title {
    display: flex;
    align-items: center;
    gap: 8px;
    color: rgba(255,255,255,0.86);
    font-size: 13px;
    font-weight: 800;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    margin: 0 0 12px 0;
  }

  .brief-section-icon {
    width: 26px;
    height: 26px;
    border-radius: 9px;
    background: rgba(220,176,0,0.11);
    border: 1px solid rgba(220,176,0,0.24);
  }

  .brief-body-text {
    color: rgba(255,255,255,0.82);
    font-size: 15px;
    line-height: 1.85;
    margin: 0;
  }

  .brief-item {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    color: rgba(255,255,255,0.78);
    font-size: 14px;
    line-height: 1.7;
    margin-bottom: 10px;
  }

  .brief-dot {
    width: 7px;
    height: 7px;
    border-radius: 999px;
    background: #dcb000;
    box-shadow: 0 0 12px rgba(220,176,0,0.45);
    flex-shrink: 0;
    margin-top: 8px;
  }

  .brief-question-dot {
    color: #f59e0b;
    font-weight: 900;
    flex-shrink: 0;
  }

  .brief-side {
    position: sticky;
    top: 84px;
  }

  .brief-action-card {
    background:
      radial-gradient(circle at top left, rgba(96,165,250,0.14), transparent 38%),
      rgba(255,255,255,0.055);
    border: 1px solid rgba(255,255,255,0.12);
    border-radius: 16px;
    padding: 18px;
    backdrop-filter: blur(18px);
    -webkit-backdrop-filter: blur(18px);
  }

  .brief-side-title {
    color: rgba(255,255,255,0.92);
    font-size: 14px;
    font-weight: 800;
    margin: 0 0 6px 0;
  }

  .brief-side-copy {
    color: rgba(255,255,255,0.58);
    font-size: 12.5px;
    line-height: 1.55;
    margin: 0 0 14px 0;
  }

  .brief-primary-btn,
  .brief-secondary-btn,
  .brief-success-strip {
    width: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    min-height: 44px;
    border-radius: 12px;
    font-size: 13px;
    font-weight: 800;
  }

  .brief-primary-btn {
    color: #fff;
    cursor: pointer;
    border: 1px solid rgba(220,176,0,0.36);
    background: linear-gradient(135deg, rgba(220,176,0,0.28), rgba(11,100,255,0.22));
    animation: premiumGlow 3s ease-in-out infinite;
    transition: all 0.22s cubic-bezier(0.34,1.56,0.64,1);
  }

  .brief-primary-btn:hover:not(:disabled) {
    transform: translateY(-2px);
    border-color: rgba(220,176,0,0.58);
  }

  .brief-secondary-btn {
    color: rgba(255,255,255,0.78);
    cursor: pointer;
    border: 1px solid rgba(255,255,255,0.12);
    background: rgba(255,255,255,0.06);
    transition: all 0.2s ease;
  }

  .brief-secondary-btn:hover:not(:disabled) {
    color: rgba(255,255,255,0.96);
    background: rgba(255,255,255,0.10);
  }

  .brief-primary-btn:disabled,
  .brief-secondary-btn:disabled {
    opacity: 0.58;
    cursor: not-allowed;
  }

  .brief-success-strip {
    justify-content: flex-start;
    padding: 11px 13px;
    min-height: auto;
    color: #22d3a0;
    background: rgba(34,211,160,0.10);
    border: 1px solid rgba(34,211,160,0.24);
  }

  .brief-feedback-card {
    background: rgba(245,158,11,0.10);
    border: 1px solid rgba(245,158,11,0.24);
    border-radius: 14px;
    padding: 16px;
    margin-top: 4px;
  }

  .brief-feedback-title {
    color: #f59e0b;
    font-size: 12px;
    font-weight: 800;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    margin: 0 0 10px 0;
  }

  .brief-attachment {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 11px 14px;
    background: rgba(255,255,255,0.06);
    border: 1px solid rgba(255,255,255,0.11);
    border-radius: 12px;
    color: rgba(255,255,255,0.78);
  }

  .brief-audio-play {
    width: 34px;
    height: 34px;
    border-radius: 999px;
    background: rgba(220,176,0,0.16);
    border: 1px solid rgba(220,176,0,0.30);
    color: #dcb000;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }

  .brief-progress {
    height: 5px;
    background: rgba(255,255,255,0.12);
    border-radius: 999px;
    overflow: hidden;
  }

  .brief-progress-fill {
    height: 100%;
    background: linear-gradient(90deg, #dcb000, #60a5fa);
    border-radius: 999px;
    transition: width 0.1s;
  }

  .brief-image-thumb {
    cursor: pointer;
    border-radius: 14px;
    overflow: hidden;
    border: 1px solid rgba(255,255,255,0.12);
    position: relative;
    display: inline-block;
    box-shadow: 0 10px 28px rgba(0,0,0,0.22);
  }

  .brief-lightbox {
    position: fixed;
    inset: 0;
    background: rgba(0,0,0,0.86);
    z-index: 500;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 20px;
    backdrop-filter: blur(8px);
  }

  .brief-text-input {
    background: rgba(255,255,255,0.055);
    border: 1px solid rgba(255,255,255,0.10);
    border-radius: 12px;
    padding: 14px;
    color: rgba(255,255,255,0.72);
    font-size: 13.5px;
    line-height: 1.75;
    white-space: pre-wrap;
    max-height: 220px;
    overflow-y: auto;
  }

  @media (max-width: 980px) {
    .brief-layout {
      grid-template-columns: 1fr;
    }
    .brief-side {
      position: static;
    }
  }
`;

function AudioPlayer({ src, filename }) {
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const audioRef = useRef();

  function toggle() {
    if (playing) {
      audioRef.current.pause();
      setPlaying(false);
    } else {
      audioRef.current.play();
      setPlaying(true);
    }
  }

  return (
    <div className="brief-attachment">
      <audio
        ref={audioRef}
        src={src}
        onTimeUpdate={() => setProgress((audioRef.current.currentTime / audioRef.current.duration) * 100 || 0)}
        onEnded={() => { setPlaying(false); setProgress(0); }}
      />
      <button onClick={toggle} className="brief-audio-play">
        {playing ? <Pause size={14} /> : <Play size={14} />}
      </button>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 12.5, fontWeight: 700, color: "rgba(255,255,255,0.86)", marginBottom: 6, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          {filename}
        </div>
        <div className="brief-progress">
          <div className="brief-progress-fill" style={{ width: `${progress}%` }} />
        </div>
      </div>
    </div>
  );
}

function ImageViewer({ src, filename, onClose }) {
  return (
    <div onClick={onClose} className="brief-lightbox">
      <button onClick={onClose} style={{ position: "absolute", top: 20, right: 20, background: "rgba(255,255,255,0.15)", border: "1px solid rgba(255,255,255,0.18)", borderRadius: "50%", width: 38, height: 38, cursor: "pointer", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <X size={18} />
      </button>
      <img
        src={src}
        alt={filename}
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: "90vw", maxHeight: "85vh", borderRadius: 14, boxShadow: "0 18px 70px rgba(0,0,0,0.65)" }}
      />
    </div>
  );
}

function AttachmentItem({ a }) {
  const [lightbox, setLightbox] = useState(false);
  const url = a.file_url.startsWith("/") ? `http://localhost:3000${a.file_url}` : a.file_url;

  if (a.type === "AUDIO") return <AudioPlayer src={url} filename={a.original_filename} />;

  if (a.type === "IMAGE") return (
    <>
      <div onClick={() => setLightbox(true)} className="brief-image-thumb">
        <img src={url} alt={a.original_filename} style={{ width: "100%", maxWidth: 240, height: 150, objectFit: "cover", display: "block" }} />
        <div style={{ position: "absolute", inset: 0, background: "linear-gradient(to top, rgba(0,0,0,0.42), transparent 55%)" }} />
        <div style={{ position: "absolute", bottom: 8, right: 8 }}>
          <ExternalLink size={15} color="#fff" />
        </div>
      </div>
      {lightbox && <ImageViewer src={url} filename={a.original_filename} onClose={() => setLightbox(false)} />}
    </>
  );

  return (
    <a href={url} target="_blank" rel="noopener noreferrer" style={{ textDecoration: "none" }}>
      <div className="brief-attachment" style={{ cursor: "pointer" }}>
        <FileText size={18} color="rgba(255,255,255,0.58)" />
        <span style={{ fontSize: 13.5, color: "rgba(255,255,255,0.84)", fontWeight: 700, flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          {a.original_filename}
        </span>
        <ExternalLink size={13} color="rgba(255,255,255,0.52)" />
      </div>
    </a>
  );
}

export default function BriefDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [brief, setBrief] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeV, setActiveV] = useState(0);
  const [sending, setSending] = useState(false);
  const [regen, setRegen] = useState(false);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    api.get(`/briefs/${id}`)
      .then((r) => {
        setBrief(r.data);
        setActiveV(r.data.versions.length - 1);
        if (r.data.status === "SENT") setSent(true);
      })
      .catch(() => navigate("/home"))
      .finally(() => setLoading(false));
  }, [id]);

  async function copyShareLink() {
    const link = `${window.location.origin}/p/${brief.share_token}`;
    await navigator.clipboard.writeText(link);
    toast("info", "Share link copied");
  }

  async function handleSend() {
    setSending(true);
    try {
      await api.post(`/briefs/${id}/resend`);
      const link = `${window.location.origin}/p/${brief.share_token}`;
      await navigator.clipboard.writeText(link);
      setSent(true);
      const r = await api.get(`/briefs/${id}`);
      setBrief(r.data);
      toast("success", "Sent & link copied!", "Share link is ready in your clipboard");
    } catch {
      toast("error", "Failed to send");
    } finally {
      setSending(false);
    }
  }

  async function handleRegen() {
    setRegen(true);
    try {
      await api.post(`/briefs/${id}/regenerate`);
      const r = await api.get(`/briefs/${id}`);
      setBrief(r.data);
      setActiveV(r.data.versions.length - 1);
      setSent(false);
      toast("success", `V${r.data.current_version} generated`);
    } catch {
      toast("error", "Regeneration failed");
    } finally {
      setRegen(false);
    }
  }

  if (loading) return (
    <>
      <style>{pageStyles}</style>
      <div className="brief-detail-shell">
        <Nav />
        <div className="app-layout" style={{ flex: 1 }}>
          <Sidebar />
          <main className="main-content" style={{ display: "flex", alignItems: "center", justifyContent: "center" }}>
            <span className="spinner spinner-lg" />
          </main>
        </div>
      </div>
    </>
  );

  if (!brief) return null;
  const v = brief.versions[activeV];
  const st = STATUS[brief.status] || STATUS.DRAFT;

  return (
    <>
      <style>{pageStyles}</style>
      <motion.div
        className="brief-detail-shell"
        initial={{ opacity: 0, filter: "blur(12px)" }}
        animate={{ opacity: 1, filter: "blur(0px)" }}
        exit={{ opacity: 0, filter: "blur(12px)" }}
        transition={{ duration: 0.75, ease: "easeInOut" }}
      >
        <Nav />
        <div className="app-layout" style={{ flex: 1 }}>
          <Sidebar />
          <main className="main-content">
            <div className="brief-detail-page">
              <div className="brief-topbar">
                <button className="brief-back-btn" onClick={() => navigate(-1)}>
                  <ChevronLeft size={15} /> Back
                </button>
              </div>

              <section className="brief-hero">
                <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 18, flexWrap: "wrap" }}>
                  <div>
                    <div className="brief-client-ready">
                      <span className="brief-pill-icon"><Sparkles size={13} strokeWidth={2.4} /></span>
                      Client-ready preview
                    </div>
                    <h1 className="brief-title">{brief.client_name}</h1>
                    <p className="brief-meta">
                      Created {new Date(brief.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}
                    </p>
                  </div>
                  <span className="brief-status-badge" style={{ color: st.color, background: st.bg, borderColor: st.border }}>
                    <st.icon size={13} /> {st.label}
                  </span>
                </div>
              </section>

              <div className="brief-layout">
                <div>
                  <section className="brief-card">
                    {v?.project_title && <h2 className="brief-project-title">{v.project_title}</h2>}
                    {(v?.estimated_complexity || v?.suggested_timeline) && (
                      <div style={{ display: "flex", gap: 8, marginBottom: 18, flexWrap: "wrap" }}>
                        {v.estimated_complexity && <Tag label="Complexity" value={v.estimated_complexity} />}
                        {v.suggested_timeline && <Tag label="Timeline" value={v.suggested_timeline} />}
                      </div>
                    )}

                    <BSection title="Summary" icon={<MessageSquare size={14} />}>
                      <p className="brief-body-text">{v?.summary}</p>
                    </BSection>

                    {(v?.goals || []).length > 0 && (
                      <BSection title="Goals" icon={<Target size={14} />}>
                        {v.goals.map((g, i) => <BItem key={i}>{g}</BItem>)}
                      </BSection>
                    )}

                    {(v?.ambiguities || []).length > 0 && (
                      <BSection title="Ambiguities" icon={<HelpCircle size={14} />}>
                        {v.ambiguities.map((a, i) => <BItem key={i} warn>{a}</BItem>)}
                      </BSection>
                    )}

                    {(v?.follow_up_questions || []).length > 0 && (
                      <BSection title="Follow-up questions" icon={<HelpCircle size={14} />}>
                        <ol style={{ paddingLeft: 20, margin: 0 }}>
                          {v.follow_up_questions.map((q, i) => (
                            <li key={i} style={{ color: "rgba(255,255,255,0.78)", fontSize: 14, marginBottom: 9, lineHeight: 1.7 }}>
                              {q}
                            </li>
                          ))}
                        </ol>
                      </BSection>
                    )}

                    {v?.client_feedback && Object.values(v.client_feedback).some(Boolean) && (
                      <div className="brief-feedback-card">
                        <p className="brief-feedback-title">Client feedback</p>
                        {Object.entries(v.client_feedback).filter(([, val]) => val).map(([k, val]) => (
                          <div key={k} style={{ marginBottom: 10 }}>
                            <p style={{ fontSize: 11.5, color: "#f59e0b", textTransform: "uppercase", letterSpacing: "0.04em", margin: "0 0 4px 0", fontWeight: 800 }}>{k}</p>
                            <p style={{ color: "rgba(255,255,255,0.78)", fontSize: 13.5, lineHeight: 1.65, margin: 0 }}>{val}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </section>

                  {(brief.attachments || []).length > 0 && (
                    <section className="brief-card">
                      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14 }}>
                        <Paperclip size={15} color="rgba(255,255,255,0.62)" />
                        <p className="brief-section-title" style={{ margin: 0 }}>Original attachments</p>
                      </div>
                      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                        {brief.attachments.map((a, i) => <AttachmentItem key={i} a={a} />)}
                      </div>
                      {brief.raw_text_input && (
                        <div style={{ marginTop: 16, borderTop: "1px solid rgba(255,255,255,0.09)", paddingTop: 16 }}>
                          <p className="brief-section-title">Original text input</p>
                          <div className="brief-text-input">{brief.raw_text_input}</div>
                        </div>
                      )}
                    </section>
                  )}
                </div>

                <aside className="brief-side">
                  <div className="brief-action-card">
                    <p className="brief-side-title">Share with client</p>
                    <p className="brief-side-copy">Send the polished brief and copy the review link to your clipboard.</p>

                    {brief.status !== "CONFIRMED" && (
                      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                        {sent ? (
                          <>
                            <div className="brief-success-strip">
                              <CheckCircle size={16} />
                              Link copied and ready
                            </div>
                            <button className="brief-secondary-btn" onClick={handleSend} disabled={sending}>
                              {sending ? <><span className="spinner" /> Resending...</> : <><Send size={15} /> Resend link</>}
                            </button>
                          </>
                        ) : (
                          <button className="brief-primary-btn" onClick={handleSend} disabled={sending}>
                            {sending ? <><span className="spinner" /> Sending...</> : <><Send size={15} /> Send to client</>}
                          </button>
                        )}
                        <button className="brief-secondary-btn" onClick={copyShareLink}>
                          <Copy size={15} /> Copy share link
                        </button>
                      </div>
                    )}

                    {brief.status === "CONFIRMED" && (
                      <div className="brief-success-strip">
                        <CheckCircle size={16} /> Confirmed by client
                      </div>
                    )}

                    {brief.status === "NEEDS_REVISION" && (
                      <button className="brief-secondary-btn" style={{ marginTop: 10 }} onClick={handleRegen} disabled={regen}>
                        {regen ? <><span className="spinner" /> Regenerating...</> : <><Wand2 size={15} /> Regenerate V{(brief.current_version || 1) + 1}</>}
                      </button>
                    )}
                  </div>

                  {brief.versions.length > 1 && (
                    <div className="brief-action-card" style={{ marginTop: 14 }}>
                      <p className="brief-side-title">Versions</p>
                      <p className="brief-side-copy">Review older generated versions before sending.</p>
                      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                        {brief.versions.map((version, i) => (
                          <button
                            key={version.version_number || i}
                            onClick={() => setActiveV(i)}
                            className={i === activeV ? "brief-primary-btn" : "brief-secondary-btn"}
                            style={{ width: "auto", minHeight: 34, padding: "0 12px", animation: "none" }}
                          >
                            V{version.version_number}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </aside>
              </div>
            </div>
          </main>
        </div>
        <Footer />
      </motion.div>
    </>
  );
}

function BSection({ title, icon, children }) {
  return (
    <div className="brief-section">
      <p className="brief-section-title">
        <span className="brief-section-icon">{icon}</span>
        {title}
      </p>
      {children}
    </div>
  );
}

function BItem({ children, warn }) {
  return (
    <div className="brief-item">
      {warn ? <span className="brief-question-dot">?</span> : <span className="brief-dot" />}
      <span>{children}</span>
    </div>
  );
}

function Tag({ label, value }) {
  return (
    <span className="brief-tag">
      {label}: <strong>{value}</strong>
    </span>
  );
}
