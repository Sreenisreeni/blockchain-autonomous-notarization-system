import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { authAPI, notarizationAPI } from '../services/api';
import toast from 'react-hot-toast';

const RESULT_COLORS = {
  authentic: { color:'#00ff88', bg:'rgba(0,255,136,0.08)', border:'rgba(0,255,136,0.25)', icon:'✅', label:'AUTHENTIC' },
  tampered:  { color:'#ff2d55', bg:'rgba(255,45,85,0.08)',  border:'rgba(255,45,85,0.25)',  icon:'❌', label:'TAMPERED'  },
  not_found: { color:'#ffc107', bg:'rgba(255,193,7,0.08)',  border:'rgba(255,193,7,0.25)',  icon:'⚠️', label:'NOT FOUND' },
};

export default function AdminPage() {
  const [data,       setData]       = useState(null);
  const [loading,    setLoading]    = useState(true);
  const [activeUser, setActiveUser] = useState(null);
  const [activeTab,  setActiveTab]  = useState('verifications');
  const [filter,     setFilter]     = useState('all');
  const navigate = useNavigate();

  useEffect(() => {
    const fetch = async () => {
      try {
        const res = await notarizationAPI.adminDashboard();
        setData(res.data);
        if (res.data.users?.length > 0) {
          setActiveUser(res.data.users[0]);
        }
      } catch (err) {
        toast.error('Failed to load admin dashboard');
      } finally {
        setLoading(false);
      }
    };
    fetch();
  }, []);

  if (loading) return (
    <div style={{ textAlign:'center', padding:'60px', color:'#475569' }}>
      Loading admin dashboard...
    </div>
  );

  if (!data) return null;

  const { stats, users } = data;

  const filteredVerifications = (activeUser?.verifications || []).filter(v => {
    if (filter === 'all') return true;
    return v.result_type === filter;
  });

  return (
    <div style={{ display:'flex', flexDirection:'column', gap:24 }}>

      {/* Header */}
      <div style={{ display:'flex', alignItems:'center', gap:16 }}>
        <div style={{ fontFamily:'Orbitron,sans-serif', fontSize:12,
          fontWeight:700, letterSpacing:2, textTransform:'uppercase' }}>
          👑 Admin Dashboard
        </div>
        <div style={{ flex:1, height:1,
          background:'linear-gradient(90deg,rgba(167,139,250,0.4),transparent)' }} />
        <div style={{ padding:'3px 12px',
          background:'rgba(167,139,250,0.1)',
          border:'1px solid rgba(167,139,250,0.3)',
          borderRadius:20, fontSize:11, fontWeight:700, color:'#a78bfa' }}>
          ALL USERS DATA
        </div>
      </div>

      {/* Stats */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(6,1fr)', gap:12 }}>
        {[
          { label:'Users',         value: stats.total_users,         color:'#00d4ff' },
          { label:'Documents',     value: stats.total_documents,     color:'#a78bfa' },
          { label:'Notarized',     value: stats.total_notarized,     color:'#00ff88' },
          { label:'Verifications', value: stats.total_verifications, color:'#00ffea' },
          { label:'Tampered',      value: stats.total_tampered,      color:'#ff2d55' },
          { label:'Not Found',     value: stats.total_not_found,     color:'#ffc107' },
        ].map(({ label, value, color }) => (
          <div key={label} style={{ padding:'16px 12px',
            background:'rgba(255,255,255,0.02)',
            border:'1px solid rgba(255,255,255,0.06)',
            borderRadius:12, textAlign:'center' }}>
            <div style={{ fontFamily:'Orbitron,sans-serif', fontSize:22,
              fontWeight:900, color, marginBottom:4 }}>{value}</div>
            <div style={{ fontSize:10, color:'#475569', fontWeight:600,
              textTransform:'uppercase', letterSpacing:1 }}>{label}</div>
          </div>
        ))}
      </div>

      {/* Main content — user list + activity */}
      <div style={{ display:'grid', gridTemplateColumns:'260px 1fr', gap:16 }}>

        {/* Left — user list */}
        <div className="glass-card" style={{ padding:16 }}>
          <div style={{ fontFamily:'Orbitron,sans-serif', fontSize:10,
            fontWeight:700, color:'#475569', letterSpacing:1,
            textTransform:'uppercase', marginBottom:12 }}>
            Users ({users.length})
          </div>
          <div style={{ display:'flex', flexDirection:'column', gap:6 }}>
            {users.map(user => (
              <div key={user.id}
                onClick={() => { setActiveUser(user); setFilter('all'); }}
                style={{ padding:'10px 12px', borderRadius:8, cursor:'pointer',
                  transition:'all 0.2s',
                  background: activeUser?.id === user.id
                    ? 'rgba(167,139,250,0.1)' : 'transparent',
                  border: activeUser?.id === user.id
                    ? '1px solid rgba(167,139,250,0.3)'
                    : '1px solid transparent',
                }}>
                <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                  <div style={{ width:28, height:28, borderRadius:'50%',
                    background:'linear-gradient(135deg,#00d4ff,#7c3aed)',
                    display:'flex', alignItems:'center', justifyContent:'center',
                    fontSize:11, fontWeight:700, color:'#fff', flexShrink:0 }}>
                    {user.full_name?.[0]?.toUpperCase() || 'U'}
                  </div>
                  <div style={{ flex:1, minWidth:0 }}>
                    <div style={{ fontSize:12, fontWeight:600,
                      color:'#e2e8f0', whiteSpace:'nowrap',
                      overflow:'hidden', textOverflow:'ellipsis' }}>
                      {user.full_name}
                    </div>
                    <div style={{ fontSize:10, color:'#475569',
                      whiteSpace:'nowrap', overflow:'hidden',
                      textOverflow:'ellipsis' }}>
                      {user.email}
                    </div>
                  </div>
                  {user.is_staff && (
                    <div style={{ fontSize:9, padding:'1px 6px',
                      background:'rgba(167,139,250,0.2)',
                      border:'1px solid rgba(167,139,250,0.4)',
                      borderRadius:6, color:'#a78bfa', flexShrink:0 }}>
                      ADMIN
                    </div>
                  )}
                </div>
                <div style={{ display:'flex', gap:8, marginTop:6,
                  paddingLeft:36, fontSize:10, color:'#475569' }}>
                  <span>✅ {user.verifications?.filter(v=>v.result_type==='authentic').length || 0}</span>
                  <span>❌ {user.verifications?.filter(v=>v.result_type==='tampered').length || 0}</span>
                  <span>⛓ {user.notarizations?.length || 0}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right — activity */}
        <div style={{ display:'flex', flexDirection:'column', gap:12 }}>

          {activeUser && (
            <>
              {/* User info header */}
              <div className="glass-card" style={{ padding:16 }}>
                <div style={{ display:'flex', alignItems:'center', gap:14 }}>
                  <div style={{ width:44, height:44, borderRadius:'50%',
                    background:'linear-gradient(135deg,#00d4ff,#7c3aed)',
                    display:'flex', alignItems:'center', justifyContent:'center',
                    fontSize:18, fontWeight:700, color:'#fff' }}>
                    {activeUser.full_name?.[0]?.toUpperCase() || 'U'}
                  </div>
                  <div style={{ flex:1 }}>
                    <div style={{ fontSize:14, fontWeight:700,
                      color:'#e2e8f0' }}>{activeUser.full_name}</div>
                    <div style={{ fontSize:12, color:'#475569' }}>
                      {activeUser.email} · eID: {activeUser.eid_number}
                    </div>
                    <div style={{ fontSize:11, color:'#475569', marginTop:2 }}>
                      Joined: {new Date(activeUser.created_at).toLocaleDateString('en-IN')}
                    </div>
                  </div>
                  <div style={{ display:'flex', gap:10 }}>
                    {[
                      { label:'Verifications', value: activeUser.verifications?.length || 0, color:'#00d4ff' },
                      { label:'Notarizations', value: activeUser.notarizations?.length || 0, color:'#a78bfa' },
                    ].map(({ label, value, color }) => (
                      <div key={label} style={{ textAlign:'center',
                        padding:'8px 14px', borderRadius:8,
                        background:'rgba(255,255,255,0.03)',
                        border:'1px solid rgba(255,255,255,0.06)' }}>
                        <div style={{ fontFamily:'Orbitron,sans-serif',
                          fontSize:18, fontWeight:900, color }}>{value}</div>
                        <div style={{ fontSize:10, color:'#475569',
                          textTransform:'uppercase', letterSpacing:0.5 }}>
                          {label}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Tabs */}
              <div style={{ display:'flex', gap:4, padding:4,
                background:'rgba(255,255,255,0.03)',
                border:'1px solid rgba(255,255,255,0.06)',
                borderRadius:10, width:'fit-content' }}>
                {['verifications','notarizations'].map(tab => (
                  <div key={tab} onClick={() => setActiveTab(tab)}
                    style={{ padding:'7px 18px', borderRadius:7,
                      fontSize:12, fontWeight:600, cursor:'pointer',
                      textTransform:'capitalize', transition:'all 0.2s',
                      color:      activeTab === tab ? '#a78bfa' : '#475569',
                      background: activeTab === tab
                        ? 'rgba(167,139,250,0.1)' : 'transparent',
                      border:     activeTab === tab
                        ? '1px solid rgba(167,139,250,0.3)'
                        : '1px solid transparent',
                    }}>
                    {tab} ({tab === 'verifications'
                      ? activeUser.verifications?.length || 0
                      : activeUser.notarizations?.length || 0})
                  </div>
                ))}
              </div>

              {/* Filter bar for verifications */}
              {activeTab === 'verifications' && (
                <div style={{ display:'flex', gap:6 }}>
                  {['all','authentic','tampered','not_found'].map(f => (
                    <button key={f} onClick={() => setFilter(f)}
                      style={{ padding:'5px 14px', borderRadius:20,
                        fontSize:11, fontWeight:600, cursor:'pointer',
                        textTransform:'capitalize',
                        background: filter === f
                          ? 'rgba(167,139,250,0.15)' : 'transparent',
                        border: filter === f
                          ? '1px solid rgba(167,139,250,0.4)'
                          : '1px solid rgba(255,255,255,0.08)',
                        color: filter === f ? '#a78bfa' : '#475569',
                      }}>
                      {f === 'all' ? 'All' : f === 'not_found' ? 'Not Found' : f.charAt(0).toUpperCase() + f.slice(1)}
                    </button>
                  ))}
                </div>
              )}

              {/* Verifications list */}
              {activeTab === 'verifications' && (
                <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
                  {!filteredVerifications.length ? (
                    <div style={{ textAlign:'center', padding:'30px',
                      color:'#475569', fontSize:13 }}>
                      No verifications found
                    </div>
                  ) : filteredVerifications.map(log => {
                    const rt = log.result_type || 'authentic';
                    const rc = RESULT_COLORS[rt] || RESULT_COLORS.authentic;
                    return (
                      <div key={log.id}
                        onClick={() => navigate(`/history/verification/${log.id}`)}
                        style={{ padding:'12px 16px',
                          background:'rgba(255,255,255,0.02)',
                          border:'1px solid rgba(255,255,255,0.06)',
                          borderRadius:10, display:'flex',
                          alignItems:'center', gap:12,
                          cursor:'pointer', transition:'all 0.2s' }}
                        onMouseEnter={e =>
                          e.currentTarget.style.borderColor = rc.border}
                        onMouseLeave={e =>
                          e.currentTarget.style.borderColor = 'rgba(255,255,255,0.06)'}>

                        <div style={{ width:32, height:32, borderRadius:7,
                          background: rc.bg, border:`1px solid ${rc.border}`,
                          display:'flex', alignItems:'center',
                          justifyContent:'center', fontSize:14,
                          flexShrink:0 }}>
                          {rc.icon}
                        </div>

                        <div style={{ flex:1 }}>
                          <div style={{ fontSize:13, fontWeight:600,
                            color:'#e2e8f0', marginBottom:2 }}>
                            {log.document_name || 'Unknown'}
                          </div>
                          <div style={{ fontSize:11, color:'#475569' }}>
                            {new Date(log.verified_at).toLocaleString('en-IN')}
                          </div>
                        </div>

                        <div style={{ padding:'2px 8px',
                          background: rc.bg,
                          border:`1px solid ${rc.border}`,
                          borderRadius:10, fontSize:10,
                          fontWeight:700, color: rc.color }}>
                          {rc.label}
                        </div>

                        <div style={{ color:'#475569', fontSize:12 }}>›</div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Notarizations list */}
              {activeTab === 'notarizations' && (
                <div className="glass-card" style={{ padding:20 }}>
                  {!activeUser.notarizations?.length ? (
                    <div style={{ textAlign:'center', padding:'30px',
                      color:'#475569', fontSize:13 }}>
                      No notarizations found
                    </div>
                  ) : (
                    <table style={{ width:'100%', borderCollapse:'collapse' }}>
                      <thead>
                        <tr>
                          {['Document','TX Hash','Block','Date'].map(h => (
                            <th key={h} style={{ padding:'8px 12px',
                              textAlign:'left', fontSize:10, color:'#475569',
                              fontWeight:700, textTransform:'uppercase',
                              letterSpacing:1,
                              borderBottom:'1px solid rgba(255,255,255,0.06)' }}>
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {activeUser.notarizations.map((n, i) => (
                          <tr key={n.id} style={{
                            background: i%2===0
                              ? 'transparent' : 'rgba(255,255,255,0.01)' }}>
                            <td style={{ padding:'8px 12px', fontSize:12,
                              color:'#e2e8f0',
                              borderBottom:'1px solid rgba(255,255,255,0.04)' }}>
                              {n.document_name || '—'}
                            </td>
                            <td style={{ padding:'8px 12px', fontSize:10,
                              fontFamily:'JetBrains Mono,monospace',
                              color:'#a78bfa',
                              borderBottom:'1px solid rgba(255,255,255,0.04)',
                              maxWidth:120, overflow:'hidden',
                              textOverflow:'ellipsis', whiteSpace:'nowrap' }}>
                              {n.tx_hash || '—'}
                            </td>
                            <td style={{ padding:'8px 12px', fontSize:11,
                              color:'#94a3b8',
                              borderBottom:'1px solid rgba(255,255,255,0.04)' }}>
                              {n.block_number || '—'}
                            </td>
                            <td style={{ padding:'8px 12px', fontSize:11,
                              color:'#475569',
                              borderBottom:'1px solid rgba(255,255,255,0.04)' }}>
                              {n.notarized_at
                                ? new Date(n.notarized_at).toLocaleDateString('en-IN')
                                : '—'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
