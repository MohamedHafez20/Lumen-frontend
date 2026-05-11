import { useEffect, useState, useMemo } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import Nav from '../components/Nav'
import Sidebar from '../components/Sidebar'
import Footer from '../components/Footer'
import api from '../services/api'
import { useToast } from '../context/ToastContext'
import { FilePlus, FileText, Clock, CheckCircle, RefreshCw, Search, Copy, Check, X, Calendar } from 'lucide-react'

const STATUS_MAP = {
  DRAFT:          { label: 'Draft',           badge: 'badge-draft',    icon: FileText,    color: 'var(--text3)' },
  SENT:           { label: 'Awaiting client', badge: 'badge-sent',     icon: Clock,       color: 'var(--info)' },
  NEEDS_REVISION: { label: 'Resent',          badge: 'badge-revision', icon: RefreshCw,   color: 'var(--warning)' },
  CONFIRMED:      { label: 'Confirmed',       badge: 'badge-confirmed',icon: CheckCircle, color: 'var(--success)' },
}

function CopyBtn({ token }) {
  const [copied, setCopied] = useState(false)
  function copy(e) {
    e.stopPropagation()
    navigator.clipboard.writeText(`${window.location.origin}/p/${token}`)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }
  return (
    <button onClick={copy} className="btn btn-ghost btn-sm btn-icon" title="Copy share link"
      style={{ opacity: copied ? 1 : 0.6 }}>
      {copied ? <Check size={13} color="var(--success)" /> : <Copy size={13} />}
    </button>
  )
}

