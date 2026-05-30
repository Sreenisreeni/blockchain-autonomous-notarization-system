import React, { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { notarizationAPI } from '../services/api';
import toast from 'react-hot-toast';
import MetadataViewer from '../components/Certificate/MetadataViewer';
import TrackChangesViewer from '../components/Certificate/TrackChangesViewer';
import DiffViewer from '../components/Certificate/DiffViewer';
import RSIDViewer from '../components/Certificate/RSIDViewer';

const RESULT_CONFIG = {
  authentic: {
    icon:'✅', color:'#00ff88', shadow:'rgba(0,255,136,0.6)',
    bg:'linear-gradient(135deg,rgba(0,255,136,0.06),rgba(0,212,255,0.04))',
    border:'rgba(0,255,136,0.3)', title:'DOCUMENT AUTHENTIC',
  },
  tampered: {
    icon:'❌', color:'#ff2d55', shadow:'rgba(255,45,85,0.6)',
    bg:'linear-gradient(135deg,rgba(255,45,85,0.06),rgba(255,100,0,0.04))',
    border:'rgba(255,45,85,0.3)', title:'DOCUMENT TAMPERED',
  },
  not_found: {
    icon:'⚠️', color:'#ffc107', shadow:'rgba(255,193,7,0.6)',
    bg:'linear-gradient(135deg,rgba(255,193,7,0.06),rgba(255,150,0,0.04))',
    border:'rgba(255,193,7,0.3)', title:'DOCUMENT NOT FOUND',
  },
};

function getPostNotarizationWarning(result, forensicData) {
  if (!result || result.result_type !== 'authentic') return null;
  if (!result.notarized_at) return null;
  const warnings = [];
  const notarizedDate = new Date(result.notarized_at);
  const categories = forensicData?.metadata?.categories || [];
  let lastModified = null, lastModifiedBy = null, author = null;
  let revision = null, lastModifiedStr = null;

  for (const cat of categories) {
    for (const field of cat.fields || []) {
      const label = field.label?.toLowerCase() || '';
      if (label === 'last modified')    { lastModifiedStr = field.value; }
      if (label === 'last modified by') { lastModifiedBy  = field.value; }
      if (label === 'author')           { author          = field.value; }
      if (label === 'revision')         { revision        = parseInt(field.value) || 0; }
    }
  }
  if (lastModifiedStr) {
    try { lastModified = new Date(lastModifiedStr); } catch (e) {}
  }
  if (lastModified && lastModified > notarizedDate) {
    warnings.push({ icon:'📅', title:'File opened after notarization',
      detail:`Notarized: ${notarizedDate.toLocaleString('en-IN')}\nLast touched: ${lastModifiedStr}` });
  }
  if (revision && revision > 1) {
    warnings.push({ icon:'🔄', title:`Revision count: ${revision}`,
      detail:'File was opened and saved multiple times after creation' });
  }
  if (author && lastModifiedBy &&
      author.toLowerCase() !== lastModifiedBy.toLowerCase()) {
    warnings.push({ icon:'👤', title:'Opened by different person',
      detail:`Created by: ${author}\nLast opened by: ${lastModifiedBy}` });
  }
  return warnings.length > 0 ? warnings : null;
}

function downloadReport(result, forensicData) {
  if (!result) return;
  const rt  = result.result_type || 'authentic';
  const resultEmoji = rt === 'authentic' ? '✅ AUTHENTIC'
                    : rt === 'tampered'  ? '❌ TAMPERED'
                    : '⚠️ NOT FOUND';

  const categories = forensicData?.metadata?.categories || [];
  let author='', lastModBy='', revision='', wordCount='', created='', lastMod='';
  for (const cat of categories) {
    for (const f of cat.fields || []) {
      const l = f.label?.toLowerCase() || '';
      if (l==='author')           author    = f.value;
      if (l==='last modified by') lastModBy = f.value;
      if (l==='revision')         revision  = f.value;
      if (l==='word count')       wordCount = f.value;
      if (l==='created')          created   = f.value;
      if (l==='last modified')    lastMod   = f.value;
    }
  }
  const rsid = forensicData?.rsid || {};
  const tc   = forensicData?.track_changes || {};

  const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8"/>
  <title>Verification Report — ${result.document_name || 'Document'}</title>
  <style>
    body{font-family:Arial,sans-serif;max-width:800px;margin:0 auto;
         padding:40px;color:#1a1a2e;background:#fff}
    .header{text-align:center;border-bottom:3px solid #00d4ff;
            padding-bottom:20px;margin-bottom:30px}
    .logo{font-size:28px;font-weight:900;color:#00d4ff;letter-spacing:3px;margin-bottom:5px}
    .result-box{padding:20px;border-radius:10px;text-align:center;
                margin:20px 0;font-size:22px;font-weight:900;
                background:${rt==='authentic'?'#e8fff4':rt==='tampered'?'#fff0f3':'#fffbeb'};
                border:2px solid ${rt==='authentic'?'#00ff88':rt==='tampered'?'#ff2d55':'#ffc107'}}
    .section{margin:20px 0}
    .section-title{font-size:13px;font-weight:700;color:#00d4ff;
                   text-transform:uppercase;letter-spacing:1px;
                   border-bottom:1px solid #e0e0e0;padding-bottom:6px;margin-bottom:12px}
    .row{display:flex;gap:10px;margin:6px 0}
    .label{font-size:11px;color:#888;font-weight:600;text-transform:uppercase;min-width:160px}
    .value{font-size:12px;color:#1a1a2e;word-break:break-all}
    .hash{font-family:monospace;font-size:10px;background:#f5f5f5;
          padding:6px 10px;border-radius:4px;word-break:break-all;margin:4px 0}
    .tamper{background:#fff0f3;border:1px solid #ff2d55;border-radius:6px;
            padding:8px 12px;margin:5px 0;font-size:12px}
    .warning{background:#fffbeb;border:1px solid #ffc107;border-radius:8px;
             padding:14px;margin:10px 0;font-size:12px}
    .footer{margin-top:40px;text-align:center;font-size:11px;color:#999;
            border-top:1px solid #e0e0e0;padding-top:20px}
  </style>
</head>
<body>
  <div class="header">
    <div class="logo">⬡ BANS</div>
    <div style="font-size:13px;color:#666;letter-spacing:2px">
      BLOCKCHAIN AUTONOMOUS NOTARIZATION SYSTEM
    </div>
    <div style="font-size:12px;color:#666;margin-top:8px">VERIFICATION REPORT</div>
  </div>

  <div class="result-box">${resultEmoji}</div>

  <div class="section">
    <div class="section-title">Verification Details</div>
    <div class="row"><span class="label">Document</span>
      <span class="value">${result.document_name||'—'}</span></div>
    <div class="row"><span class="label">Verified At</span>
      <span class="value">${new Date().toLocaleString('en-IN')}</span></div>
    <div class="row"><span class="label">Result</span>
      <span class="value">${resultEmoji}</span></div>
  </div>

  <div class="section">
    <div class="section-title">Hash Comparison</div>
    <div class="row"><span class="label">Uploaded Hash</span></div>
    <div class="hash">${result.uploaded_hash||'—'}</div>
    <div class="row" style="margin-top:8px">
      <span class="label">Blockchain Hash</span></div>
    <div class="hash">${result.blockchain_hash||'—'}</div>
    <div class="row" style="margin-top:8px">
      <span class="label">Match</span>
      <span class="value">${result.uploaded_hash===result.blockchain_hash
        ?'✅ YES — Hashes match':'❌ NO — Hashes differ'}</span></div>
    ${result.tx_hash?`<div class="row"><span class="label">TX Hash</span>
      <div class="hash">${result.tx_hash}</div></div>`:''}
    ${result.notarized_at?`<div class="row"><span class="label">Notarized At</span>
      <span class="value">${new Date(result.notarized_at).toLocaleString('en-IN')}</span></div>`:''}
  </div>

  ${author||revision?`
  <div class="section">
    <div class="section-title">Forensic Summary</div>
    ${author?`<div class="row"><span class="label">Author</span>
      <span class="value">${author}</span></div>`:''}
    ${lastModBy?`<div class="row"><span class="label">Last Modified By</span>
      <span class="value">${lastModBy}</span></div>`:''}
    ${created?`<div class="row"><span class="label">Created</span>
      <span class="value">${created}</span></div>`:''}
    ${lastMod?`<div class="row"><span class="label">Last Modified</span>
      <span class="value">${lastMod}</span></div>`:''}
    ${revision?`<div class="row"><span class="label">Revision</span>
      <span class="value">${revision}</span></div>`:''}
    ${wordCount?`<div class="row"><span class="label">Word Count</span>
      <span class="value">${wordCount}</span></div>`:''}
    <div class="row"><span class="label">Editing Sessions</span>
      <span class="value">${rsid.total_sessions||'—'}</span></div>
    <div class="row"><span class="label">Track Changes</span>
      <span class="value">${tc.has_track_changes
        ?`Enabled — ${tc.editors?.join(', ')}`:'Not enabled'}</span></div>
  </div>`:''}

  ${rt==='tampered'?`
  <div class="section">
    <div class="section-title">Tamper Evidence</div>
    ${(result.tamper_reasons||['Hash mismatch — file content differs from blockchain record'])
      .map(r=>`<div class="tamper">⚠ ${r}</div>`).join('')}
  </div>`:''}

  <div class="footer">
    <div>Generated by BANS — Blockchain Autonomous Notarization System</div>
    <div style="margin-top:4px">
      Report generated: ${new Date().toLocaleString('en-IN')}
    </div>
  </div>
</body>
</html>`;

  const blob = new Blob([html], { type:'text/html' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href     = url;
  a.download = `BANS_Verification_${result.document_name||'report'}_${Date.now()}.html`;
  a.click();
  URL.revokeObjectURL(url);
}

export default function VerifyPage() {
  const [file,            setFile]            = useState(null);
  const [verifying,       setVerifying]       = useState(false);
  const [result,          setResult]          = useState(null);
  const [forensicData,    setForensicData]    = useState(null);
  const [hashInput,       setHashInput]       = useState('');
  const [showTamperPopup, setShowTamperPopup] = useState(false);

  const onDrop = useCallback(accepted => {
    if (accepted.length) {
      setFile(accepted[0]); setResult(null); setForensicData(null);
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop, multiple: false
  });

  const handleVerify = async () => {
    if (!file) return;
    setVerifying(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await notarizationAPI.verify(fd);
      setResult(res.data);
      setForensicData(res.data.forensic || null);
      if (res.data.result_type === 'authentic') {
        toast.success('✓ Document is authentic!');
      } else if (res.data.result_type === 'tampered') {
        toast.error('⚠ TAMPER DETECTED!');
        setTimeout(() => setShowTamperPopup(true), 600);
      } else {
        toast('⚠ Document not found in system', { icon:'🔍' });
      }
    } catch (err) {
      toast.error(err.response?.data?.error || 'Verification failed');
    } finally {
      setVerifying(false);
    }
  };

  const cfg          = result ? (RESULT_CONFIG[result.result_type] || RESULT_CONFIG.authentic) : null;
  const postWarnings = getPostNotarizationWarning(result, forensicData);

  // Badge config — yellow if post-notarization warning
  const badgeBg     = postWarnings ? 'rgba(255,193,7,0.1)' : (cfg ? 'rgba(0,255,136,0.1)' : '');
  const badgeBorder = postWarnings ? 'rgba(255,193,7,0.3)' : (cfg ? 'rgba(0,255,136,0.3)' : '');
  const badgeColor  = postWarnings ? '#ffc107' : (cfg ? cfg.color : '');
  const badgeText   = postWarnings ? 'ACCESSED AFTER NOTARIZATION' : 'VERIFIED ON BLOCKCHAIN';

  return (
    <div style={{ display:'flex', flexDirection:'column', gap:24 }}>

      {/* Tamper Popup */}
      {showTamperPopup && result?.result_type === 'tampered' && (
        <div style={{ position:'fixed', top:0, left:0, right:0, bottom:0,
          background:'rgba(0,0,0,0.7)', backdropFilter:'blur(6px)',
          display:'flex', alignItems:'center', justifyContent:'center',
          zIndex:9999, padding:20 }}
          onClick={() => setShowTamperPopup(false)}>
          <div style={{ background:'#0d1117',
            border:'1.5px solid rgba(255,45,85,0.5)',
            borderRadius:16, padding:32, maxWidth:520, width:'100%',
            boxShadow:'0 0 60px rgba(255,45,85,0.3)',
            animation:'slideUp 0.3s cubic-bezier(0.175,0.885,0.32,1.275)' }}
            onClick={e => e.stopPropagation()}>
            <div style={{ textAlign:'center', marginBottom:24 }}>
              <div style={{ fontSize:48, marginBottom:10 }}>❌</div>
              <div style={{ fontFamily:'Orbitron,sans-serif', fontSize:14,
                fontWeight:900, color:'#ff2d55', letterSpacing:2,
                textShadow:'0 0 20px rgba(255,45,85,0.6)', marginBottom:8 }}>
                DOCUMENT TAMPERED
              </div>
              <div style={{ fontSize:13, color:'#94a3b8' }}>
                Here is why this document was flagged
              </div>
            </div>
            <div style={{ display:'flex', flexDirection:'column', gap:8, marginBottom:24 }}>
              {result.tamper_reasons?.length > 0
                ? result.tamper_reasons.map((reason, i) => (
                    <div key={i} style={{ padding:'10px 14px',
                      background:'rgba(255,45,85,0.06)',
                      border:'1px solid rgba(255,45,85,0.2)',
                      borderRadius:8, display:'flex', gap:10 }}>
                      <span style={{ color:'#ff2d55', fontSize:14, flexShrink:0 }}>⚠</span>
                      <span style={{ fontSize:13, color:'#e2e8f0', lineHeight:1.5 }}>
                        {reason}
                      </span>
                    </div>
                  ))
                : (
                  <div style={{ padding:'10px 14px',
                    background:'rgba(255,45,85,0.06)',
                    border:'1px solid rgba(255,45,85,0.2)',
                    borderRadius:8, fontSize:13, color:'#e2e8f0' }}>
                    ⚠ Hash mismatch — the file content differs from the blockchain record
                  </div>
                )}
            </div>
            <div style={{ display:'flex', flexDirection:'column', gap:6, marginBottom:24 }}>
              {[
                { label:'Uploaded Hash',   value: result.uploaded_hash,   color:'#00ffea' },
                { label:'Blockchain Hash', value: result.blockchain_hash, color:'#ff2d55' },
              ].map(({ label, value, color }) => (
                <div key={label} style={{ padding:'8px 12px',
                  background:'rgba(0,0,0,0.3)', borderRadius:8,
                  border:'1px solid rgba(255,255,255,0.05)' }}>
                  <div style={{ fontSize:10, color:'#475569', marginBottom:3,
                    textTransform:'uppercase', letterSpacing:1 }}>{label}</div>
                  <div style={{ fontFamily:'JetBrains Mono,monospace', fontSize:10,
                    color, wordBreak:'break-all' }}>{value}</div>
                </div>
              ))}
            </div>
            <div style={{ display:'flex', gap:10 }}>
              <button onClick={() => setShowTamperPopup(false)}
                style={{ flex:1, padding:'10px 0',
                  background:'rgba(255,45,85,0.15)',
                  border:'1px solid rgba(255,45,85,0.4)',
                  borderRadius:8, color:'#ff2d55', fontWeight:700,
                  fontSize:12, cursor:'pointer',
                  fontFamily:'Orbitron,sans-serif', letterSpacing:1 }}>
                VIEW FORENSIC REPORT
              </button>
              <button onClick={() => setShowTamperPopup(false)}
                style={{ padding:'10px 20px',
                  background:'rgba(255,255,255,0.05)',
                  border:'1px solid rgba(255,255,255,0.1)',
                  borderRadius:8, color:'#475569', fontWeight:600,
                  fontSize:12, cursor:'pointer' }}>
                CLOSE
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Page header */}
      <div style={{ display:'flex', alignItems:'center', gap:16 }}>
        <div style={{ fontFamily:'Orbitron,sans-serif', fontSize:12,
          fontWeight:700, letterSpacing:2, textTransform:'uppercase' }}>
          Verify Document
        </div>
        <div style={{ flex:1, height:1,
          background:'linear-gradient(90deg,rgba(0,212,255,0.3),transparent)' }} />
      </div>

      {/* Upload + Result */}
      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:20 }}>

        {/* Left */}
        <div className="glass-card" style={{ padding:28 }}>
          <div style={{ fontFamily:'Orbitron,sans-serif', fontSize:11,
            fontWeight:700, color:'#475569', letterSpacing:1,
            textTransform:'uppercase', marginBottom:20 }}>
            Upload Document to Verify
          </div>
          <div {...getRootProps()} style={{
            border:`2px dashed ${isDragActive?'#00d4ff':'rgba(0,212,255,0.3)'}`,
            borderRadius:14, padding:'40px 20px', textAlign:'center',
            cursor:'pointer',
            background: isDragActive?'rgba(0,212,255,0.06)':'rgba(0,212,255,0.02)',
            transition:'all 0.3s' }}>
            <input {...getInputProps()} />
            <div style={{ fontSize:36, marginBottom:12,
              filter:'drop-shadow(0 0 10px rgba(0,212,255,0.4))' }}>🔍</div>
            <div style={{ fontFamily:'Orbitron,sans-serif', fontSize:12,
              fontWeight:700, color:'#00d4ff', marginBottom:8, letterSpacing:1 }}>
              {isDragActive ? 'Drop to Verify' : 'Drop Document Here'}
            </div>
            <p style={{ fontSize:13, color:'#475569' }}>
              System will re-hash and compare against blockchain
            </p>
          </div>

          {file && (
            <div style={{ marginTop:16, padding:'14px 18px',
              background:'rgba(0,212,255,0.04)',
              border:'1px solid rgba(0,212,255,0.2)', borderRadius:10,
              display:'flex', alignItems:'center', gap:12 }}>
              <span style={{ fontSize:24 }}>📋</span>
              <div style={{ flex:1 }}>
                <div style={{ fontSize:13, fontWeight:600,
                  color:'#e2e8f0' }}>{file.name}</div>
                <div style={{ fontSize:11, color:'#475569', marginTop:2 }}>
                  {(file.size/1024/1024).toFixed(2)} MB · {file.type}
                </div>
              </div>
              <div style={{ color:'#00ff88' }}>✓</div>
            </div>
          )}

          <div style={{ display:'flex', gap:10, marginTop:16 }}>
            <button className="btn-primary" style={{ flex:1 }}
              onClick={handleVerify} disabled={!file || verifying}>
              {verifying ? '🔍 VERIFYING...' : '✦ VERIFY INTEGRITY'}
            </button>
            {file && (
              <button className="btn-secondary"
                onClick={() => { setFile(null); setResult(null); setForensicData(null); }}>
                ✕
              </button>
            )}
          </div>
        </div>

        {/* Right — Result */}
        <div className="glass-card" style={{ padding:28 }}>
          <div style={{ fontFamily:'Orbitron,sans-serif', fontSize:11,
            fontWeight:700, color:'#475569', letterSpacing:1,
            textTransform:'uppercase', marginBottom:20 }}>
            Verification Result
          </div>

          {!result ? (
            <div style={{ textAlign:'center', padding:'50px 20px', color:'#475569' }}>
              <div style={{ fontSize:44, marginBottom:14, opacity:0.2 }}>🔍</div>
              <div style={{ fontSize:13, fontWeight:600 }}>Awaiting document...</div>
              <div style={{ fontSize:12, marginTop:6, lineHeight:1.5 }}>
                Upload a document to verify its blockchain record
              </div>
            </div>
          ) : (
            <div style={{ display:'flex', flexDirection:'column', gap:12 }}>

              {/* Main result */}
              <div style={{ borderRadius:14, padding:24,
                background: cfg.bg, border:`1px solid ${cfg.border}` }}>
                <div style={{ textAlign:'center', marginBottom:20 }}>
                  <div style={{ fontSize:52, marginBottom:12 }}>{cfg.icon}</div>
                  <div style={{ fontFamily:'Orbitron,sans-serif', fontSize:16,
                    fontWeight:900, color: cfg.color,
                    textShadow:`0 0 20px ${cfg.shadow}`, marginBottom:8 }}>
                    {cfg.title}
                  </div>
                  <div style={{ fontSize:13, color:'#94a3b8', marginBottom:12 }}>
                    {result.message}
                  </div>
                  {/* Badge — yellow if post-notarization */}
                  {result.result_type !== 'not_found' && (
                    <div style={{ display:'inline-block', padding:'4px 14px',
                      background: result.result_type==='authentic' ? badgeBg : 'rgba(255,45,85,0.1)',
                      border:`1px solid ${result.result_type==='authentic' ? badgeBorder : 'rgba(255,45,85,0.3)'}`,
                      borderRadius:20, fontSize:10, fontWeight:700,
                      color: result.result_type==='authentic' ? badgeColor : '#ff2d55',
                      fontFamily:'Orbitron,sans-serif', letterSpacing:1 }}>
                      {result.result_type==='authentic'
                        ? badgeText
                        : 'HASH MISMATCH DETECTED'}
                    </div>
                  )}
                </div>

                <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
                  {result.result_type === 'not_found' ? (
                    <div style={{ padding:'14px',
                      background:'rgba(255,193,7,0.06)',
                      border:'1px solid rgba(255,193,7,0.2)', borderRadius:8,
                      fontSize:13, color:'#ffc107', lineHeight:1.6 }}>
                      This document has not been notarized through this system.
                    </div>
                  ) : (
                    [
                      { label:'Document',        value: result.document_name },
                      { label:'Uploaded Hash',   value: result.uploaded_hash,   color:'#00ffea' },
                      { label:'Blockchain Hash', value: result.blockchain_hash,
                        color: result.result_type==='authentic' ? '#00ff88' : '#ff2d55' },
                      result.tx_hash && { label:'TX Hash', value: result.tx_hash, color:'#a78bfa' },
                      result.notarized_at && { label:'Notarized At',
                        value: new Date(result.notarized_at).toLocaleString('en-IN') },
                    ].filter(Boolean).map(({ label, value, color='#e2e8f0' }) => (
                      <div key={label} style={{ padding:'10px 14px',
                        background:'rgba(0,0,0,0.2)', borderRadius:8,
                        border:'1px solid rgba(255,255,255,0.05)' }}>
                        <div style={{ fontSize:10, color:'#475569', letterSpacing:1,
                          textTransform:'uppercase', marginBottom:4 }}>{label}</div>
                        <div style={{ fontFamily:'JetBrains Mono,monospace',
                          fontSize:11, color, wordBreak:'break-all',
                          lineHeight:1.4 }}>{value}</div>
                      </div>
                    ))
                  )}

                  {result.result_type === 'tampered' && (
                    <button onClick={() => setShowTamperPopup(true)}
                      style={{ padding:'8px', background:'rgba(255,45,85,0.1)',
                        border:'1px solid rgba(255,45,85,0.3)', borderRadius:8,
                        color:'#ff2d55', fontSize:12, cursor:'pointer',
                        fontWeight:600, marginTop:4 }}>
                      ⚠ View Why It Was Tampered
                    </button>
                  )}
                </div>
              </div>

              {/* Post-notarization warning */}
              {postWarnings && postWarnings.length > 0 && (
                <div style={{ borderRadius:12, padding:18,
                  background:'rgba(255,193,7,0.05)',
                  border:'1px solid rgba(255,193,7,0.3)' }}>
                  <div style={{ display:'flex', alignItems:'center',
                    gap:8, marginBottom:12 }}>
                    <span style={{ fontSize:16 }}>⚠️</span>
                    <div style={{ fontFamily:'Orbitron,sans-serif', fontSize:10,
                      fontWeight:700, color:'#ffc107', letterSpacing:1,
                      textTransform:'uppercase' }}>
                      Post-Notarization Activity Detected
                    </div>
                  </div>
                  <div style={{ fontSize:12, color:'#94a3b8',
                    lineHeight:1.6, marginBottom:12 }}>
                    Content is unchanged ✅ — but the file was opened or
                    touched after notarization.
                  </div>
                  <div style={{ display:'flex', flexDirection:'column', gap:6 }}>
                    {postWarnings.map((w, i) => (
                      <div key={i} style={{ padding:'8px 12px',
                        background:'rgba(255,193,7,0.06)',
                        border:'1px solid rgba(255,193,7,0.15)',
                        borderRadius:8, display:'flex', gap:10 }}>
                        <span style={{ fontSize:14, flexShrink:0 }}>{w.icon}</span>
                        <div>
                          <div style={{ fontSize:12, fontWeight:600,
                            color:'#ffc107', marginBottom:2 }}>{w.title}</div>
                          <div style={{ fontSize:11, color:'#94a3b8',
                            lineHeight:1.5, whiteSpace:'pre-line' }}>
                            {w.detail}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div style={{ marginTop:10, fontSize:11,
                    color:'#475569', lineHeight:1.5 }}>
                    💡 If you did not open this file after notarization —
                    someone else may have accessed it.
                  </div>
                </div>
              )}

              {/* Download button */}
              {result.result_type !== 'not_found' && (
                <button onClick={() => downloadReport(result, forensicData)}
                  style={{ padding:'12px',
                    background:'linear-gradient(135deg,rgba(0,212,255,0.1),rgba(124,58,237,0.1))',
                    border:'1px solid rgba(0,212,255,0.3)',
                    borderRadius:10, color:'#00d4ff', fontSize:12,
                    fontWeight:700, cursor:'pointer',
                    fontFamily:'Orbitron,sans-serif', letterSpacing:1,
                    transition:'all 0.2s' }}>
                  📄 DOWNLOAD VERIFICATION REPORT
                </button>
              )}

            </div>
          )}
        </div>
      </div>

      {/* Forensic Analysis */}
      {file && result && result.result_type !== 'not_found' && (
        <div style={{ display:'flex', flexDirection:'column', gap:16 }}>
          <div style={{ display:'flex', alignItems:'center', gap:16 }}>
            <div style={{ fontFamily:'Orbitron,sans-serif', fontSize:11,
              fontWeight:700, letterSpacing:2, textTransform:'uppercase',
              color: result.result_type==='tampered' ? '#ff2d55' : '#00d4ff' }}>
              {result.result_type==='tampered'
                ? '⚠ Complete Forensic Analysis' : '🔍 Document Analysis'}
            </div>
            <div style={{ flex:1, height:1,
              background:`linear-gradient(90deg,${
                result.result_type==='tampered'
                  ?'rgba(255,45,85,0.4)':'rgba(0,212,255,0.3)'},transparent)` }} />
          </div>
          {['Layer 1 — WHO modified + WHEN (Metadata)',
            'Layer 2 — ALL editors history (Track Changes)',
            'Layer 3 — WHAT exactly was changed (Text Diff)',
            'Layer 4 — HOW MANY editing sessions (RSID Analysis)'].map((label, i) => (
            <div key={i}>
              <div style={{ fontSize:11, color:'#475569', fontWeight:600,
                fontFamily:'Orbitron,sans-serif', letterSpacing:1,
                textTransform:'uppercase', marginBottom:8, paddingLeft:4 }}>
                {label}
              </div>
              {i===0 && <MetadataViewer file={file} />}
              {i===1 && <TrackChangesViewer file={file} />}
              {i===2 && <DiffViewer file={file} documentId={result?.document_id}
                          isAuthentic={result?.result_type==='authentic'} />}
              {i===3 && <RSIDViewer file={file} />}
            </div>
          ))}
        </div>
      )}

      {/* Not found explanation */}
      {result?.result_type === 'not_found' && (
        <div style={{ padding:'16px 20px',
          background:'rgba(255,193,7,0.05)',
          border:'1px solid rgba(255,193,7,0.2)',
          borderRadius:12, fontSize:13, color:'#ffc107', lineHeight:1.8 }}>
          <strong>ℹ What does "Not Found" mean?</strong><br/>
          This document was never uploaded and notarized through this system.
          To verify a document it must first be notarized here.
        </div>
      )}

      {/* Manual hash lookup */}
      <div className="glass-card" style={{ padding:24 }}>
        <div style={{ fontFamily:'Orbitron,sans-serif', fontSize:11,
          fontWeight:700, color:'#475569', letterSpacing:1,
          textTransform:'uppercase', marginBottom:16 }}>
          Manual Hash Lookup
        </div>
        <div style={{ display:'flex', gap:12 }}>
          <input className="neon-input"
            placeholder="Enter SHA-256 document hash..."
            value={hashInput}
            onChange={e => setHashInput(e.target.value)}
            style={{ fontFamily:'JetBrains Mono,monospace', fontSize:12 }} />
          <button className="btn-primary"
            onClick={() => toast('Hash lookup requires blockchain connection',
              { icon:'🔍' })}>
            🔍 Lookup
          </button>
        </div>
      </div>

      <style>{`
        @keyframes slideUp {
          from { transform:scale(0.85); opacity:0 }
          to   { transform:scale(1);    opacity:1 }
        }
      `}</style>
    </div>
  );
}
