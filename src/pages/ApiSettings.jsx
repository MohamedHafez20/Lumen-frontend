import { useState, useEffect } from 'react'
import Nav from '../components/Nav'
import Sidebar from '../components/Sidebar'
import Footer from '../components/Footer'
import { useToast } from '../context/ToastContext'
import { useAuth } from '../context/AuthContext'
import { useNavigate } from 'react-router-dom'
import api from '../services/api'
import { Key, AlertTriangle, CheckCircle, Eye, EyeOff, Save, Zap } from 'lucide-react'

const MODELS = [
  { id:'groq',   name:'Groq',           use:'Brief generation (V1 + V2)', model:'llama-3.1-8b + llama-3.3-70b', color:'#f97316' },
  { id:'gemini', name:'Google Gemini',  use:'Image & screenshot analysis', model:'gemini-2.5-flash',             color:'#2563eb' },
]

export default function ApiSettings() {
  const { user }    = useAuth()
  const { toast }   = useToast()
  const navigate    = useNavigate()
  const [settings,  setSettings]  = useState({})
  const [forms,     setForms]     = useState({})
  const [show,      setShow]      = useState({})
  const [testing,   setTesting]   = useState({})
  const [testRes,   setTestRes]   = useState({})
  const [saving,    setSaving]    = useState({})

  // Only super_admin can access
  useEffect(() => {
    if (user?.role !== 'super_admin') { navigate('/'); return }
    loadSettings()
  }, [user])

  async function loadSettings() {
    try {
      const r = await api.get('/settings')
      const map = {}
      r.data.forEach(s => { map[s.key] = s })
      setSettings(map)
      // pre-fill forms (without actual key value — server doesn't return it)
      const f = {}
      r.data.forEach(s => {
        f[s.key] = {
          value:  '',  // user must re-enter if they want to change
          expiry: s.expiry ? new Date(s.expiry).toISOString().split('T')[0] : '',
          isPaid: s.isPaid || false,
          model:  s.model || '',
        }
      })
      setForms(f)
    } catch (e) { console.error(e) }
  }

  function setField(modelId, field, val) {
    setForms(f => ({ ...f, [modelId]: { ...(f[modelId]||{}), [field]: val } }))
  }

  async function handleSave(modelId) {
    const f = forms[modelId] || {}
    if (!f.value) { toast('error', 'API key is required to save'); return }
    setSaving(s => ({ ...s, [modelId]: true }))
    try {
      const m = MODELS.find(x => x.id === modelId)
      await api.post('/settings', {
        key:    modelId,
        value:  f.value,
        label:  m.name,
        model:  f.model || m.model,
        expiry: f.expiry || null,
        isPaid: f.isPaid,
      })
      toast('success', `${m.name} key saved`, 'Active immediately — no restart needed')
      setForms(f2 => ({ ...f2, [modelId]: { ...f2[modelId], value: '' } })) // clear after save
      loadSettings()
    } catch (e) {
      toast('error', e.response?.data?.error || 'Failed to save')
    } finally {
      setSaving(s => ({ ...s, [modelId]: false }))
    }
  }

  async function handleTest(modelId) {
    setTesting(t => ({ ...t, [modelId]: true }))
    setTestRes(r => ({ ...r, [modelId]: null }))
    try {
      const r = await api.post(`/settings/${modelId}/test`)
      setTestRes(t => ({ ...t, [modelId]: r.data }))
    } catch (e) {
      setTestRes(t => ({ ...t, [modelId]: { ok: false, message: e.response?.data?.error || 'Request failed' } }))
    } finally {
      setTesting(t => ({ ...t, [modelId]: false }))
    }
  }

  function daysUntil(dateStr) {
    if (!dateStr) return null
    return Math.ceil((new Date(dateStr) - new Date()) / (1000*60*60*24))
  }

  function expiryBadge(dateStr) {
    const days = daysUntil(dateStr)
    if (days === null) return null
    if (days < 0)   return { label:'Expired',           color:'var(--danger)',  bg:'var(--danger-bg)' }
    if (days <= 7)  return { label:`Expires in ${days}d`, color:'var(--warning)', bg:'var(--warning-bg)' }
    if (days <= 30) return { label:`Expires in ${days}d`, color:'var(--info)',    bg:'var(--info-bg)' }
    return               { label:`Expires in ${days}d`, color:'var(--success)', bg:'var(--success-bg)' }
  }

  return (
    <div style={{ display:'flex', flexDirection:'column', minHeight:'100vh' }}>
      <Nav />
      <div className="app-layout" style={{ flex:1 }}>
        <Sidebar />
        <main className="main-content">
          <div className="page-header">
            <h1 className="page-title">API settings</h1>
            <p className="page-subtitle">Manage AI model keys. Changes take effect immediately — no server restart needed.</p>
          </div>

          <div style={{ display:'flex', flexDirection:'column', gap:16 }}>
            {MODELS.map(m => {
              const s    = settings[m.id]
              const f    = forms[m.id] || {}
              const exp  = expiryBadge(s?.expiry)
              const test = testRes[m.id]

              return (
                <div key={m.id} className="card">
                  {/* Header */}
                  <div style={{ display:'flex', alignItems:'flex-start', gap:14, marginBottom:20 }}>
                    <div style={{ width:44, height:44, borderRadius:10, background:`${m.color}12`, border:`1.5px solid ${m.color}30`, display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
                      <Key size={20} color={m.color}/>
                    </div>
                    <div style={{ flex:1 }}>
                      <div style={{ fontSize:16, fontWeight:700, marginBottom:2 }}>{m.name}</div>
                      <div style={{ fontSize:12, color:'var(--text3)', marginBottom:2 }}>Model: {m.model}</div>
                      <div style={{ fontSize:12, color:'var(--text2)' }}>Used for: {m.use}</div>
                    </div>
                    <div style={{ display:'flex', gap:8, alignItems:'center' }}>
                      {s?.has_key !== false && s && <span style={{ fontSize:12, padding:'3px 10px', borderRadius:20, background:'var(--success-bg)', color:'var(--success)', border:'1px solid #86efac', fontWeight:600 }}>Key saved</span>}
                      {s?.isPaid && <span className="badge badge-sent">Paid plan</span>}
                      {exp && <span style={{ fontSize:12, padding:'3px 10px', borderRadius:20, background:exp.bg, color:exp.color, fontWeight:600 }}>{exp.label}</span>}
                    </div>
                  </div>

                  <div className="grid-2" style={{ marginBottom:14 }}>
                    {/* API key input */}
                    <div className="field" style={{ marginBottom:0 }}>
                      <label className="field-label">API key {s ? '(leave blank to keep current)' : '(required)'}</label>
                      <div style={{ position:'relative' }}>
                        <input className="input" type={show[m.id] ? 'text' : 'password'}
                          value={f.value || ''}
                          onChange={e => setField(m.id, 'value', e.target.value)}
                          placeholder={s ? 'Enter new key to update' : 'Paste your API key here'}
                          style={{ paddingRight:40 }} />
                        <button onClick={() => setShow(s2 => ({...s2,[m.id]:!s2[m.id]}))}
                          style={{ position:'absolute', right:10, top:'50%', transform:'translateY(-50%)', background:'none', border:'none', cursor:'pointer', color:'var(--text3)' }}>
                          {show[m.id] ? <EyeOff size={15}/> : <Eye size={15}/>}
                        </button>
                      </div>
                    </div>

                    {/* Expiry date */}
                    <div className="field" style={{ marginBottom:0 }}>
                      <label className="field-label">Expiry date <span style={{ color:'var(--text3)', fontWeight:400 }}>(optional — for alerts)</span></label>
                      <input className="input" type="date" value={f.expiry || ''}
                        onChange={e => setField(m.id, 'expiry', e.target.value)} />
                    </div>

                    {/* Plan type */}
                    <div className="field" style={{ marginBottom:0 }}>
                      <label className="field-label">Plan</label>
                      <select className="input" value={f.isPaid ? 'true' : 'false'}
                        onChange={e => setField(m.id, 'isPaid', e.target.value === 'true')}>
                        <option value="false">Free tier</option>
                        <option value="true">Paid plan</option>
                      </select>
                    </div>

                    {/* Model override */}
                    <div className="field" style={{ marginBottom:0 }}>
                      <label className="field-label">Model override <span style={{ color:'var(--text3)', fontWeight:400 }}>(optional)</span></label>
                      <input className="input" value={f.model || ''}
                        onChange={e => setField(m.id, 'model', e.target.value)}
                        placeholder={m.model} />
                    </div>
                  </div>

                  {/* Actions */}
                  <div style={{ display:'flex', gap:10, alignItems:'center', borderTop:'1px solid var(--border)', paddingTop:14 }}>
                    <button className="btn btn-primary btn-sm" onClick={() => handleSave(m.id)} disabled={saving[m.id]}>
                      {saving[m.id] ? <><span className="spinner"/> Saving...</> : <><Save size={13}/> Save key</>}
                    </button>
                    <button className="btn btn-outline btn-sm" onClick={() => handleTest(m.id)} disabled={testing[m.id]}>
                      {testing[m.id] ? <><span className="spinner"/> Testing...</> : <><Zap size={13}/> Test connection</>}
                    </button>
                    {test && (
                      <div style={{ display:'flex', alignItems:'center', gap:6, fontSize:13 }}>
                        {test.ok
                          ? <><CheckCircle size={14} color="var(--success)"/><span style={{ color:'var(--success)' }}>{test.message}</span></>
                          : <><AlertTriangle size={14} color="var(--danger)"/><span style={{ color:'var(--danger)' }}>{test.message}</span></>
                        }
                      </div>
                    )}
                  </div>
                </div>
              )
            })}
          </div>

          <div className="alert alert-info" style={{ marginTop:24 }}>
            <AlertTriangle size={15}/>
            <div>
              Keys are stored securely in the database and loaded at runtime. Changes take effect on the next AI call with no restart required. The <code style={{ fontFamily:'var(--mono)', fontSize:12 }}>.env</code> file serves as a fallback if no database key is found.
            </div>
          </div>
        </main>
      </div>
      <Footer />
    </div>
  )
}