export default function UserHome() {
  const navigate   = useNavigate()
  const { toast }  = useToast()
  const [briefs,   setBriefs]   = useState([])
  const [loading,  setLoading]  = useState(true)
  const [active,   setActive]   = useState('all')
  const [search,   setSearch]   = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo,   setDateTo]   = useState('')
  const [showFilters, setShowFilters] = useState(false)

  useEffect(() => {
    api.get('/briefs').then(r => setBriefs(r.data)).catch(console.error).finally(() => setLoading(false))
  }, [])

  const categories = [
    { key: 'all',            label: 'All',             icon: FileText,    statuses: null },
    { key: 'DRAFT',          label: 'Drafts',          icon: FileText,    statuses: ['DRAFT'] },
    { key: 'SENT',           label: 'Awaiting',        icon: Clock,       statuses: ['SENT'] },
    { key: 'NEEDS_REVISION', label: 'Resent',          icon: RefreshCw,   statuses: ['NEEDS_REVISION'] },
    { key: 'CONFIRMED',      label: 'Confirmed',       icon: CheckCircle, statuses: ['CONFIRMED'] },
  ]

  const filtered = useMemo(() => {
    let list = active === 'all' ? briefs : briefs.filter(b => b.status === active)

    if (search.trim()) {
      const q = search.trim().toLowerCase()
      list = list.filter(b => b.client_name.toLowerCase().includes(q))
    }

    if (dateFrom) {
      list = list.filter(b => new Date(b.createdAt) >= new Date(dateFrom))
    }

    if (dateTo) {
      const end = new Date(dateTo)
      end.setHours(23, 59, 59, 999)
      list = list.filter(b => new Date(b.createdAt) <= end)
    }

    return list
  }, [briefs, active, search, dateFrom, dateTo])

  const count = key => {
    let list = key === 'all' ? briefs : briefs.filter(b => b.status === key)
    if (search.trim()) list = list.filter(b => b.client_name.toLowerCase().includes(search.trim().toLowerCase()))
    return list.length
  }

  const hasFilters = search || dateFrom || dateTo

  function clearFilters() {
    setSearch(''); setDateFrom(''); setDateTo('')
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <Nav />
      <div className="app-layout" style={{ flex: 1 }}>
        <Sidebar />
        <main className="main-content">

          {/* Header */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
            <div>
              <h1 className="page-title">Activity</h1>
              <p className="page-subtitle">All your project briefs in one place</p>
            </div>
            <Link to="/briefs/new">
              <button className="btn btn-primary"><FilePlus size={15} /> New brief</button>
            </Link>
          </div>

          {/* Search + filter bar */}
          <div style={{ marginBottom: 20 }}>
            <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
              <div style={{ position: 'relative', flex: 1, maxWidth: 360 }}>
                <Search size={14} style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', color: 'var(--text3)', pointerEvents: 'none' }} />
                <input
                  className="input"
                  style={{ paddingLeft: 34, paddingRight: search ? 32 : 12 }}
                  placeholder="Search by client name..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                />
                {search && (
                  <button onClick={() => setSearch('')} style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text3)', display: 'flex' }}>
                    <X size={13} />
                  </button>
                )}
              </div>

              <button className="btn btn-outline btn-sm"
                onClick={() => setShowFilters(f => !f)}
                style={{ gap: 6, background: showFilters ? 'var(--text)' : undefined, color: showFilters ? '#fff' : undefined, borderColor: showFilters ? 'var(--text)' : undefined }}>
                <Calendar size={13} /> Date range
                {(dateFrom || dateTo) && <span style={{ background: 'var(--danger)', color: '#fff', borderRadius: '50%', width: 6, height: 6, flexShrink: 0 }} />}
              </button>

              {hasFilters && (
                <button className="btn btn-ghost btn-sm" onClick={clearFilters} style={{ color: 'var(--danger)' }}>
                  Clear filters
                </button>
              )}
            </div>

            {/* Date range panel */}
            {showFilters && (
              <div style={{ display: 'flex', gap: 12, marginTop: 12, padding: '14px 16px', background: 'var(--bg2)', border: '1.5px solid var(--border)', borderRadius: 8, alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
                  <label style={{ color: 'var(--text2)', fontWeight: 500, whiteSpace: 'nowrap' }}>From</label>
                  <input type="date" className="input" style={{ width: 160 }} value={dateFrom} onChange={e => setDateFrom(e.target.value)} />
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
                  <label style={{ color: 'var(--text2)', fontWeight: 500, whiteSpace: 'nowrap' }}>To</label>
                  <input type="date" className="input" style={{ width: 160 }} value={dateTo} onChange={e => setDateTo(e.target.value)} />
                </div>
                {(dateFrom || dateTo) && (
                  <button className="btn btn-ghost btn-sm" onClick={() => { setDateFrom(''); setDateTo('') }}>Clear dates</button>
                )}
              </div>
            )}
          </div>

          {/* Category tabs */}
          <div style={{ display: 'flex', gap: 8, marginBottom: 24, flexWrap: 'wrap' }}>
            {categories.map(cat => {
              const n = count(cat.key)
              const isActive = active === cat.key
              return (
                <button key={cat.key} onClick={() => setActive(cat.key)} style={{
                  display: 'flex', alignItems: 'center', gap: 7, padding: '8px 16px',
                  borderRadius: 8, border: '1.5px solid', cursor: 'pointer',
                  fontFamily: 'inherit', fontSize: 13, fontWeight: isActive ? 600 : 400,
                  transition: 'all 0.15s',
                  background: isActive ? 'var(--text)' : 'var(--bg)',
                  borderColor: isActive ? 'var(--text)' : 'var(--border)',
                  color: isActive ? '#fff' : 'var(--text2)',
                }}>
                  <cat.icon size={14} />
                  {cat.label}
                  <span style={{
                    background: isActive ? 'rgba(255,255,255,0.2)' : 'var(--bg2)',
                    color: isActive ? '#fff' : 'var(--text3)',
                    borderRadius: 20, padding: '1px 7px', fontSize: 11, fontWeight: 600,
                  }}>{n}</span>
                </button>
              )
            })}
          </div>

          {/* Results */}
          {loading ? (
            <div style={{ textAlign: 'center', padding: 60 }}><span className="spinner spinner-lg" /></div>
          ) : filtered.length === 0 ? (
            <div className="card">
              <div className="empty-state">
                <div className="empty-icon"><FileText size={24} /></div>
                <p className="empty-title">{hasFilters ? 'No results found' : 'No briefs here'}</p>
                <p className="empty-sub">
                  {hasFilters
                    ? 'Try adjusting your search or date range.'
                    : active === 'all' ? 'Create your first brief to get started.' : `No ${categories.find(c=>c.key===active)?.label.toLowerCase()} briefs.`}
                </p>
                {hasFilters && <button className="btn btn-outline" onClick={clearFilters}>Clear filters</button>}
                {!hasFilters && active === 'all' && (
                  <Link to="/briefs/new"><button className="btn btn-primary" style={{ marginTop: 8 }}><FilePlus size={15} /> New brief</button></Link>
                )}
              </div>
            </div>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Client</th>
                    <th>Status</th>
                    <th>Version</th>
                    <th>Created</th>
                    <th>Confirmed</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map(b => {
                    const s = STATUS_MAP[b.status] || STATUS_MAP.DRAFT
                    return (
                      <tr key={b._id} onClick={() => navigate(`/briefs/${b._id}`)}>
                        <td className="primary">{b.client_name}</td>
                        <td>
                          <span className={`badge ${s.badge}`}>
                            <s.icon size={10} /> {s.label}
                          </span>
                        </td>
                        <td><span className="mono">V{b.current_version}</span></td>
                        <td className="muted text-sm">
                          {new Date(b.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                        </td>
                        <td className="text-sm" style={{ color: b.confirmed_at ? 'var(--success)' : 'var(--text3)' }}>
                          {b.confirmed_at
                            ? new Date(b.confirmed_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
                            : '—'}
                        </td>
                        <td style={{ textAlign: 'right' }} onClick={e => e.stopPropagation()}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 4, justifyContent: 'flex-end' }}>
                            <CopyBtn token={b.share_token} />
                            <span style={{ fontSize: 18, color: 'var(--text3)', cursor: 'pointer' }}
                              onClick={() => navigate(`/briefs/${b._id}`)}>›</span>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </main>
      </div>
      <Footer />
    </div>
  )
}
