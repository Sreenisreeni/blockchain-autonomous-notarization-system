/**
 * TrackChangesViewer — NEW COMPONENT
 * Shows all editors and their changes from a DOCX file.
 * Zero changes to existing components.
 *
 * Usage — add to VerifyPage.jsx after MetadataViewer:
 *   import TrackChangesViewer from '../components/Certificate/TrackChangesViewer';
 *   <TrackChangesViewer file={file} />
 */

import React, { useState, useEffect } from 'react';
import axios from 'axios';

const TYPE_COLORS = {
  INSERT:  { bg:'rgba(0,255,136,0.08)',  border:'rgba(0,255,136,0.25)',  color:'#00ff88',  label:'INSERTED' },
  DELETE:  { bg:'rgba(255,45,85,0.08)',  border:'rgba(255,45,85,0.25)',  color:'#ff2d55',  label:'DELETED'  },
  FORMAT:  { bg:'rgba(0,212,255,0.08)',  border:'rgba(0,212,255,0.25)',  color:'#00d4ff',  label:'FORMATTED'},
  COMMENT: { bg:'rgba(255,193,7,0.08)',  border:'rgba(255,193,7,0.25)',  color:'#ffc107',  label:'COMMENT'  },
};

export default function TrackChangesViewer({ file }) {
  const [data,      setData]      = useState(null);
  const [loading,   setLoading]   = useState(false);
  const [expanded,  setExpanded]  = useState(true);
  const [activeTab, setActiveTab] = useState('summary');
  const [filter,    setFilter]    = useState('ALL');

  useEffect(() => {
    if (!file) { setData(null); return; }

    const docxTypes = [
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/msword',
    ];
    if (!docxTypes.includes(file.type)) return;

    const fetch = async () => {
      setLoading(true);
      try {
        const token = localStorage.getItem('access_token');
        const fd = new FormData();
        fd.append('file', file);
        const res = await axios.post('/api/documents/track-changes/', fd, {
          headers: {
            'Content-Type': 'multipart/form-data',
            Authorization: `Bearer ${token}`,
          }
        });
        setData(res.data);
      } catch (err) {
        console.log('Track changes error:', err);
      } finally {
        setLoading(false);
      }
    };
    fetch();
  }, [file]);

  // Only show for DOCX files
  if (!file) return null;
  const docxTypes = [
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/msword',
  ];
  if (!docxTypes.includes(file.type)) return null;

  const filteredChanges = data?.changes?.filter(c =>
    filter === 'ALL' ? true : c.type === filter
  ) || [];

  return (
    <div style={{ marginTop:12, border:'1px solid rgba(167,139,250,0.3)',
      borderRadius:12, overflow:'hidden' }}>

      {/* Header */}
      <div onClick={() => setExpanded(!expanded)}
        style={{ padding:'12px 16px', background:'rgba(124,58,237,0.08)',
          display:'flex', alignItems:'center', gap:10, cursor:'pointer',
          borderBottom: expanded ? '1px solid rgba(167,139,250,0.2)' : 'none' }}>
        <span style={{ fontSize:14 }}>👥</span>
        <span style={{ fontFamily:'Orbitron,sans-serif', fontSize:11, fontWeight:700,
          letterSpacing:1, textTransform:'uppercase', flex:1, color:'#a78bfa' }}>
          Editor History — Track Changes
        </span>
        {loading && <span style={{ fontSize:11, color:'#475569' }}>Analyzing...</span>}
        {!loading && data && (
          <span style={{ fontSize:11, color:'#475569' }}>
            {data.has_track_changes
              ? `${data.editors?.length} editor(s) · ${data.total_changes} change(s)`
              : 'No track changes found'}
          </span>
        )}
        <span style={{ color:'#475569', fontSize:12, display:'inline-block',
          transform: expanded ? 'rotate(180deg)' : 'rotate(0deg)',
          transition:'transform 0.2s' }}>▼</span>
      </div>

      {expanded && (
        <div style={{ background:'rgba(0,0,0,0.2)' }}>

          {loading && (
            <div style={{ textAlign:'center', padding:'24px',
              color:'#475569', fontSize:13 }}>
              Extracting editor history from document...
            </div>
          )}

          {!loading && !data && (
            <div style={{ textAlign:'center', padding:'24px',
              color:'#475569', fontSize:13 }}>
              Drop a Word document to see editor history
            </div>
          )}

          {!loading && data?.error && (
            <div style={{ padding:16, fontSize:13, color:'#ff2d55' }}>
              {data.error}
            </div>
          )}

          {!loading && data && !data.has_track_changes && !data.error && (
            <div style={{ padding:20 }}>
              <div style={{ padding:'14px 16px',
                background:'rgba(255,193,7,0.06)',
                border:'1px solid rgba(255,193,7,0.2)',
                borderRadius:10, fontSize:13, color:'#ffc107', lineHeight:1.6 }}>
                ⚠ <strong>Track Changes was not enabled</strong> in this document.<br/>
                Microsoft Word only records editor history when Track Changes is turned on
                (Review → Track Changes). This document has no revision history stored inside it.<br/><br/>
                <span style={{ fontSize:12, color:'#94a3b8' }}>
                  Tip: The metadata section above still shows the original author
                  and last modifier even without Track Changes.
                </span>
              </div>
            </div>
          )}

          {!loading && data?.has_track_changes && (
            <div style={{ padding:16, display:'flex', flexDirection:'column', gap:16 }}>

              {/* Editor summary cards */}
              <div>
                <div style={{ fontSize:11, color:'#475569', fontWeight:600,
                  letterSpacing:1, textTransform:'uppercase', marginBottom:10 }}>
                  All Editors
                </div>
                <div style={{ display:'grid',
                  gridTemplateColumns:'repeat(auto-fill,minmax(200px,1fr))', gap:10 }}>
                  {data.summary?.map((editor, i) => (
                    <div key={i} style={{ padding:'14px 16px',
                      background:'rgba(124,58,237,0.06)',
                      border:'1px solid rgba(167,139,250,0.2)',
                      borderRadius:10 }}>
                      <div style={{ display:'flex', alignItems:'center',
                        gap:10, marginBottom:10 }}>
                        <div style={{ width:32, height:32, borderRadius:'50%',
                          background:'linear-gradient(135deg,#7c3aed,#00d4ff)',
                          display:'flex', alignItems:'center', justifyContent:'center',
                          fontSize:13, fontWeight:700, color:'#fff', flexShrink:0 }}>
                          {editor.author?.charAt(0)?.toUpperCase() || '?'}
                        </div>
                        <div style={{ flex:1 }}>
                          <div style={{ fontSize:13, fontWeight:600,
                            color:'#e2e8f0', wordBreak:'break-word' }}>
                            {editor.author}
                          </div>
                          <div style={{ fontSize:11, color:'#475569' }}>
                            {editor.total} total change{editor.total !== 1 ? 's' : ''}
                          </div>
                        </div>
                      </div>

                      {/* Change type breakdown */}
                      <div style={{ display:'flex', flexWrap:'wrap', gap:4, marginBottom:10 }}>
                        {editor.inserts  > 0 && (
                          <span style={{ fontSize:10, padding:'2px 8px',
                            background:'rgba(0,255,136,0.1)',
                            border:'1px solid rgba(0,255,136,0.3)',
                            borderRadius:6, color:'#00ff88', fontWeight:600 }}>
                            +{editor.inserts} added
                          </span>
                        )}
                        {editor.deletes  > 0 && (
                          <span style={{ fontSize:10, padding:'2px 8px',
                            background:'rgba(255,45,85,0.1)',
                            border:'1px solid rgba(255,45,85,0.3)',
                            borderRadius:6, color:'#ff2d55', fontWeight:600 }}>
                            -{editor.deletes} deleted
                          </span>
                        )}
                        {editor.formats  > 0 && (
                          <span style={{ fontSize:10, padding:'2px 8px',
                            background:'rgba(0,212,255,0.1)',
                            border:'1px solid rgba(0,212,255,0.3)',
                            borderRadius:6, color:'#00d4ff', fontWeight:600 }}>
                            {editor.formats} formatted
                          </span>
                        )}
                        {editor.comments > 0 && (
                          <span style={{ fontSize:10, padding:'2px 8px',
                            background:'rgba(255,193,7,0.1)',
                            border:'1px solid rgba(255,193,7,0.3)',
                            borderRadius:6, color:'#ffc107', fontWeight:600 }}>
                            {editor.comments} comment{editor.comments !== 1 ? 's' : ''}
                          </span>
                        )}
                      </div>

                      {/* Date range */}
                      <div style={{ fontSize:11, color:'#475569', lineHeight:1.5 }}>
                        <div>First edit: {editor.first_edit}</div>
                        <div>Last edit:  {editor.last_edit}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Tab bar */}
              <div style={{ display:'flex', gap:4, padding:4,
                background:'rgba(255,255,255,0.03)',
                border:'1px solid rgba(255,255,255,0.06)',
                borderRadius:10, width:'fit-content' }}>
                {['summary','changes'].map(tab => (
                  <div key={tab} onClick={() => setActiveTab(tab)}
                    style={{ padding:'7px 16px', borderRadius:7, fontSize:12,
                      fontWeight:600, cursor:'pointer', textTransform:'capitalize',
                      transition:'all 0.2s',
                      color:      activeTab === tab ? '#a78bfa' : '#475569',
                      background: activeTab === tab ? 'rgba(124,58,237,0.15)' : 'transparent',
                      border:     activeTab === tab
                        ? '1px solid rgba(124,58,237,0.3)' : '1px solid transparent',
                    }}>{tab === 'summary' ? 'Summary' : 'All Changes'}</div>
                ))}
              </div>

              {/* All Changes Tab */}
              {activeTab === 'changes' && (
                <div>
                  {/* Filter buttons */}
                  <div style={{ display:'flex', gap:6, marginBottom:12, flexWrap:'wrap' }}>
                    {['ALL','INSERT','DELETE','FORMAT','COMMENT'].map(type => {
                      const c = type === 'ALL'
                        ? { color:'#e2e8f0', bg:'rgba(255,255,255,0.08)', border:'rgba(255,255,255,0.15)' }
                        : { color: TYPE_COLORS[type]?.color,
                            bg:    TYPE_COLORS[type]?.bg,
                            border:TYPE_COLORS[type]?.border };
                      const count = type === 'ALL'
                        ? data.total_changes
                        : data.changes?.filter(ch => ch.type === type).length || 0;
                      if (type !== 'ALL' && count === 0) return null;
                      return (
                        <div key={type} onClick={() => setFilter(type)}
                          style={{ padding:'4px 12px', borderRadius:8, cursor:'pointer',
                            fontSize:11, fontWeight:700, transition:'all 0.2s',
                            color:      filter === type ? '#fff' : c.color,
                            background: filter === type ? c.border : c.bg,
                            border:     `1px solid ${c.border}` }}>
                          {type} ({count})
                        </div>
                      );
                    })}
                  </div>

                  {/* Change list */}
                  <div style={{ display:'flex', flexDirection:'column', gap:6,
                    maxHeight:400, overflowY:'auto' }}>
                    {filteredChanges.length === 0 ? (
                      <div style={{ textAlign:'center', padding:20,
                        color:'#475569', fontSize:13 }}>
                        No changes of this type found
                      </div>
                    ) : (
                      filteredChanges.map((change, i) => {
                        const tc = TYPE_COLORS[change.type] || TYPE_COLORS.INSERT;
                        return (
                          <div key={i} style={{ padding:'10px 14px',
                            background: tc.bg,
                            border:     `1px solid ${tc.border}`,
                            borderRadius:8 }}>
                            <div style={{ display:'flex', alignItems:'center',
                              gap:10, marginBottom:4 }}>
                              <span style={{ fontSize:14 }}>{change.icon}</span>
                              <span style={{ fontSize:11, fontWeight:700,
                                color: tc.color, letterSpacing:0.5 }}>
                                {tc.label}
                              </span>
                              <span style={{ fontSize:12, fontWeight:600,
                                color:'#e2e8f0' }}>
                                by {change.author}
                              </span>
                              <span style={{ fontSize:11, color:'#475569',
                                marginLeft:'auto' }}>
                                {change.date}
                              </span>
                            </div>
                            {change.text && change.type !== 'FORMAT' && (
                              <div style={{ fontSize:12, color:'#94a3b8',
                                fontFamily:'JetBrains Mono,monospace',
                                background:'rgba(0,0,0,0.2)',
                                padding:'6px 10px', borderRadius:6,
                                wordBreak:'break-word', lineHeight:1.5,
                                borderLeft:`2px solid ${tc.color}` }}>
                                "{change.text}"
                              </div>
                            )}
                            {change.type === 'FORMAT' && (
                              <div style={{ fontSize:12, color:'#475569',
                                fontStyle:'italic' }}>
                                {change.text}
                              </div>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              )}

            </div>
          )}
        </div>
      )}
    </div>
  );
}
