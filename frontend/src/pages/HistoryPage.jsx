import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { notarizationAPI } from '../services/api';
import toast from 'react-hot-toast';

const RESULT_COLORS = {
  authentic: { color:'#00ff88', bg:'rgba(0,255,136,0.08)', border:'rgba(0,255,136,0.25)', icon:'✅', label:'AUTHENTIC' },
  tampered:  { color:'#ff2d55', bg:'rgba(255,45,85,0.08)',  border:'rgba(255,45,85,0.25)',  icon:'❌', label:'TAMPERED'  },
  not_found: { color:'#ffc107', bg:'rgba(255,193,7,0.08)',  border:'rgba(255,193,7,0.25)',  icon:'⚠️', label:'NOT FOUND' },
};

export default function HistoryPage() {
  const [data,      setData]      = useState(null);
  const [loading,   setLoading]   = useState(true);
  const [activeTab, setActiveTab] = useState('verifications');
  const navigate = useNavigate();

  useEffect(() => {
    const fetch = async () => {
      try {
        const res = await notarizationAPI.history();
        setData(res.data);
      } catch (err) {
        toast.error('Failed to load history');
      } finally {
        setLoading(false);
      }
    };
    fetch();
  }, []);

  if (loading) return (
    <div style={{ textAlign:'center', padding:'60px 0', color:'#475569' }}>
      Loading history...
    </div>
  );

  return (
    <div style={{ display:'flex', flexDirection:'column', gap:24 }}>

      {/* Header */}
      <div style={{ display:'flex', alignItems:'center', gap:16 }}>
        <div style={{ fontFamily:'Orbitron,sans-serif', fontSize:12,
          fontWeight:700, letterSpacing:2, textTransform:'uppercase' }}>
          Transaction History
        </div>
        <div style={{ flex:1, height:1,
          background:'linear-gradient(90deg,rgba(0,212,255,0.3),transparent)' }} />
      </div>

      {/* Tabs */}
      <div style={{ display:'flex', gap:4, padding:4,
        background:'rgba(255,255,255,0.03)',
        border:'1px solid rgba(255,255,255,0.06)',
        borderRadius:10, width:'fit-content' }}>
        {['verifications','notarizations'].map(tab => (
          <div key={tab} onClick={() => setActiveTab(tab)}
            style={{ padding:'8px 20px', borderRadius:7,
              fontSize:12, fontWeight:600, cursor:'pointer',
              textTransform:'capitalize', transition:'all 0.2s',
              color:      activeTab === tab ? '#00d4ff' : '#475569',
              background: activeTab === tab ? 'rgba(0,212,255,0.1)' : 'transparent',
              border:     activeTab === tab
                ? '1px solid rgba(0,212,255,0.3)' : '1px solid transparent',
            }}>
            {tab} ({tab === 'verifications'
              ? (data?.verifications?.length || 0)
              : (data?.notarizations?.length || 0)})
          </div>
        ))}
      </div>

      {/* Verifications */}
      {activeTab === 'verifications' && (
        <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
          {!data?.verifications?.length ? (
            <div style={{ textAlign:'center', padding:'40px',
              color:'#475569', fontSize:13 }}>
              No verifications yet
            </div>
          ) : (
            data.verifications.map(log => {
              const rt = log.result_type || (log.is_authentic ? 'authentic' : 'tampered');
              const rc = RESULT_COLORS[rt] || RESULT_COLORS.authentic;
              return (
                <div key={log.id}
                  onClick={() => navigate(`/history/verification/${log.id}`)}
                  style={{
                    background:'rgba(255,255,255,0.02)',
                    border:`1px solid rgba(255,255,255,0.06)`,
                    borderRadius:12, padding:'14px 18px',
                    display:'flex', alignItems:'center', gap:12,
                    cursor:'pointer', transition:'all 0.2s',
                  }}
                  onMouseEnter={e => e.currentTarget.style.borderColor = rc.border}
                  onMouseLeave={e => e.currentTarget.style.borderColor = 'rgba(255,255,255,0.06)'}>

                  <div style={{ width:36, height:36, borderRadius:8,
                    background: rc.bg, border:`1px solid ${rc.border}`,
                    display:'flex', alignItems:'center',
                    justifyContent:'center', fontSize:16, flexShrink:0 }}>
                    {rc.icon}
                  </div>

                  <div style={{ flex:1 }}>
                    <div style={{ fontSize:13, fontWeight:600,
                      color:'#e2e8f0', marginBottom:2 }}>
                      {log.document_name || 'Unknown document'}
                    </div>
                    <div style={{ fontSize:11, color:'#475569' }}>
                      {new Date(log.verified_at).toLocaleString('en-IN')}
                    </div>
                  </div>

                  <div style={{ padding:'3px 10px',
                    background: rc.bg, border:`1px solid ${rc.border}`,
                    borderRadius:12, fontSize:10, fontWeight:700,
                    color: rc.color, flexShrink:0 }}>
                    {rc.label}
                  </div>

                  <div style={{ color:'#475569', fontSize:12, flexShrink:0 }}>›</div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Notarizations */}
      {activeTab === 'notarizations' && (
        <div className="glass-card" style={{ padding:24 }}>
          {!data?.notarizations?.length ? (
            <div style={{ textAlign:'center', padding:'40px',
              color:'#475569', fontSize:13 }}>
              No notarizations yet
            </div>
          ) : (
            <table style={{ width:'100%', borderCollapse:'collapse' }}>
              <thead>
                <tr>
                  {['Document','TX Hash','Block','Status','Date'].map(h => (
                    <th key={h} style={{ padding:'10px 12px', textAlign:'left',
                      fontSize:10, color:'#475569', fontWeight:700,
                      textTransform:'uppercase', letterSpacing:1,
                      borderBottom:'1px solid rgba(255,255,255,0.06)' }}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.notarizations.map((n, i) => (
                  <tr key={n.id} style={{
                    background: i%2===0 ? 'transparent' : 'rgba(255,255,255,0.01)' }}>
                    <td style={{ padding:'10px 12px', fontSize:12,
                      color:'#e2e8f0',
                      borderBottom:'1px solid rgba(255,255,255,0.04)' }}>
                      {n.document_name || '—'}
                    </td>
                    <td style={{ padding:'10px 12px', fontSize:10,
                      fontFamily:'JetBrains Mono,monospace', color:'#a78bfa',
                      borderBottom:'1px solid rgba(255,255,255,0.04)',
                      maxWidth:120, overflow:'hidden',
                      textOverflow:'ellipsis', whiteSpace:'nowrap' }}>
                      {n.tx_hash || '—'}
                    </td>
                    <td style={{ padding:'10px 12px', fontSize:11,
                      color:'#94a3b8',
                      borderBottom:'1px solid rgba(255,255,255,0.04)' }}>
                      {n.block_number || '—'}
                    </td>
                    <td style={{ padding:'10px 12px',
                      borderBottom:'1px solid rgba(255,255,255,0.04)' }}>
                      <span style={{ fontSize:10, padding:'2px 8px',
                        background:'rgba(0,255,136,0.1)',
                        border:'1px solid rgba(0,255,136,0.3)',
                        borderRadius:8, color:'#00ff88', fontWeight:700 }}>
                        {(n.status||'success').toUpperCase()}
                      </span>
                    </td>
                    <td style={{ padding:'10px 12px', fontSize:11,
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
    </div>
  );
}
