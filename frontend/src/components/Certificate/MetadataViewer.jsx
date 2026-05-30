/**
 * MetadataViewer — NEW COMPONENT, add to UploadPage or VerifyPage.
 * Zero changes to existing components.
 *
 * Usage — add to UploadPage.jsx after the file preview:
 *   import MetadataViewer from '../components/Certificate/MetadataViewer';
 *   <MetadataViewer file={file} />
 */

import React, { useState, useEffect } from 'react';
import axios from 'axios';

export default function MetadataViewer({ file }) {
  const [metadata,  setMetadata]  = useState(null);
  const [loading,   setLoading]   = useState(false);
  const [expanded,  setExpanded]  = useState(true);

  useEffect(() => {
    if (!file) { setMetadata(null); return; }

    const fetch = async () => {
      setLoading(true);
      try {
        const token = localStorage.getItem('access_token');
        const fd = new FormData();
        fd.append('file', file);
        const res = await axios.post('/api/documents/metadata/', fd, {
          headers: {
            'Content-Type': 'multipart/form-data',
            Authorization: `Bearer ${token}`,
          }
        });
        setMetadata(res.data);
      } catch (err) {
        console.log('Metadata fetch error:', err);
      } finally {
        setLoading(false);
      }
    };
    fetch();
  }, [file]);

  if (!file) return null;

  return (
    <div style={{ marginTop:12, border:'1px solid rgba(0,212,255,0.2)',
      borderRadius:12, overflow:'hidden', transition:'all 0.3s' }}>

      {/* Header — click to expand/collapse */}
      <div onClick={() => setExpanded(!expanded)}
        style={{ padding:'12px 16px', background:'rgba(0,212,255,0.06)',
          display:'flex', alignItems:'center', gap:10, cursor:'pointer',
          borderBottom: expanded ? '1px solid rgba(0,212,255,0.15)' : 'none' }}>
        <span style={{ fontSize:14 }}>🔍</span>
        <span style={{ fontSize:13, fontWeight:600, color:'#00d4ff',
          fontFamily:'Orbitron,sans-serif', letterSpacing:1, fontSize:11,
          textTransform:'uppercase', flex:1 }}>
          Document Metadata
        </span>
        {loading && (
          <span style={{ fontSize:11, color:'#475569' }}>Extracting...</span>
        )}
        {!loading && metadata && (
          <span style={{ fontSize:11, color:'#475569' }}>
            {metadata.categories?.length} categories found
          </span>
        )}
        <span style={{ color:'#475569', fontSize:12,
          transform: expanded ? 'rotate(180deg)' : 'rotate(0deg)',
          transition:'transform 0.2s', display:'inline-block' }}>▼</span>
      </div>

      {/* Body */}
      {expanded && (
        <div style={{ padding:16, background:'rgba(0,0,0,0.2)',
          display:'flex', flexDirection:'column', gap:12 }}>

          {loading && (
            <div style={{ textAlign:'center', padding:'20px 0',
              color:'#475569', fontSize:13 }}>
              Extracting metadata from document...
            </div>
          )}

          {!loading && !metadata && (
            <div style={{ textAlign:'center', padding:'20px 0',
              color:'#475569', fontSize:13 }}>
              No metadata available
            </div>
          )}

          {!loading && metadata && metadata.categories?.map((cat, ci) => (
            <div key={ci} style={{ background:'rgba(255,255,255,0.03)',
              border:'1px solid rgba(255,255,255,0.06)', borderRadius:10,
              overflow:'hidden' }}>

              {/* Category header */}
              <div style={{ padding:'8px 14px', background:'rgba(0,212,255,0.05)',
                borderBottom:'1px solid rgba(255,255,255,0.06)',
                display:'flex', alignItems:'center', gap:8 }}>
                <span style={{ fontSize:14 }}>{cat.icon}</span>
                <span style={{ fontSize:12, fontWeight:600, color:'#94a3b8',
                  letterSpacing:0.5 }}>{cat.category}</span>
              </div>

              {/* Fields */}
              <div style={{ padding:'8px 0' }}>
                {cat.fields?.map((field, fi) => (
                  <div key={fi} style={{
                    display:'grid', gridTemplateColumns:'160px 1fr',
                    gap:8, padding:'6px 14px',
                    background: field.highlight
                      ? 'rgba(255,193,7,0.06)'
                      : fi % 2 === 0 ? 'transparent' : 'rgba(255,255,255,0.02)',
                    borderLeft: field.highlight
                      ? '2px solid rgba(255,193,7,0.5)'
                      : '2px solid transparent',
                  }}>
                    <div style={{ fontSize:11, color:'#475569',
                      fontWeight:600, letterSpacing:0.5,
                      textTransform:'uppercase', paddingTop:1,
                      wordBreak:'break-word' }}>
                      {field.label}
                    </div>
                    <div style={{
                      fontSize:12,
                      color: field.highlight ? '#ffc107'
                        : field.value?.startsWith('http') ? '#00d4ff'
                        : '#e2e8f0',
                      fontFamily: field.label === 'GPS Coordinates'
                        || field.label === 'SHA-256 Hash'
                        ? 'JetBrains Mono,monospace' : 'inherit',
                      wordBreak:'break-all', lineHeight:1.5,
                    }}>
                      {field.value?.startsWith('http') ? (
                        <a href={field.value} target="_blank" rel="noreferrer"
                          style={{ color:'#00d4ff' }}>
                          {field.value}
                        </a>
                      ) : field.value}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}

          {/* Privacy warning if GPS found */}
          {!loading && metadata?.categories?.some(c => c.category?.includes('GPS')) && (
            <div style={{ padding:'10px 14px',
              background:'rgba(255,45,85,0.06)',
              border:'1px solid rgba(255,45,85,0.3)',
              borderRadius:10, fontSize:12,
              color:'#ff2d55', lineHeight:1.6 }}>
              ⚠ <strong>Privacy Warning:</strong> This image contains GPS location data.
              Anyone who receives this file can see exactly where the photo was taken.
              Consider removing EXIF data before sharing sensitive documents.
            </div>
          )}

        </div>
      )}
    </div>
  );
}
