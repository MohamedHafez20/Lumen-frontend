import { useEffect, useState, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import Nav from '../components/Nav'
import Sidebar from '../components/Sidebar'
import Footer from '../components/Footer'
import api from '../services/api'
import { useToast } from '../context/ToastContext'
import { ChevronLeft, Send, RefreshCw, CheckCircle, FileText, Paperclip, Clock, Play, Pause, ExternalLink, X } from 'lucide-react'

const STATUS = {
  DRAFT:          { label:'Draft',           badge:'badge-draft',    icon:FileText },
  SENT:           { label:'Awaiting client', badge:'badge-sent',     icon:Clock },
  NEEDS_REVISION: { label:'Needs revision',  badge:'badge-revision', icon:RefreshCw },
  CONFIRMED:      { label:'Confirmed',       badge:'badge-confirmed',icon:CheckCircle },
}

// ── Audio player component ────────────────────────────────────────────────────
function AudioPlayer({ src, filename }) {
  const [playing, setPlaying] = useState(false)
  const [progress, setProgress] = useState(0)
  const audioRef = useRef()

  function toggle() {
    if (playing) { audioRef.current.pause(); setPlaying(false) }
    else { audioRef.current.play(); setPlaying(true) }
  }

  return (
    <div style={{ display:'flex', alignItems:'center', gap:10, padding:'10px 14px', background:'var(--bg2)', borderRadius:8, border:'1px solid var(--border)' }}>
      <audio ref={audioRef} src={src}
        onTimeUpdate={() => setProgress((audioRef.current.currentTime / audioRef.current.duration) * 100 || 0)}
        onEnded={() => { setPlaying(false); setProgress(0) }} />
      <button onClick={toggle} style={{ width:32, height:32, borderRadius:'50%', background:'var(--text)', color:'#fff', border:'none', cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
        {playing ? <Pause size={14} /> : <Play size={14} />}
      </button>
      <div style={{ flex:1, minWidth:0 }}>
        <div style={{ fontSize:12, fontWeight:500, color:'var(--text)', marginBottom:4, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{filename}</div>
        <div style={{ height:4, background:'var(--border)', borderRadius:2, overflow:'hidden' }}>
          <div style={{ width:`${progress}%`, height:'100%', background:'var(--text)', borderRadius:2, transition:'width 0.1s' }} />
        </div>
      </div>
    </div>
  )
}

// ── Image lightbox ────────────────────────────────────────────────────────────
function ImageViewer({ src, filename, onClose }) {
  return (
    <div onClick={onClose} style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.85)', zIndex:500, display:'flex', alignItems:'center', justifyContent:'center', padding:20 }}>
      <button onClick={onClose} style={{ position:'absolute', top:20, right:20, background:'rgba(255,255,255,0.15)', border:'none', borderRadius:'50%', width:36, height:36, cursor:'pointer', color:'#fff', display:'flex', alignItems:'center', justifyContent:'center' }}>
        <X size={18} />
      </button>
      <img src={src} alt={filename} onClick={e => e.stopPropagation()}
        style={{ maxWidth:'90vw', maxHeight:'85vh', borderRadius:8, boxShadow:'0 8px 40px rgba(0,0,0,0.5)' }} />
    </div>
  )
}

// ── Attachment item ───────────────────────────────────────────────────────────
function AttachmentItem({ a }) {
  const [lightbox, setLightbox] = useState(false)
  const url = a.file_url.startsWith('/') ? `http://localhost:3000${a.file_url}` : a.file_url

  if (a.type === 'AUDIO') return <AudioPlayer src={url} filename={a.original_filename} />

  if (a.type === 'IMAGE') return (
    <>
      <div onClick={() => setLightbox(true)} style={{ cursor:'pointer', borderRadius:8, overflow:'hidden', border:'1.5px solid var(--border)', position:'relative', display:'inline-block' }}>
        <img src={url} alt={a.original_filename} style={{ width:'100%', maxWidth:220, height:140, objectFit:'cover', display:'block' }} />
        <div style={{ position:'absolute', inset:0, background:'rgba(0,0,0,0)', transition:'background 0.15s' }}
          onMouseEnter={e => e.currentTarget.style.background='rgba(0,0,0,0.3)'}
          onMouseLeave={e => e.currentTarget.style.background='rgba(0,0,0,0)'} />
        <div style={{ position:'absolute', bottom:6, right:6 }}><ExternalLink size={14} color="#fff" /></div>
      </div>
      {lightbox && <ImageViewer src={url} filename={a.original_filename} onClose={() => setLightbox(false)} />}
    </>
  )

  // Document
  return (
    <a href={url} target="_blank" rel="noopener noreferrer" style={{ textDecoration:'none' }}>
      <div style={{ display:'flex', alignItems:'center', gap:8, padding:'10px 14px', background:'var(--bg2)', borderRadius:8, border:'1px solid var(--border)', cursor:'pointer' }}
        onMouseEnter={e => e.currentTarget.style.background='var(--bg3)'}
        onMouseLeave={e => e.currentTarget.style.background='var(--bg2)'}>
        <FileText size={18} color="var(--text2)" />
        <span style={{ fontSize:13, color:'var(--text)', fontWeight:500, flex:1, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{a.original_filename}</span>
        <ExternalLink size={13} color="var(--text3)" />
      </div>
    </a>
  )
}

// ── Main page ─────────────────────────────────────────────────────────────────
export default function BriefDetail() {
  const { id }    = useParams()
  const navigate  = useNavigate()
  const { toast } = useToast()
  const [brief,   setBrief]   = useState(null)
  const [loading, setLoading] = useState(true)
  const [activeV, setActiveV] = useState(0)
  const [sending, setSending] = useState(false)
  const [regen,   setRegen]   = useState(false)
  const [sent,    setSent]    = useState(false)

  useEffect(() => {
    api.get(`/briefs/${id}`)
      .then(r => { setBrief(r.data); setActiveV(r.data.versions.length - 1); if (r.data.status === 'SENT') setSent(true) })
      .catch(() => navigate('/home'))
      .finally(() => setLoading(false))
  }, [id])

  async function handleSend() {
    setSending(true)
    try {
      await api.post(`/briefs/${id}/resend`)
      const link = `${window.location.origin}/p/${brief.share_token}`
      await navigator.clipboard.writeText(link)
      setSent(true)
      const r = await api.get(`/briefs/${id}`)
      setBrief(r.data)
      toast('success', 'Sent & link copied!', 'Share link is ready in your clipboard')
    } catch { toast('error', 'Failed to send') }
    finally { setSending(false) }
  }

  async function handleRegen() {
    setRegen(true)
    try {
      await api.post(`/briefs/${id}/regenerate`)
      const r = await api.get(`/briefs/${id}`)
      setBrief(r.data); setActiveV(r.data.versions.length - 1); setSent(false)
      toast('success', `V${r.data.current_version} generated`)
    } catch { toast('error', 'Regeneration failed') }
    finally { setRegen(false) }
  }

  if (loading) return (
    <div style={{ display:'flex', flexDirection:'column', minHeight:'100vh' }}>
      <Nav /><div className="app-layout" style={{ flex:1 }}><Sidebar />
        <main className="main-content" style={{ display:'flex', alignItems:'center', justifyContent:'center' }}>
          <span className="spinner spinner-lg" />
        </main>
      </div>
    </div>
  )

  if (!brief) return null
  const v  = brief.versions[activeV]
  const st = STATUS[brief.status] || STATUS.DRAFT

  return (
    <div style={{ display:'flex', flexDirection:'column', minHeight:'100vh' }}>
      <Nav />
      <div className="app-layout" style={{ flex:1 }}>
        <Sidebar />
        <main className="main-content">
          <div style={{ maxWidth:720 }}>
            {/* Header */}
            <div style={{ display:'flex', alignItems:'center', gap:12, marginBottom:24 }}>
              <button className="btn btn-ghost btn-sm" onClick={() => navigate('/home')}><ChevronLeft size={15}/> Back</button>
              <div style={{ flex:1 }}>
                <div style={{ display:'flex', alignItems:'center', gap:10 }}>
                  <h1 className="page-title">{brief.client_name}</h1>
                  <span className={`badge ${st.badge}`}><st.icon size={10}/> {st.label}</span>
                </div>
                <p className="page-subtitle">Created {new Date(brief.createdAt).toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'})}</p>
              </div>
            </div>

            {/* Version tabs */}
            {brief.versions.length > 1 && (
              <div style={{ display:'flex', gap:6, marginBottom:20 }}>
                {brief.versions.map((_, i) => (
                  <button key={i} onClick={() => setActiveV(i)}
                    className={`btn btn-sm ${i===activeV?'btn-primary':'btn-outline'}`}>
                    V{brief.versions[i].version_number}
                  </button>
                ))}
              </div>
            )}

            {/* Brief content */}
            <div className="card" style={{ marginBottom:16 }}>
              {v?.project_title && <h2 style={{ fontSize:18, fontWeight:700, marginBottom:14 }}>{v.project_title}</h2>}
              {(v?.estimated_complexity || v?.suggested_timeline) && (
                <div style={{ display:'flex', gap:8, marginBottom:18, flexWrap:'wrap' }}>
                  {v.estimated_complexity && <Tag label="Complexity" value={v.estimated_complexity}/>}
                  {v.suggested_timeline   && <Tag label="Timeline"   value={v.suggested_timeline}/>}
                </div>
              )}

              <BSection title="Summary">
                <p style={{ fontSize:14, lineHeight:1.75, color:'var(--text)' }}>{v?.summary}</p>
              </BSection>
              {(v?.goals||[]).length>0 && (
                <BSection title="Goals">
                  {v.goals.map((g,i) => <BItem key={i}>{g}</BItem>)}
                </BSection>
              )}
              {(v?.ambiguities||[]).length>0 && (
                <BSection title="Ambiguities">
                  {v.ambiguities.map((a,i) => <BItem key={i} warn>{a}</BItem>)}
                </BSection>
              )}
              {(v?.follow_up_questions||[]).length>0 && (
                <BSection title="Follow-up questions">
                  <ol style={{ paddingLeft:18 }}>
                    {v.follow_up_questions.map((q,i) => <li key={i} style={{ fontSize:13, marginBottom:7, lineHeight:1.6 }}>{q}</li>)}
                  </ol>
                </BSection>
              )}
              {v?.client_feedback && Object.values(v.client_feedback).some(Boolean) && (
                <div style={{ background:'var(--warning-bg)', border:'1px solid #fde68a', borderRadius:8, padding:16, marginTop:4 }}>
                  <p style={{ fontSize:12, fontWeight:700, color:'var(--warning)', marginBottom:10, textTransform:'uppercase', letterSpacing:'0.05em' }}>Client feedback</p>
                  {Object.entries(v.client_feedback).filter(([,val])=>val).map(([k,val])=>(
                    <div key={k} style={{ marginBottom:10 }}>
                      <p style={{ fontSize:11, color:'var(--warning)', textTransform:'uppercase', letterSpacing:'0.04em', marginBottom:3 }}>{k}</p>
                      <p style={{ fontSize:13 }}>{val}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Send button — shows Sent state after clicking */}
            {brief.status !== 'CONFIRMED' && (
              <div style={{ marginBottom:12 }}>
                {sent ? (
                  <div style={{ display:'flex', alignItems:'center', gap:10, padding:'12px 16px', background:'var(--success-bg)', border:'1.5px solid #86efac', borderRadius:8 }}>
                    <CheckCircle size={16} color="var(--success)" />
                    <span style={{ fontSize:13, fontWeight:500, color:'var(--success)', flex:1 }}>Sent — share link copied to clipboard</span>
                    <button className="btn btn-outline btn-sm" onClick={handleSend} disabled={sending}>Resend</button>
                  </div>
                ) : (
                  <button className="btn btn-primary btn-full btn-lg" onClick={handleSend} disabled={sending}>
                    {sending ? <><span className="spinner"/> Sending...</> : <><Send size={15}/> Send to client</>}
                  </button>
                )}
              </div>
            )}

            {brief.status === 'NEEDS_REVISION' && (
              <button className="btn btn-outline btn-full" style={{ marginBottom:12 }} onClick={handleRegen} disabled={regen}>
                {regen ? <><span className="spinner"/> Regenerating...</> : <><RefreshCw size={15}/> Regenerate V{(brief.current_version||1)+1} with AI</>}
              </button>
            )}

            {brief.status === 'CONFIRMED' && (
              <div className="alert alert-success" style={{ marginBottom:12 }}>
                <CheckCircle size={15}/> Brief confirmed by client — locked and ready
              </div>
            )}

            {/* Attachments with real playback/view */}
            {(brief.attachments||[]).length > 0 && (
              <div className="card" style={{ marginTop:4 }}>
                <div style={{ display:'flex', alignItems:'center', gap:7, marginBottom:14 }}>
                  <Paperclip size={14} color="var(--text3)"/>
                  <p style={{ fontSize:12, fontWeight:700, color:'var(--text3)', textTransform:'uppercase', letterSpacing:'0.05em' }}>
                    Original attachments
                  </p>
                </div>
                <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
                  {brief.attachments.map((a,i) => <AttachmentItem key={i} a={a}/>)}
                </div>
                {brief.raw_text_input && (
                  <div style={{ marginTop:14, borderTop:'1px solid var(--border)', paddingTop:14 }}>
                    <p style={{ fontSize:12, fontWeight:700, color:'var(--text3)', textTransform:'uppercase', letterSpacing:'0.05em', marginBottom:8 }}>Original text input</p>
                    <div style={{ background:'var(--bg2)', border:'1px solid var(--border)', borderRadius:8, padding:'12px 14px', fontSize:13, color:'var(--text2)', lineHeight:1.7, whiteSpace:'pre-wrap', maxHeight:200, overflowY:'auto' }}>
                      {brief.raw_text_input}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </main>
      </div>
      <Footer />
    </div>
  )
}

function BSection({ title, children }) {
  return (
    <div style={{ marginBottom:20, paddingBottom:20, borderBottom:'1px solid var(--border)' }}>
      <p style={{ fontSize:11, fontWeight:700, color:'var(--text3)', textTransform:'uppercase', letterSpacing:'0.07em', marginBottom:10 }}>{title}</p>
      {children}
    </div>
  )
}

function BItem({ children, warn }) {
  return (
    <div style={{ display:'flex', gap:8, marginBottom:7, fontSize:13, alignItems:'flex-start' }}>
      <span style={{ color: warn ? 'var(--warning)' : 'var(--text)', fontWeight:700, flexShrink:0 }}>{warn ? '?' : '·'}</span>
      <span style={{ lineHeight:1.6 }}>{children}</span>
    </div>
  )
}

function Tag({ label, value }) {
  return (
    <span style={{ fontSize:12, padding:'4px 12px', background:'var(--bg2)', border:'1px solid var(--border)', borderRadius:20, color:'var(--text2)' }}>
      {label}: <strong style={{ color:'var(--text)' }}>{value}</strong>
    </span>
  )
}
