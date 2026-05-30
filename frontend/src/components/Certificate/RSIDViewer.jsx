/**
 * RSIDViewer — Shows editing sessions from RSID analysis.
 * Add to VerifyPage after DiffViewer.
 *
 * import RSIDViewer from '../components/Certificate/RSIDViewer';
 * <RSIDViewer file={file} />
 */

import React, { useState, useEffect } from 'react';
import axios from 'axios';

export default function RSIDViewer({ file }) {
  const [data,     setData]     = useState(null);
  const [loading,  setLoading]  = useState(false);
  const [expanded, setExpanded] = useState(true);

  useEffect(() => {
    if (!file) { setData(null); return; }
    const docx = [
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/msword',
    ];
    if (!docx.includes(file.type)) return;

    const fetch = async () => {
      setLoading(true);
      try {
        const token = localStorage.getItem('access_token');
        const fd = new FormData();
        fd.append('file', file);
        const res = await axios.post('/api/documents/rsid/', fd, {
          headers: { 'Content-Type': 'multipart/form-data',
            Authorization: `Bearer ${token}` }
        });
        setData(res.data);
      } catch (err) {
        console.log('RSID error:', err);
      } finally {
        setLoading(false);
      }
    };
    fetch();
  }, [file]);

  const docx = [
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/msword',
  ];
  if (!file || !docx.includes(file.type)) return null;

  return (
    <div style={{ marginTop:12, border:'1px solid rgba(0,255,234,0.3)',
      borderRadius:12, overflow:'hidden' }}>

      {/* Header */}
      <div onClick={() => setExpanded(!expanded)}
        style={{ padding:'12px 16px', background:'rgba(0,255,234,0.06)',
          display:'flex', alignItems:'center', gap:10, cursor:'pointer',
          borderBottom: expanded ? '1px solid rgba(0,255,234,0.2)' : 'none' }}>
        <span style={{ fontSize:14 }}>🔬</span>
        <span style={{ fontFamily:'Orbitron,sans-serif', fontSize:11, fontWeight:700,
          letterSpacing:1, textTransform:'uppercase', flex:1, color:'#00ffea' }}>
          RSID Analysis — Editing Sessions
        </span>
        {loading && <span style={{ fontSize:11, color:'#475569' }}>Analyzing...</span>}
        {!loading && data && (
          <span style={{ fontSize:11, color:'#475569' }}>
            {data.total_sessions} session{data.total_sessions !== 1 ? 's' : ''} detected
          </span>
        )}
        <span style={{ color:'#475569', fontSize:12, display:'inline-block',
          transform: expanded ? 'rotate(180deg)' : 'rotate(0deg)',
          transition:'transform 0.2s' }}>▼</span>
      </div>

      {expanded && (
        <div style={{ padding:16, background:'rgba(0,0,0,0.2)',
          display:'flex', flexDirection:'column', gap:10 }}>

          {loading && (
            <div style={{ textAlign:'center', padding:20, color:'#475569', fontSize:13 }}>
              Reading internal document structure...
            </div>
          )}

          {!loading && data?.error && (
            <div style={{ padding:'10px 14px',
              background:'rgba(255,45,85,0.06)',
              border:'1px solid rgba(255,45,85,0.2)',
              borderRadius:10, fontSize:13, color:'#ff6b8a' }}>
              {data.error}
            </div>
          )}

          {!loading && data && !data.error && (
            <>
              {/* Session count summary */}
              <div style={{ display:'flex', gap:10, flexWrap:'wrap' }}>
                <div style={{ padding:'10px 16px',
                  background: data.total_sessions > 2
                    ? 'rgba(255,45,85,0.08)' : 'rgba(0,255,136,0.08)',
                  border:`1px solid ${data.total_sessions > 2
                    ? 'rgba(255,45,85,0.3)' : 'rgba(0,255,136,0.3)'}`,
                  borderRadius:10, textAlign:'center' }}>
                  <div style={{ fontSize:24, fontWeight:700,
                    color: data.total_sessions > 2 ? '#ff2d55' : '#00ff88',
                    fontFamily:'Orbitron,sans-serif' }}>{data.total_sessions}</div>
                  <div style={{ fontSize:10, color:'#475569',
                    textTransform:'uppercase', letterSpacing:0.5, marginTop:2 }}>
                    Editing Sessions
                  </div>
                </div>
                <div style={{ padding:'10px 16px',
                  background:'rgba(0,255,234,0.06)',
                  border:'1px solid rgba(0,255,234,0.2)',
                  borderRadius:10, textAlign:'center' }}>
                  <div style={{ fontSize:24, fontWeight:700,
                    color:'#00ffea', fontFamily:'Orbitron,sans-serif' }}>
                    {data.total_paragraphs}
                  </div>
                  <div style={{ fontSize:10, color:'#475569',
                    textTransform:'uppercase', letterSpacing:0.5, marginTop:2 }}>
                    Total Paragraphs
                  </div>
                </div>
              </div>

              {/* Suspicious warnings */}
              {data.suspicious && data.suspicious_reasons?.length > 0 && (
                <div style={{ padding:'12px 14px',
                  background:'rgba(255,45,85,0.06)',
                  border:'1px solid rgba(255,45,85,0.25)',
                  borderRadius:10 }}>
                  <div style={{ fontSize:12, fontWeight:600,
                    color:'#ff2d55', marginBottom:8 }}>
                    ⚠ Suspicious Patterns Detected
                  </div>
                  {data.suspicious_reasons.map((r, i) => (
                    <div key={i} style={{ fontSize:12, color:'#ff6b8a',
                      lineHeight:1.5, marginBottom:4 }}>• {r}</div>
                  ))}
                </div>
              )}

              {/* Sessions list */}
              <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
                {data.sessions?.map((session, i) => (
                  <div key={i} style={{ padding:'12px 14px',
                    background: i === 0
                      ? 'rgba(0,255,136,0.06)' : 'rgba(255,193,7,0.06)',
                    border:`1px solid ${i === 0
                      ? 'rgba(0,255,136,0.2)' : 'rgba(255,193,7,0.2)'}`,
                    borderRadius:10 }}>
                    <div style={{ display:'flex', alignItems:'center',
                      gap:10, marginBottom:8 }}>
                      <div style={{ width:28, height:28, borderRadius:'50%',
                        background: i === 0
                          ? 'rgba(0,255,136,0.15)' : 'rgba(255,193,7,0.15)',
                        border:`2px solid ${i === 0 ? '#00ff88' : '#ffc107'}`,
                        display:'flex', alignItems:'center', justifyContent:'center',
                        fontSize:11, fontWeight:700,
                        color: i === 0 ? '#00ff88' : '#ffc107' }}>
                        {session.session_number}
                      </div>
                      <div style={{ flex:1 }}>
                        <div style={{ fontSize:13, fontWeight:600,
                          color: i === 0 ? '#00ff88' : '#ffc107' }}>
                          {session.label}
                        </div>
                        <div style={{ fontSize:11, color:'#475569' }}>
                          RSID: {session.rsid} · {session.paragraphs_edited} paragraph{session.paragraphs_edited !== 1 ? 's' : ''} affected
                        </div>
                      </div>
                    </div>

                    {/* Paragraphs in this session */}
                    {session.paragraphs?.slice(0, 3).map((p, pi) => (
                      <div key={pi} style={{ fontSize:12,
                        fontFamily:'JetBrains Mono,monospace',
                        color:'#94a3b8', padding:'4px 10px',
                        background:'rgba(0,0,0,0.2)', borderRadius:6,
                        marginBottom:4, wordBreak:'break-word',
                        borderLeft:`2px solid ${i === 0 ? '#00ff88' : '#ffc107'}` }}>
                        Para {p.paragraph}: "{p.text}"
                      </div>
                    ))}
                    {session.paragraphs?.length > 3 && (
                      <div style={{ fontSize:11, color:'#475569', paddingLeft:10 }}>
                        +{session.paragraphs.length - 3} more paragraphs...
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {data.total_sessions === 1 && (
                <div style={{ padding:'10px 14px',
                  background:'rgba(0,255,136,0.06)',
                  border:'1px solid rgba(0,255,136,0.2)',
                  borderRadius:10, fontSize:13, color:'#00ff88' }}>
                  ✓ Only 1 editing session detected — document appears to have been created in a single session
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
