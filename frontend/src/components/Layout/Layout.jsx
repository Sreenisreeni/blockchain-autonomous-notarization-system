import React, { useState } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';

const NAV = [
  { to: '/',         icon: '⌂', label: 'Home' },
  { to: '/upload',   icon: '⬆', label: 'Upload Document' },
  { to: '/notarize', icon: '◈', label: 'Notarize' },
  { to: '/verify',   icon: '✦', label: 'Verify Document' },
  { to: '/history',  icon: '⊞', label: 'Tx History' },
];

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [expanded, setExpanded] = useState(false);

  const handleLogout = () => {
    logout();
    toast.success('Logged out successfully');
    navigate('/login');
  };

  return (
    <div style={{ display:'flex', height:'100vh', overflow:'hidden', position:'relative', zIndex:1 }}>

      {/* Sidebar */}
      <nav
        onMouseEnter={() => setExpanded(true)}
        onMouseLeave={() => setExpanded(false)}
        style={{
          width: expanded ? 220 : 72,
          transition: 'width 0.3s ease',
          background: 'rgba(3,7,18,0.95)',
          borderRight: '1px solid rgba(255,255,255,0.06)',
          display: 'flex', flexDirection: 'column',
          alignItems: 'center', padding: '20px 0',
          gap: 8, flexShrink: 0,
          backdropFilter: 'blur(20px)', zIndex: 10,
        }}
      >
        {/* Logo */}
        <div style={{ width:'100%', display:'flex', alignItems:'center', justifyContent:'center',
          padding:'0 0 20px', borderBottom:'1px solid rgba(255,255,255,0.06)',
          marginBottom:12, gap:10, overflow:'hidden' }}>
          <div style={{ width:36, height:36, background:'linear-gradient(135deg,#00d4ff,#7c3aed)',
            borderRadius:8, display:'flex', alignItems:'center', justifyContent:'center',
            fontSize:16, flexShrink:0, boxShadow:'0 0 20px rgba(0,212,255,0.4)' }}>⬡</div>
          {expanded && (
            <span style={{ fontFamily:'Orbitron,sans-serif', fontSize:9, fontWeight:700,
              color:'#00d4ff', whiteSpace:'nowrap', letterSpacing:1 }}>BANS eID</span>
          )}
        </div>

        {/* Nav items */}
        {NAV.map(({ to, icon, label }) => (
          <NavLink key={to} to={to} end={to === '/'}
            style={({ isActive }) => ({
              width: '100%', display:'flex', alignItems:'center',
              justifyContent: expanded ? 'flex-start' : 'center',
              gap: 12, padding: expanded ? '12px 20px' : '12px 0',
              cursor:'pointer', borderRadius:8, textDecoration:'none',
              transition:'all 0.2s', overflow:'hidden',
              color: isActive ? '#00d4ff' : '#475569',
              background: isActive ? 'rgba(0,212,255,0.12)' : 'transparent',
              position:'relative',
            })}>
            {({ isActive }) => (<>
              {isActive && <div style={{ position:'absolute', left:0, top:'50%',
                transform:'translateY(-50%)', width:3, height:'60%',
                background:'#00d4ff', borderRadius:'0 2px 2px 0',
                boxShadow:'0 0 10px #00d4ff' }} />}
              <span style={{ fontSize:18, flexShrink:0 }}>{icon}</span>
              {expanded && <span style={{ fontSize:13, fontWeight:600,
                letterSpacing:0.5, whiteSpace:'nowrap', color:'inherit' }}>{label}</span>}
            </>)}
          </NavLink>
        ))}

        {/* Admin (staff only) */}
        {user?.is_staff && (
          <NavLink to="/admin"
            style={({ isActive }) => ({
              width:'100%', display:'flex', alignItems:'center',
              justifyContent: expanded ? 'flex-start' : 'center',
              gap:12, padding: expanded ? '12px 20px' : '12px 0',
              cursor:'pointer', borderRadius:8, textDecoration:'none',
              color: isActive ? '#00d4ff' : '#475569',
              background: isActive ? 'rgba(0,212,255,0.12)' : 'transparent',
              transition:'all 0.2s',
            })}>
            <span style={{ fontSize:18 }}>⚙</span>
            {expanded && <span style={{ fontSize:13, fontWeight:600, whiteSpace:'nowrap' }}>Admin</span>}
          </NavLink>
        )}

        {/* Logout at bottom */}
        <div style={{ marginTop:'auto', width:'100%' }}>
          <button onClick={handleLogout}
            style={{ width:'100%', display:'flex', alignItems:'center',
              justifyContent: expanded ? 'flex-start' : 'center',
              gap:12, padding: expanded ? '12px 20px' : '12px 0',
              background:'none', border:'none', cursor:'pointer',
              color:'#475569', borderRadius:8, transition:'all 0.2s' }}
            onMouseEnter={e => e.currentTarget.style.color='#ff2d55'}
            onMouseLeave={e => e.currentTarget.style.color='#475569'}>
            <span style={{ fontSize:18 }}>⏻</span>
            {expanded && <span style={{ fontSize:13, fontWeight:600, whiteSpace:'nowrap' }}>Logout</span>}
          </button>
        </div>
      </nav>

      {/* Main area */}
      <div style={{ flex:1, display:'flex', flexDirection:'column', overflow:'hidden' }}>
        {/* Topbar */}
        <div style={{ height:60, background:'rgba(3,7,18,0.85)',
          borderBottom:'1px solid rgba(255,255,255,0.06)',
          display:'flex', alignItems:'center', padding:'0 28px', gap:16,
          backdropFilter:'blur(20px)', flexShrink:0 }}>
          <div style={{ fontFamily:'Orbitron,sans-serif', fontSize:12, fontWeight:700,
            color:'#00d4ff', letterSpacing:2, textTransform:'uppercase', flex:1 }}>
            BLOCKCHAIN AUTONOMOUS NOTARIZATION SYSTEM
          </div>
          <div style={{ display:'flex', alignItems:'center', gap:6, padding:'6px 14px',
            background:'rgba(0,255,136,0.08)', border:'1px solid rgba(0,255,136,0.2)',
            borderRadius:20, fontSize:12, fontWeight:600, color:'#00ff88' }}>
            <span style={{ width:6, height:6, background:'#00ff88', borderRadius:'50%',
              display:'inline-block', animation:'pulse 2s infinite',
              boxShadow:'0 0 8px #00ff88' }} />
            BLOCKCHAIN LIVE
          </div>
          <div style={{ display:'flex', alignItems:'center', gap:8 }}>
            <div style={{ width:32, height:32, background:'linear-gradient(135deg,#00d4ff,#7c3aed)',
              borderRadius:'50%', display:'flex', alignItems:'center', justifyContent:'center',
              fontSize:12, fontWeight:700, boxShadow:'0 0 12px rgba(0,212,255,0.4)' }}>
              {user?.full_name?.charAt(0) || 'U'}
            </div>
            <div style={{ fontSize:13, fontWeight:600 }}>
              <div style={{ color:'#e2e8f0' }}>{user?.full_name}</div>
              <div style={{ fontSize:11, color:'#00ff88' }}>
                {user?.eid_verified ? '✓ eID Verified' : '⚠ Unverified'}
              </div>
            </div>
          </div>
        </div>

        {/* Page content */}
        <div style={{ flex:1, overflowY:'auto', padding:28 }}>
          <Outlet />
        </div>
      </div>
    </div>
  );
}
