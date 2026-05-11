import { useEffect, useState, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import Nav from '../components/Nav'
import Sidebar from '../components/Sidebar'
import Footer from '../components/Footer'
import api from '../services/api'
import { ChevronLeft, FileText, Clock, CheckCircle, RefreshCw, Paperclip, Play, Pause, ExternalLink, X, Copy } from 'lucide-react'
import { useToast } from '../context/ToastContext'

const STATUS = {
  DRAFT:          { label: 'Draft',           badge: 'badge-draft',    icon: FileText },
  SENT:           { label: 'Awaiting client', badge: 'badge-sent',     icon: Clock },
  NEEDS_REVISION: { label: 'Needs revision',  badge: 'badge-revision', icon: RefreshCw },
  CONFIRMED:      { label: 'Confirmed',       badge: 'badge-confirmed',icon: CheckCircle },
}

const PAGE = 5

// ── Reusable audio player ─────────────────────────────────────────────────────
function AudioPlayer({ src, filename }) {
  const [playing,  setPlaying]  = useState(false)
  const [progress, setProgress] = useState(0)
  const ref = useRef()
  function toggle() {
    if (playing) { ref.current.pause(); setPlaying(false) }
    else         { ref.current.play();  setPlaying(true) }
  }
  return (
    <div style={{ display:'flex', alignItems:'center', gap:10, padding:'10px 14px', background:'var(--bg2)', borderRadius:8, border:'1px solid var(--border)' }}>
      <audio ref={ref} src={src}
        onTimeUpdate={() => setProgress((ref.current.currentTime / ref.current.duration)*100||0)}
        onEnded={() => { setPlaying(false); setProgress(0) }} />
      <button onClick={toggle} style={{ width:32, height:32, borderRadius:'50%', background:'var(--text)', color:'#fff', border:'none', cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
        {playing ? <Pause size={14}/> : <Play size={14}/>}
      </button>
      <div style={{ flex:1, minWidth:0 }}>
        <div style={{ fontSize:12, fontWeight:500, color:'var(--text)', marginBottom:4, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{filename}</div>
        <div style={{ height:4, background:'var(--border)', borderRadius:2 }}>
          <div style={{ width:`${progress}%`, height:'100%', background:'var(--text)', borderRadius:2, transition:'width 0.1s' }}/>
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
        <X size={18}/>
      </button>
      <img src={src} alt={filename} onClick={e=>e.stopPropagation()}
        style={{ maxWidth:'90vw', maxHeight:'85vh', borderRadius:8, boxShadow:'0 8px 40px rgba(0,0,0,0.5)' }}/>
    </div>
  )
}

function AttachmentItem({ a }) {
  const [lightbox, setLightbox] = useState(false)
  const url = a.file_url.startsWith('/') ? `http://localhost:3000${a.file_url}` : a.file_url
  if (a.type === 'AUDIO') return <AudioPlayer src={url} filename={a.original_filename}/>
  if (a.type === 'IMAGE') return (
    <>
      <div onClick={() => setLightbox(true)} style={{ cursor:'pointer', borderRadius:8, overflow:'hidden', border:'1.5px solid var(--border)', position:'relative', display:'inline-block' }}>
        <img src={url} alt={a.original_filename} style={{ width:'100%', maxWidth:220, height:140, objectFit:'cover', display:'block' }}/>
        <div style={{ position:'absolute', bottom:6, right:6 }}><ExternalLink size={14} color="#fff"/></div>
      </div>
      {lightbox && <ImageViewer src={url} filename={a.original_filename} onClose={() => setLightbox(false)}/>}
    </>
  )
  return (
    <a href={url} target="_blank" rel="noopener noreferrer" style={{ textDecoration:'none' }}>
      <div style={{ display:'flex', alignItems:'center', gap:8, padding:'10px 14px', background:'var(--bg2)', borderRadius:8, border:'1px solid var(--border)', cursor:'pointer' }}>
        <FileText size={18} color="var(--text2)"/>
        <span style={{ fontSize:13, color:'var(--text)', fontWeight:500, flex:1, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{a.original_filename}</span>
        <ExternalLink size={13} color="var(--text3)"/>
      </div>
    </a>
  )
}

// ── Brief detail panel (inline, for admin view) ───────────────────────────────
function BriefPanel({ brief, onBack }) {
  const { toast }  = useToast()
  const [activeV, setActiveV] = useState((brief.versions?.length||1) - 1)
  const v  = brief.versions?.[activeV]
  const st = STATUS[brief.status] || STATUS.DRAFT

  function copyLink() {
    navigator.clipboard.writeText(`${window.location.origin}/p/${brief.share_token}`)
    toast('info', 'Share link copied')
  }

  return (
    <div>
      <div style={{ display:'flex', alignItems:'center', gap:12, marginBottom:24 }}>
        <button className="btn btn-ghost btn-sm" onClick={onBack}><ChevronLeft size={15}/> Back to briefs</button>
        <div style={{ flex:1 }}>
          <div style={{ display:'flex', alignItems:'center', gap:10 }}>
            <h2 style={{ fontSize:20, fontWeight:700 }}>{brief.client_name}</h2>
            <span className={`badge ${st.badge}`}><st.icon size={10}/> {st.label}</span>
          </div>
          <p style={{ fontSize:12, color:'var(--text3)', marginTop:2 }}>
            Created {new Date(brief.createdAt).toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'})}
            {brief.confirmed_at && ` · Confirmed ${new Date(brief.confirmed_at).toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'})}`}
          </p>
        </div>
        <button className="btn btn-outline btn-sm" onClick={copyLink}><Copy size={13}/> Copy share link</button>
      </div>

      {/* Version tabs */}
      {(brief.versions||[]).length > 1 && (
        <div style={{ display:'flex', gap:6, marginBottom:20 }}>
          {brief.versions.map((_,i) => (
            <button key={i} onClick={() => setActiveV(i)}
              className={`btn btn-sm ${i===activeV?'btn-primary':'btn-outline'}`}>
              V{brief.versions[i].version_number}
            </button>
          ))}
        </div>
      )}

      {/* Brief content */}
      <div className="card" style={{ marginBottom:16 }}>
        {v?.project_title && <h3 style={{ fontSize:17, fontWeight:700, marginBottom:14 }}>{v.project_title}</h3>}
        {(v?.estimated_complexity || v?.suggested_timeline) && (
          <div style={{ display:'flex', gap:8, marginBottom:18 }}>
            {v.estimated_complexity && <span style={{ fontSize:12, padding:'3px 10px', background:'var(--bg2)', border:'1px solid var(--border)', borderRadius:20 }}>Complexity: <strong>{v.estimated_complexity}</strong></span>}
            {v.suggested_timeline   && <span style={{ fontSize:12, padding:'3px 10px', background:'var(--bg2)', border:'1px solid var(--border)', borderRadius:20 }}>Timeline: <strong>{v.suggested_timeline}</strong></span>}
          </div>
        )}

        {[
          ['Summary',             v?.summary ? <p style={{ fontSize:14, lineHeight:1.75 }}>{v.summary}</p> : null],
          ['Goals',               (v?.goals||[]).map((g,i) => <div key={i} style={{ display:'flex', gap:8, marginBottom:6, fontSize:13 }}><span style={{ fontWeight:700 }}>·</span>{g}</div>)],
          ['Ambiguities',         (v?.ambiguities||[]).map((a,i) => <div key={i} style={{ display:'flex', gap:8, marginBottom:6, fontSize:13 }}><span style={{ color:'var(--warning)', fontWeight:700 }}>?</span>{a}</div>)],
          ['Follow-up questions', (v?.follow_up_questions||[]).length ? <ol style={{ paddingLeft:18 }}>{v.follow_up_questions.map((q,i)=><li key={i} style={{ fontSize:13, marginBottom:6, lineHeight:1.6 }}>{q}</li>)}</ol> : null],
        ].map(([title, content]) => content && (
          <div key={title} style={{ marginBottom:18, paddingBottom:18, borderBottom:'1px solid var(--border)' }}>
            <p style={{ fontSize:11, fontWeight:700, color:'var(--text3)', textTransform:'uppercase', letterSpacing:'0.07em', marginBottom:10 }}>{title}</p>
            {content}
          </div>
        ))}

        {v?.client_feedback && Object.values(v.client_feedback).some(Boolean) && (
          <div style={{ background:'var(--warning-bg)', border:'1px solid #fde68a', borderRadius:8, padding:14 }}>
            <p style={{ fontSize:12, fontWeight:700, color:'var(--warning)', marginBottom:10, textTransform:'uppercase', letterSpacing:'0.05em' }}>Client feedback</p>
            {Object.entries(v.client_feedback).filter(([,val])=>val).map(([k,val])=>(
              <div key={k} style={{ marginBottom:8 }}>
                <p style={{ fontSize:11, color:'var(--warning)', textTransform:'uppercase', marginBottom:2 }}>{k}</p>
                <p style={{ fontSize:13 }}>{val}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Attachments */}
      {(brief.attachments||[]).length > 0 && (
        <div className="card">
          <div style={{ display:'flex', alignItems:'center', gap:7, marginBottom:14 }}>
            <Paperclip size={14} color="var(--text3)"/>
            <p style={{ fontSize:12, fontWeight:700, color:'var(--text3)', textTransform:'uppercase', letterSpacing:'0.05em' }}>Original attachments</p>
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
  )
}

// ── Main page ─────────────────────────────────────────────────────────────────
export default function UserBriefs() {
  const { id }    = useParams()
  const navigate  = useNavigate()
  const { toast } = useToast()
  const [targetUser, setTargetUser] = useState(null)
  const [briefs,     setBriefs]     = useState([])
  const [loading,    setLoading]    = useState(true)
  const [page,       setPage]       = useState(1)
  const [selected,   setSelected]   = useState(null) // full brief object when drill-in
  const [loadingBrief, setLoadingBrief] = useState(false)
  const PAGE_SIZE = 5

  useEffect(() => {
    Promise.all([
      api.get(`/admin/users/${id}/briefs`),
      api.get('/admin/users'),
    ]).then(([b, u]) => {
      const data = b.data
      setBriefs(data.briefs || data)
      setTargetUser(u.data.find(x => x._id === id))
    }).catch(console.error).finally(() => setLoading(false))
  }, [id])

  async function openBrief(briefId) {
    setLoadingBrief(true)
    try {
      // fetch full brief detail via admin endpoint
      const r = await api.get(`/admin/briefs/${briefId}`)
      setSelected(r.data)
    } catch {
      // fallback: try user brief endpoint if admin endpoint not available
      try {
        const r = await api.get(`/briefs/${briefId}`)
        setSelected(r.data)
      } catch {
        toast('error', 'Could not load brief details')
      }
    } finally { setLoadingBrief(false) }
  }

  const visible = briefs.slice(0, page * PAGE_SIZE)
  const hasMore = visible.length < briefs.length

  if (loading) return (
    <div style={{ display:'flex', flexDirection:'column', minHeight:'100vh' }}>
      <Nav/><div className="app-layout" style={{ flex:1 }}><Sidebar/>
        <main className="main-content" style={{ display:'flex', alignItems:'center', justifyContent:'center' }}>
          <span className="spinner spinner-lg"/>
        </main>
      </div>
    </div>
  )

  return (
    <div style={{ display:'flex', flexDirection:'column', minHeight:'100vh' }}>
      <Nav/>
      <div className="app-layout" style={{ flex:1 }}>
        <Sidebar/>
        <main className="main-content">
          {selected ? (
            <BriefPanel brief={selected} onBack={() => setSelected(null)}/>
          ) : (
            <>
              <div style={{ display:'flex', alignItems:'center', gap:12, marginBottom:28 }}>
                <button className="btn btn-ghost btn-sm" onClick={() => navigate('/admin')}>
                  <ChevronLeft size={15}/> Back to team
                </button>
                <div>
                  <h1 className="page-title">{targetUser?.name || 'User'}'s briefs</h1>
                  <p className="page-subtitle">{targetUser?.email} · {briefs.length} brief{briefs.length!==1?'s':''} total</p>
                </div>
              </div>

              {loadingBrief && (
                <div style={{ textAlign:'center', padding:40 }}><span className="spinner spinner-lg"/></div>
              )}

              {!loadingBrief && briefs.length === 0 ? (
                <div className="card">
                  <div className="empty-state">
                    <div className="empty-icon"><FileText size={24}/></div>
                    <p className="empty-title">No briefs yet</p>
                    <p className="empty-sub">This user hasn't created any briefs.</p>
                  </div>
                </div>
              ) : !loadingBrief && (
                <>
                  <div className="table-wrap">
                    <table className="table">
                      <thead><tr><th>Client</th><th>Status</th><th>Version</th><th>Created</th><th></th></tr></thead>
                      <tbody>
                        {visible.map(b => {
                          const s = STATUS[b.status] || STATUS.DRAFT
                          return (
                            <tr key={b._id} onClick={() => openBrief(b._id)} style={{ cursor:'pointer' }}>
                              <td className="primary">{b.client_name}</td>
                              <td><span className={`badge ${s.badge}`}><s.icon size={10}/> {s.label}</span></td>
                              <td><span className="mono">V{b.current_version}</span></td>
                              <td className="muted text-sm">{new Date(b.createdAt).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'})}</td>
                              <td style={{ textAlign:'right', fontSize:18, color:'var(--text3)' }}>›</td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                  {hasMore && (
                    <div style={{ textAlign:'center', marginTop:16 }}>
                      <button className="btn btn-outline" onClick={() => setPage(p => p+1)}>
                        Load more ({briefs.length - visible.length} remaining)
                      </button>
                    </div>
                  )}
                </>
              )}
            </>
          )}
        </main>
      </div>
      <Footer/>
    </div>
  )
}
