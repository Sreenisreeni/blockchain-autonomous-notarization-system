/**
 * DiffViewer — Shows exact text differences between original and tampered file.
 * Add to VerifyPage after TrackChangesViewer.
 *
 * import DiffViewer from '../components/Certificate/DiffViewer';
 * <DiffViewer file={file} documentId={result?.document_id} isAuthentic={result?.is_authentic} />
 */

import React, { useState, useEffect } from 'react';
import axios from 'axios';

export default function DiffViewer({ file, documentId, isAuthentic }) {
  const [data,     setData]     = useState(null);
  const [loading,  setLoading]  = useState(false);
  const [expanded, setExpanded] = useState(true);

  useEffect(() => {
    if (!file || !documentId || isAuthentic) { setData(null); return; }

    const fetch = async () => {
      setLoading(true);
      try {
        const token = localStorage.getItem('access_token');
        const fd = new FormData();
        fd.append('file', file);
        fd.append('document_id', documentId);
        const res = await axios.post('/api/documents/diff/', fd, {
          headers: { 'Content-Type': 'multipart/form-data',
            Authorization: `Bearer ${token}` }
        });
        setData(res.data);
      } catch (err) {
        console.log('Diff error:', err);
      } finally {
        setLoading(false);
      }
    };
    fetch();
  }, [file, documentId, isAuthentic]);

  if (!file || isAuthentic) return null;

  const typeColors = {
    changed: { bg:'rgba(255,193,7,0.08)',  border:'rgba(255,193,7,0.3)',  color:'#ffc107' },
    added:   { bg:'rgba(0,255,136,0.08)',  border:'rgba(0,255,136,0.3)',  color:'#00ff88' },
    deleted: { bg:'rgba(255,45,85,0.08)',  border:'rgba(255,45,85,0.3)',  color:'#ff2d55' },
  };

  return (
    <div style={{ marginTop:12, border:'1px solid rgba(255,193,7,0.3)',
      borderRadius:12, overflow:'hidden' }}>

      {/* Header */}
      <div onClick={() => setExpanded(!expanded)}
        style={{ padding:'12px 16px', background:'rgba(255,193,7,0.06)',
          display:'flex', alignItems:'center', gap:10, cursor:'pointer',
          borderBottom: expanded ? '1px solid rgba(255,193,7,0.2)' : 'none' }}>
        <span style={{ fontSize:14 }}>✏</span>
        <span style={{ fontFamily:'Orbitron,sans-serif', fontSize:11, fontWeight:700,
          letterSpacing:1, textTransform:'uppercase', flex:1, color:'#ffc107' }}>
          Text Diff — What Exactly Changed
        </span>
        {loading && <span style={{ fontSize:11, color:'#475569' }}>Analyzing...</span>}
        {!loading && data?.summary && (
          <span style={{ fontSize:11, color:'#475569' }}>
            {data.summary.total} change{data.summary.total !== 1 ? 's' : ''} found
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
            <div style={{ textAlign:'center', padding:20,
              color:'#475569', fontSize:13 }}>
              Comparing with original document...
            </div>
          )}

          {!loading && !data && (
            <div style={{ padding:'12px 14px',
              background:'rgba(255,193,7,0.06)',
              border:'1px solid rgba(255,193,7,0.2)',
              borderRadius:10, fontSize:13, color:'#ffc107', lineHeight:1.6 }}>
              ⚠ Text comparison requires the original document ID.
              Make sure the original was notarized through this system.
            </div>
          )}

          {!loading && data?.error && (
            <div style={{ padding:'12px 14px',
              background:'rgba(255,45,85,0.06)',
              border:'1px solid rgba(255,45,85,0.2)',
              borderRadius:10, fontSize:13, color:'#ff6b8a' }}>
              {data.error}
            </div>
          )}

          {!loading && data && !data.error && (
            <>
              {/* Summary counts */}
              {data.summary && (
                <div style={{ display:'flex', gap:10, flexWrap:'wrap' }}>
                  {[
                    { label:'Total Changes', value: data.summary.total,   color:'#ffc107' },
                    { label:'Modified',      value: data.summary.changed, color:'#ffc107' },
                    { label:'Added',         value: data.summary.added,   color:'#00ff88' },
                    { label:'Deleted',       value: data.summary.deleted, color:'#ff2d55' },
                  ].map(({ label, value, color }) => (
                    <div key={label} style={{ padding:'8px 14px',
                      background:'rgba(255,255,255,0.03)',
                      border:'1px solid rgba(255,255,255,0.08)',
                      borderRadius:8, textAlign:'center' }}>
                      <div style={{ fontSize:18, fontWeight:700,
                        color, fontFamily:'Orbitron,sans-serif' }}>{value}</div>
                      <div style={{ fontSize:10, color:'#475569',
                        textTransform:'uppercase', letterSpacing:0.5 }}>{label}</div>
                    </div>
                  ))}
                </div>
              )}

              {/* Diff list */}
              {data.diff?.length > 0 ? (
                <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
                  {data.diff.map((item, i) => {
                    const tc = typeColors[item.type] || typeColors.changed;
                    return (
                      <div key={i} style={{ padding:'12px 14px',
                        background: tc.bg, border:`1px solid ${tc.border}`,
                        borderRadius:10 }}>
                        <div style={{ display:'flex', alignItems:'center',
                          gap:8, marginBottom:8 }}>
                          <span style={{ fontSize:14 }}>{item.icon}</span>
                          <span style={{ fontSize:11, fontWeight:700,
                            color: tc.color, letterSpacing:0.5 }}>{item.label}</span>
                          <span style={{ fontSize:11, color:'#475569',
                            marginLeft:'auto' }}>Line {item.line}</span>
                        </div>

                        {item.type === 'changed' ? (
                          <div style={{ display:'flex', flexDirection:'column', gap:6 }}>
                            <div style={{ padding:'6px 10px',
                              background:'rgba(255,45,85,0.1)',
                              borderRadius:6, borderLeft:'2px solid #ff2d55' }}>
                              <div style={{ fontSize:10, color:'#ff2d55',
                                fontWeight:700, marginBottom:3 }}>ORIGINAL:</div>
                              <div style={{ fontSize:12,
                                fontFamily:'JetBrains Mono,monospace',
                                color:'#ff6b8a', textDecoration:'line-through',
                                wordBreak:'break-word' }}>{item.original}</div>
                            </div>
                            <div style={{ padding:'6px 10px',
                              background:'rgba(0,255,136,0.1)',
                              borderRadius:6, borderLeft:'2px solid #00ff88' }}>
                              <div style={{ fontSize:10, color:'#00ff88',
                                fontWeight:700, marginBottom:3 }}>TAMPERED:</div>
                              <div style={{ fontSize:12,
                                fontFamily:'JetBrains Mono,monospace',
                                color:'#00ff88', wordBreak:'break-word' }}>
                                {item.tampered}
                              </div>
                            </div>
                          </div>
                        ) : (
                          <div style={{ padding:'6px 10px',
                            background:`${tc.color}11`, borderRadius:6,
                            borderLeft:`2px solid ${tc.color}` }}>
                            <div style={{ fontSize:12,
                              fontFamily:'JetBrains Mono,monospace',
                              color: tc.color, wordBreak:'break-word' }}>
                              {item.content}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div style={{ padding:'12px 14px',
                  background:'rgba(255,193,7,0.06)',
                  border:'1px solid rgba(255,193,7,0.2)',
                  borderRadius:10, fontSize:13, color:'#ffc107' }}>
                  No text differences found — file may be binary modified (formatting, metadata only)
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
