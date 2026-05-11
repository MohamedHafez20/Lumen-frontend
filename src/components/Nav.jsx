import { Link, useNavigate } from 'react-router-dom'
import { Bell, LogOut, Settings, X, ChevronRight } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { useState, useEffect, useRef } from 'react'
import api from '../services/api'
import { io } from 'socket.io-client'

const TYPE_COLOR = {
  BRIEF_CONFIRMED: 'var(--success)',
  BRIEF_REJECTED:  'var(--danger)',
  BRIEF_RESENT:    'var(--info)',
}
const TYPE_ICON = {
  BRIEF_CONFIRMED: '✓',
  BRIEF_REJECTED:  '✕',
  BRIEF_RESENT:    '→',
}

const SOCKET_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000'

export default function Nav() {
  const { user, logout }  = useAuth()
  const { toast }         = useToast()
  const navigate          = useNavigate()
  const [notifs, setNotifs]   = useState([])
  const [open,   setOpen]     = useState(false)
  const panelRef = useRef()

  const unread = notifs.filter(n => !n.is_read).length

  useEffect(() => {
    if (!user) return
    api.get('/notifications').then(r => setNotifs(r.data)).catch(() => {})

    const token  = localStorage.getItem('lumen_token')
    const socket = io(SOCKET_URL, { transports: ['websocket'] })
    socket.on('connect',      () => socket.emit('authenticate', token))
    socket.on('notification', n  => {
      setNotifs(prev => [{ ...n, is_read: false }, ...prev])
      toast(
        n.type === 'BRIEF_CONFIRMED' ? 'success' : n.type === 'BRIEF_REJECTED' ? 'error' : 'info',
        n.title, n.body,
        n.brief_id ? () => navigate(`/briefs/${n.brief_id}`) : null
      )
    })
    return () => socket.disconnect()
  }, [user])

  useEffect(() => {
    function handler(e) {
      if (open && panelRef.current && !panelRef.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [open])

  async function openPanel() {
    setOpen(o => !o)
    if (!open && unread > 0) {
      await api.patch('/notifications/read-all').catch(() => {})
      setNotifs(n => n.map(x => ({ ...x, is_read: true })))
    }
  }

  function handleNotifClick(n) {
    setOpen(false)
    if (n.brief_id) navigate(`/briefs/${n.brief_id}`)
  }

  function handleLogout() { logout(); navigate('/login') }

  return (
    <nav style={{
      height: 58, background: '#fff', borderBottom: '1.5px solid var(--border)',
      display: 'flex', alignItems: 'center', padding: '0 24px',
      justifyContent: 'space-between', position: 'sticky', top: 0, zIndex: 200,
      boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
    }}>
      <Link to="/" style={{ display:'flex', alignItems:'center', gap:10, textDecoration:'none' }}>
        <div style={{
          width: 34, height: 34, background: '#111', color: '#fff',
          borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 18, fontWeight: 900,
        }}>L</div>
        <div>
          <div style={{ fontSize: 16, fontWeight: 800, color: '#111', lineHeight: 1 }}>lumen</div>
          <div style={{ fontSize: 10, color: '#999', lineHeight: 1, marginTop: 2 }}>Turn Chaos into a Brief</div>
        </div>
      </Link>

      {user && (
        <div style={{ display:'flex', alignItems:'center', gap:8 }}>
          {user.role === 'super_admin' && (
            <Link to="/settings/api">
              <button className="btn btn-ghost btn-icon" title="API Settings"><Settings size={17} /></button>
            </Link>
          )}

          <div style={{ position: 'relative' }} ref={panelRef}>
            <button className="btn btn-ghost btn-icon" onClick={openPanel} title="Notifications"
              style={{ position: 'relative' }}>
              <Bell size={17} />
              {unread > 0 && (
                <span style={{
                  position: 'absolute', top: 2, right: 2,
                  background: 'var(--danger)', color: '#fff',
                  borderRadius: 20, minWidth: 17, height: 17,
                  fontSize: 10, fontWeight: 700, lineHeight: '17px',
                  textAlign: 'center', padding: '0 4px',
                  border: '2px solid #fff',
                }}>{unread > 99 ? '99+' : unread}</span>
              )}
            </button>

            {open && (
              <div style={{
                position: 'absolute', right: 0, top: 'calc(100% + 8px)',
                width: 340, background: '#fff', border: '1.5px solid var(--border)',
                borderRadius: 12, boxShadow: '0 8px 32px rgba(0,0,0,0.12)',
                overflow: 'hidden', zIndex: 300,
                animation: 'dropIn 0.2s cubic-bezier(0,0,0.2,1)',
              }}>
                <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'14px 16px', borderBottom:'1px solid var(--border)' }}>
                  <span style={{ fontSize:14, fontWeight:700 }}>Notifications</span>
                  <button style={{ background:'none', border:'none', cursor:'pointer', color:'var(--text3)' }} onClick={() => setOpen(false)}>
                    <X size={15} />
                  </button>
                </div>

                <div style={{ maxHeight: 380, overflowY: 'auto' }}>
                  {notifs.length === 0 ? (
                    <div style={{ textAlign:'center', padding:'32px 20px', color:'var(--text3)', fontSize:13 }}>
                      No notifications yet
                    </div>
                  ) : notifs.slice(0, 20).map(n => (
                    <div key={n._id || n.id}
                      onClick={() => handleNotifClick(n)}
                      style={{
                        display: 'flex', gap: 12, padding: '12px 16px',
                        borderBottom: '1px solid var(--border)',
                        cursor: n.brief_id ? 'pointer' : 'default',
                        background: n.is_read ? '#fff' : '#f8f9ff',
                        transition: 'background 0.1s',
                      }}
                      onMouseEnter={e => e.currentTarget.style.background = '#f4f4f4'}
                      onMouseLeave={e => e.currentTarget.style.background = n.is_read ? '#fff' : '#f8f9ff'}
                    >
                      <div style={{
                        width: 32, height: 32, borderRadius: '50%', flexShrink: 0,
                        background: `${TYPE_COLOR[n.type]}18`,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: 14, color: TYPE_COLOR[n.type], fontWeight: 700,
                      }}>
                        {TYPE_ICON[n.type] || '·'}
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: 13, fontWeight: n.is_read ? 400 : 600, color: '#111', marginBottom: 2 }}>{n.title}</div>
                        <div style={{ fontSize: 12, color: 'var(--text2)', lineHeight: 1.4, marginBottom: 3 }}>{n.body}</div>
                        <div style={{ fontSize: 11, color: 'var(--text3)' }}>
                          {new Date(n.createdAt || n.created_at).toLocaleString('en-GB', { day:'numeric', month:'short', hour:'2-digit', minute:'2-digit' })}
                        </div>
                      </div>
                      {n.brief_id && <ChevronRight size={14} color="var(--text3)" style={{ flexShrink:0, marginTop:8 }} />}
                    </div>
                  ))}
                </div>

                {notifs.length > 0 && (
                  <div style={{ padding:'10px 16px', borderTop:'1px solid var(--border)', textAlign:'center' }}>
                    <button className="btn btn-ghost btn-sm" style={{ fontSize:12 }}
                      onClick={async () => {
                        await api.patch('/notifications/read-all')
                        setNotifs(n => n.map(x => ({...x, is_read:true})))
                        setOpen(false)
                      }}>
                      Mark all as read
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          <span style={{ fontSize:13, color:'var(--text2)', fontWeight:500, padding:'4px 10px', background:'var(--bg2)', borderRadius:20, border:'1px solid var(--border)' }}>
            {user.name}
          </span>

          <button className="btn btn-ghost btn-icon" title="Sign out" onClick={handleLogout}>
            <LogOut size={17} />
          </button>
        </div>
      )}

      <style>{`
        @keyframes dropIn {
          from { transform: translateY(-8px); opacity: 0; }
          to   { transform: translateY(0);    opacity: 1; }
        }
      `}</style>
    </nav>
  )
}
