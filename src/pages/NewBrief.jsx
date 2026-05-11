import { useState, useRef, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import Nav from '../components/Nav'
import Sidebar from '../components/Sidebar'
import Footer from '../components/Footer'
import api from '../services/api'
import { Mic, Image, FileText, X, Sparkles, ChevronLeft, AlertCircle } from 'lucide-react'

const ZONE_TYPES = {
  audio:     { label: 'Recordings', icon: Mic,      accept: ['audio/mpeg','audio/mp4','audio/wav','audio/webm','audio/ogg','audio/x-m4a'], ext: 'MP3, M4A, WAV, OGG' },
  images:    { label: 'Images',     icon: Image,    accept: ['image/jpeg','image/png','image/webp','image/gif'],                            ext: 'JPG, PNG, WEBP' },
  documents: { label: 'Docs',       icon: FileText, accept: ['application/pdf','application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document'], ext: 'PDF, DOC, DOCX' },
}

function UploadZone({ zoneKey, files, onAdd, onRemove }) {
  const ref         = useRef()
  const [dragOver,  setDragOver]  = useState(false)
  const [wrongType, setWrongType] = useState(false)
  const { label, icon: Icon, accept, ext } = ZONE_TYPES[zoneKey]

  function isAccepted(file) { return accept.includes(file.type) }

  function handleDrop(e) {
    e.preventDefault()
    setDragOver(false)
    setWrongType(false)
    const dropped = Array.from(e.dataTransfer.files)
    const good    = dropped.filter(isAccepted)
    const bad     = dropped.filter(f => !isAccepted(f))
    if (bad.length > 0 && good.length === 0) {
      setWrongType(true)
      setTimeout(() => setWrongType(false), 2500)
      return
    }
    if (good.length) onAdd(good)
  }

  function handleDragOver(e) {
    e.preventDefault()
    // peek at file types during drag
    const types = Array.from(e.dataTransfer.items || []).map(i => i.type)
    const anyGood = types.some(t => accept.includes(t))
    setDragOver(true)
    if (!anyGood && types.length > 0) setWrongType(true)
    else setWrongType(false)
  }

  function handleDragLeave() { setDragOver(false); setWrongType(false) }

  function handleFileInput(e) {
    const picked = Array.from(e.target.files).filter(isAccepted)
    if (picked.length) onAdd(picked)
    e.target.value = ''
  }

  const borderColor = wrongType ? 'var(--danger)' : dragOver ? 'var(--text)' : files.length ? 'var(--success)' : 'var(--border2)'
  const bg          = wrongType ? 'var(--danger-bg)' : dragOver ? 'var(--bg3)' : files.length ? 'var(--success-bg)' : 'var(--bg)'

  return (
    <div>
      <div
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onClick={() => !wrongType && ref.current.click()}
        style={{
          border: `2px dashed ${borderColor}`, borderRadius: 10,
          padding: '22px 16px', textAlign: 'center', cursor: 'pointer',
          background: bg, transition: 'all 0.15s', minHeight: 110,
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
        }}
      >
        <input ref={ref} type="file" multiple accept={accept.join(',')}
          style={{ display: 'none' }} onChange={handleFileInput} />

        {wrongType ? (
          <>
            <div style={{ width: 36, height: 36, borderRadius: '50%', background: 'var(--danger)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 8 }}>
              <X size={20} color="#fff" />
            </div>
            <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--danger)', marginBottom: 2 }}>Wrong file type</div>
            <div style={{ fontSize: 11, color: 'var(--danger)', opacity: 0.8 }}>This zone only accepts {ext}</div>
          </>
        ) : (
          <>
            <Icon size={26} strokeWidth={1.5} color={files.length ? 'var(--success)' : dragOver ? 'var(--text)' : 'var(--text3)'} style={{ marginBottom: 8 }} />
            <div style={{ fontSize: 13, fontWeight: 600, color: files.length ? 'var(--success)' : 'var(--text)', marginBottom: 3 }}>{label}</div>
            <div style={{ fontSize: 11, color: 'var(--text3)' }}>{dragOver ? 'Drop here' : `Drag & drop or click · ${ext}`}</div>
            {files.length > 0 && (
              <div style={{ fontSize: 12, color: 'var(--success)', fontWeight: 600, marginTop: 5 }}>
                {files.length} file{files.length > 1 ? 's' : ''} ready
              </div>
            )}
          </>
        )}
      </div>

      {/* File chips */}
      {files.length > 0 && (
        <div style={{ marginTop: 8, display: 'flex', flexDirection: 'column', gap: 5 }}>
          {files.map((f, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 10px', background: 'var(--bg2)', borderRadius: 6, border: '1px solid var(--border)' }}>
              <Icon size={13} color="var(--text3)" style={{ flexShrink: 0 }} />
              <span style={{ fontSize: 12, flex: 1, color: 'var(--text2)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{f.name}</span>
              <span style={{ fontSize: 11, color: 'var(--text3)', flexShrink: 0 }}>{(f.size / 1024).toFixed(0)} KB</span>
              <button onClick={e => { e.stopPropagation(); onRemove(zoneKey, i) }}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text3)', padding: 0, flexShrink: 0, display: 'flex' }}>
                <X size={13} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default function NewBrief() {
  const navigate  = useNavigate()
  const [client,  setClient]  = useState('')
  const [text,    setText]    = useState('')
  const [files,   setFiles]   = useState({ audio: [], images: [], documents: [] })
  const [errors,  setErrors]  = useState({})
  const [loading, setLoading] = useState(false)
  const [apiErr,  setApiErr]  = useState('')
  const [step,    setStep]    = useState('input')

  function addFiles(zone, newFiles) {
    setFiles(f => ({ ...f, [zone]: [...f[zone], ...newFiles] }))
  }

  function removeFile(zone, idx) {
    setFiles(f => ({ ...f, [zone]: f[zone].filter((_, i) => i !== idx) }))
  }

  function validate() {
    const e = {}
    if (!client.trim()) e.client = 'Client name is required'
    const hasInput = text.trim() || files.audio.length || files.images.length || files.documents.length
    if (!hasInput) e.input = 'Please provide at least some input — text, a recording, image, or document'
    return e
  }

  async function handleSubmit(ev) {
    ev.preventDefault()
    const e = validate()
    if (Object.keys(e).length) { setErrors(e); return }
    setErrors({}); setApiErr(''); setLoading(true); setStep('generating')
    try {
      const fd = new FormData()
      fd.append('client_name',    client)
      fd.append('raw_text_input', text)
      files.audio.forEach(f     => fd.append('audio',     f))
      files.images.forEach(f    => fd.append('images',    f))
      files.documents.forEach(f => fd.append('documents', f))
      const res = await api.post('/briefs', fd, { headers: { 'Content-Type': 'multipart/form-data' } })
      navigate(`/briefs/${res.data._id}`)
    } catch (err) {
      setApiErr(err.response?.data?.error || 'Something went wrong. Please try again.')
      setStep('input'); setLoading(false)
    }
  }

  if (step === 'generating') return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <Nav />
      <div className="app-layout" style={{ flex: 1 }}>
        <Sidebar />
        <main className="main-content" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ textAlign: 'center', maxWidth: 400 }}>
            <div style={{ width: 64, height: 64, background: 'var(--bg2)', border: '1.5px solid var(--border)', borderRadius: 16, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px' }}>
              <Sparkles size={28} />
            </div>
            <h2 style={{ fontSize: 20, fontWeight: 700, marginBottom: 8 }}>Generating brief</h2>
            <p style={{ color: 'var(--text3)', fontSize: 13, marginBottom: 28 }}>AI is reading everything you submitted and structuring it into a clean project brief.</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {['Reading your input...','Extracting goals and requirements...','Identifying ambiguities...','Structuring the brief...'].map((s, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 16px', background: 'var(--bg2)', borderRadius: 8, border: '1px solid var(--border)' }}>
                  <span className="spinner" />
                  <span style={{ fontSize: 13, color: 'var(--text2)' }}>{s}</span>
                </div>
              ))}
            </div>
          </div>
        </main>
      </div>
    </div>
  )

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <Nav />
      <div className="app-layout" style={{ flex: 1 }}>
        <Sidebar />
        <main className="main-content">
          <div style={{ maxWidth: 700 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 28 }}>
              <button className="btn btn-ghost btn-sm" onClick={() => navigate(-1)}>
                <ChevronLeft size={15} /> Back
              </button>
              <div>
                <h1 className="page-title">New brief</h1>
                <p className="page-subtitle">Paste everything the client sent — the AI handles the rest</p>
              </div>
            </div>

            {apiErr && (
              <div className="alert alert-error" style={{ marginBottom: 20 }}>
                <AlertCircle size={15} /> {apiErr}
              </div>
            )}

            <form onSubmit={handleSubmit}>
              <div className="card" style={{ marginBottom: 16 }}>
                <div className="field" style={{ marginBottom: 0 }}>
                  <label className="field-label">Client name *</label>
                  <input className={`input ${errors.client ? 'error' : ''}`}
                    value={client} onChange={e => setClient(e.target.value)}
                    placeholder="e.g. Nour Store, Mohamed's Agency..." />
                  {errors.client && <p className="field-error">{errors.client}</p>}
                </div>
              </div>

              <div className="card" style={{ marginBottom: 16 }}>
                <label className="field-label">Client messages & notes</label>
                <textarea className="input" style={{ minHeight: 180 }}
                  value={text} onChange={e => setText(e.target.value)}
                  placeholder="Paste everything here — WhatsApp messages, email threads, voice note summaries, random notes. The messier the better." />
                {errors.input && !text.trim() && !files.audio.length && !files.images.length && !files.documents.length && (
                  <p className="field-error">{errors.input}</p>
                )}
              </div>

              <div className="card" style={{ marginBottom: 24 }}>
                <label className="field-label" style={{ marginBottom: 14 }}>
                  Attachments <span style={{ color: 'var(--text3)', fontWeight: 400 }}>— drag & drop or click to browse</span>
                </label>
                <div className="grid-3">
                  {Object.keys(ZONE_TYPES).map(zone => (
                    <UploadZone
                      key={zone}
                      zoneKey={zone}
                      files={files[zone]}
                      onAdd={f => addFiles(zone, f)}
                      onRemove={removeFile}
                    />
                  ))}
                </div>
              </div>

              <button type="submit" className="btn btn-primary btn-full btn-xl" disabled={loading}>
                <Sparkles size={17} /> Generate brief with AI
              </button>
            </form>
          </div>
        </main>
      </div>
      <Footer />
    </div>
  )
}
