import { NavLink } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { LayoutDashboard, Users, Settings, FilePlus, Activity } from 'lucide-react'

export default function Sidebar() {
  const { user } = useAuth()
  const isAdmin  = user?.role === 'admin' || user?.role === 'super_admin'

  return (
    <aside style={{
      width: 220, flexShrink: 0,
      borderRight: '1.5px solid var(--border)',
      padding: '20px 10px', background: '#fff',
      display: 'flex', flexDirection: 'column',
    }}>

      {/* Regular user */}
      {user?.role === 'user' && (
        <>
          <SectionLabel>Workspace</SectionLabel>
          <NavLink to="/home"       className={({isActive}) => `sidebar-link ${isActive?'active':''}`}><LayoutDashboard size={15}/> Activity</NavLink>
          <NavLink to="/briefs/new" className={({isActive}) => `sidebar-link ${isActive?'active':''}`}><FilePlus size={15}/> New brief</NavLink>
        </>
      )}

      {/* Admin and super_admin */}
      {isAdmin && (
        <>
          <SectionLabel>Management</SectionLabel>
          <NavLink to="/admin"      className={({isActive}) => `sidebar-link ${isActive?'active':''}`}><Users size={15}/> Users</NavLink>

          <SectionLabel>My briefs</SectionLabel>
          <NavLink to="/activity"   className={({isActive}) => `sidebar-link ${isActive?'active':''}`}><Activity size={15}/> Activity</NavLink>
          <NavLink to="/briefs/new" className={({isActive}) => `sidebar-link ${isActive?'active':''}`}><FilePlus size={15}/> New brief</NavLink>

          {user?.role === 'super_admin' && (
            <>
              <SectionLabel>System</SectionLabel>
              <NavLink to="/settings/api" className={({isActive}) => `sidebar-link ${isActive?'active':''}`}><Settings size={15}/> API settings</NavLink>
            </>
          )}
        </>
      )}
    </aside>
  )
}

function SectionLabel({ children }) {
  return (
    <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--text3)', textTransform: 'uppercase', letterSpacing: '0.08em', padding: '0 10px', marginBottom: 6, marginTop: 16 }}>
      {children}
    </div>
  )
}
