import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { notarizationAPI } from '../services/api';
import toast from 'react-hot-toast';

const RESULT_CONFIG = {
  authentic: { icon:'✅', color:'#00ff88', bg:'rgba(0,255,136,0.06)',
    border:'rgba(0,255,136,0.3)', title:'DOCUMENT AUTHENTIC' },
  tampered:  { icon:'❌', color:'#ff2d55', bg:'rgba(255,45,85,0.06)',
    border:'rgba(255,45,85,0.3)', title:'DOCUMENT TAMPERED' },
  not_found: { icon:'⚠️', color:'#ffc107', bg:'rgba(255,193,7,0.06)',
    border:'rgba(255,193,7,0.3)', title:'DOCUMENT NOT FOUND' },
};

function generatePDF(log) {
  const rt  = log.result_type || 'authentic';
  const cfg = RESULT_CONFIG[rt];
  const forensic  = log.forensic_data || {};
  const metadata  = forensic.metadata?.categories || [];
  const rsid      = forensic.rsid || {};
  const tc        = forensic.track_changes || {};

  // Extract metadata fields
  let author = '', lastModBy = '', revision = '', wordCount = '', created = '', lastMod = '';
  for (const cat of metadata) {
    for (const f of cat.fields || []) {
      const l = f.label?.toLowerCase() || '';
      if (l === 'author')           author    = f.value;
      if (l === 'last modified by') lastModBy = f.value;
      if (l === 'revision')         revision  = f.value;
      if (l === 'word count')       wordCount = f.value;
      if (l === 'created')          created   = f.value;
      if (l === 'last modified')    lastMod   = f.value;
    }
  }

  const resultEmoji = rt === 'authentic' ? '✅ AUTHENTIC'
                    : rt === 'tampered'  ? '❌ TAMPERED'
                    : '⚠️ NOT FOUND';

  const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8"/>
  <title>Verification Report — ${log.document_name || 'Document'}</title>
  <style>
    body { font-family: Arial, sans-serif; max-width: 800px; margin: 0 auto;
           padding: 40px; color: #1a1a2e; background: #fff; }
    .header { text-align: center; border-bottom: 3px solid #00d4ff;
              padding-bottom: 20px; margin-bottom: 30px; }
    .logo { font-size: 28px; font-weight: 900; color: #00d4ff;
            letter-spacing: 3px; margin-bottom: 5px; }
    .subtitle { font-size: 13px; color: #666; letter-spacing: 2px; }
    .result-box { padding: 20px; border-radius: 10px; text-align: center;
                  margin: 20px 0; font-size: 22px; font-weight: 900;
                  background: ${rt === 'authentic' ? '#e8fff4'
                               : rt === 'tampered' ? '#fff0f3' : '#fffbeb'};
                  border: 2px solid ${rt === 'authentic' ? '#00ff88'
                               : rt === 'tampered' ? '#ff2d55' : '#ffc107'}; }
    .section { margin: 20px 0; }
    .section-title { font-size: 13px; font-weight: 700; color: #00d4ff;
                     text-transform: uppercase; letter-spacing: 1px;
                     border-bottom: 1px solid #e0e0e0; padding-bottom: 6px;
                     margin-bottom: 12px; }
    .row { display: flex; gap: 10px; margin: 6px 0; }
    .label { font-size: 11px; color: #888; font-weight: 600;
             text-transform: uppercase; min-width: 160px; }
    .value { font-size: 12px; color: #1a1a2e; word-break: break-all; }
    .hash { font-family: monospace; font-size: 10px; background: #f5f5f5;
            padding: 6px 10px; border-radius: 4px; word-break: break-all; }
    .warning { background: #fffbeb; border: 1px solid #ffc107;
               border-radius: 8px; padding: 14px; margin: 10px 0; }
    .tamper-reason { background: #fff0f3; border: 1px solid #ff2d55;
                     border-radius: 6px; padding: 8px 12px; margin: 5px 0;
                     font-size: 12px; }
    .footer { margin-top: 40px; text-align: center; font-size: 11px;
              color: #999; border-top: 1px solid #e0e0e0; padding-top: 20px; }
  </style>
</head>
<body>
  <div class="header">
    <div class="logo">⬡ BANS</div>
    <div class="subtitle">BLOCKCHAIN AUTONOMOUS NOTARIZATION SYSTEM</div>
    <div style="font-size:12px;color:#666;margin-top:8px">
      VERIFICATION REPORT
    </div>
  </div>

  <div class="result-box">${resultEmoji}</div>

  <div class="section">
    <div class="section-title">Verification Details</div>
    <div class="row"><span class="label">Document</span>
      <span class="value">${log.document_name || '—'}</span></div>
    <div class="row"><span class="label">Verified By</span>
      <span class="value">${log.verified_by_name || '—'}</span></div>
    <div class="row"><span class="label">Verified At</span>
      <span class="value">${new Date(log.verified_at).toLocaleString('en-IN')}</span></div>
    <div class="row"><span class="label">Result</span>
      <span class="value">${resultEmoji}</span></div>
  </div>

  <div class="section">
    <div class="section-title">Hash Comparison</div>
    <div class="row"><span class="label">Uploaded Hash</span></div>
    <div class="hash">${log.uploaded_hash || '—'}</div>
    <div class="row" style="margin-top:8px">
      <span class="label">Blockchain Hash</span></div>
    <div class="hash">${log.blockchain_hash || '—'}</div>
    <div class="row" style="margin-top:8px">
      <span class="label">Match</span>
      <span class="value">${log.uploaded_hash === log.blockchain_hash
        ? '✅ YES — Hashes match' : '❌ NO — Hashes differ'}</span></div>
  </div>

  ${author || revision ? `
  <div class="section">
    <div class="section-title">Forensic Summary</div>
    ${author    ? `<div class="row"><span class="label">Author</span>
                   <span class="value">${author}</span></div>` : ''}
    ${lastModBy ? `<div class="row"><span class="label">Last Modified By</span>
                   <span class="value">${lastModBy}</span></div>` : ''}
    ${created   ? `<div class="row"><span class="label">Created</span>
                   <span class="value">${created}</span></div>` : ''}
    ${lastMod   ? `<div class="row"><span class="label">Last Modified</span>
                   <span class="value">${lastMod}</span></div>` : ''}
    ${revision  ? `<div class="row"><span class="label">Revision Count</span>
                   <span class="value">${revision}</span></div>` : ''}
    ${wordCount ? `<div class="row"><span class="label">Word Count</span>
                   <span class="value">${wordCount}</span></div>` : ''}
    <div class="row"><span class="label">Editing Sessions</span>
      <span class="value">${rsid.total_sessions || '—'}</span></div>
    <div class="row"><span class="label">Track Changes</span>
      <span class="value">${tc.has_track_changes
        ? `Enabled — ${tc.editors?.join(', ')}` : 'Not enabled'}</span></div>
  </div>` : ''}

  ${rt === 'tampered' ? `
  <div class="section">
    <div class="section-title">Tamper Evidence</div>
    ${(log.forensic_data?.tamper_reasons || [
        'Hash mismatch — file content differs from blockchain record'
      ]).map(r => `<div class="tamper-reason">⚠ ${r}</div>`).join('')}
  </div>` : ''}

  <div class="footer">
    <div>Generated by BANS — Blockchain Autonomous Notarization System</div>
    <div style="margin-top:4px">
      Report generated: ${new Date().toLocaleString('en-IN')}
    </div>
    <div style="margin-top:4px;color:#00d4ff">
      This report is cryptographically verifiable on the blockchain
    </div>
  </div>
</body>
</html>`;

  const blob = new Blob([html], { type: 'text/html' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href     = url;
  a.download = `BANS_Verification_${log.document_name || 'report'}_${Date.now()}.html`;
  a.click();
  URL.revokeObjectURL(url);
}

export default function VerificationDetailPage() {
  const { id }    = useParams();
  const navigate  = useNavigate();
  const [log,     setLog]     = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      try {
        const res = await notarizationAPI.verificationDetail(id);
        setLog(res.data);
      } catch (err) {
        toast.error('Failed to load verification detail');
        navigate('/history');
      } finally {
        setLoading(false);
      }
    };
    fetch();
  }, [id]);

  if (loading) return (
    <div style={{ textAlign:'center', padding:'60px', color:'#475569' }}>
      Loading...
    </div>
  );
  if (!log) return null;

  const rt  = log.result_type || 'authentic';
  const cfg = RESULT_CONFIG[rt] || RESULT_CONFIG.authentic;
  const forensic  = log.forensic_data || {};
  const metadata  = forensic.metadata?.categories || [];
  const rsid      = forensic.rsid || {};
  const tc        = forensic.track_changes || {};

  return (
    <div style={{ display:'flex', flexDirection:'column', gap:20 }}>

      {/* Back button */}
      <div style={{ display:'flex', alignItems:'center', gap:16 }}>
        <button onClick={() => navigate('/history')}
          style={{ padding:'8px 16px', background:'rgba(255,255,255,0.05)',
            border:'1px solid rgba(255,255,255,0.1)', borderRadius:8,
            color:'#94a3b8', fontSize:12, cursor:'pointer', fontWeight:600 }}>
          ← Back to History
        </button>
        <div style={{ fontFamily:'Orbitron,sans-serif', fontSize:12,
          fontWeight:700, letterSpacing:2, textTransform:'uppercase' }}>
          Verification Detail
        </div>
        <div style={{ flex:1, height:1,
          background:'linear-gradient(90deg,rgba(0,212,255,0.3),transparent)' }} />
        {/* Download button */}
        <button onClick={() => generatePDF(log)}
          style={{ padding:'8px 20px',
            background:'linear-gradient(135deg,#00d4ff,#7c3aed)',
            border:'none', borderRadius:8, color:'#fff',
            fontSize:12, fontWeight:700, cursor:'pointer',
            fontFamily:'Orbitron,sans-serif', letterSpacing:1 }}>
          📄 DOWNLOAD REPORT
        </button>
      </div>

      {/* Result card */}
      <div className="glass-card" style={{ padding:28 }}>
        <div style={{ borderRadius:14, padding:24,
          background: cfg.bg, border:`1px solid ${cfg.border}`,
          textAlign:'center', marginBottom:20 }}>
          <div style={{ fontSize:48, marginBottom:10 }}>{cfg.icon}</div>
          <div style={{ fontFamily:'Orbitron,sans-serif', fontSize:18,
            fontWeight:900, color: cfg.color,
            textShadow:`0 0 20px ${cfg.color}60`, marginBottom:8 }}>
            {cfg.title}
          </div>
          <div style={{ fontSize:13, color:'#94a3b8' }}>
            {new Date(log.verified_at).toLocaleString('en-IN')}
          </div>
        </div>

        {/* Details grid */}
        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:10 }}>
          {[
            { label:'Document',      value: log.document_name },
            { label:'Verified By',   value: log.verified_by_name },
            { label:'Uploaded Hash', value: log.uploaded_hash,   color:'#00ffea' },
            { label:'Blockchain Hash', value: log.blockchain_hash,
              color: rt === 'authentic' ? '#00ff88' : '#ff2d55' },
            log.blockchain_hash && {
              label:'Hash Match',
              value: log.uploaded_hash === log.blockchain_hash
                ? '✅ Hashes match' : '❌ Hashes differ',
              color: log.uploaded_hash === log.blockchain_hash ? '#00ff88' : '#ff2d55'
            },
          ].filter(Boolean).map(({ label, value, color='#e2e8f0' }) => (
            <div key={label} style={{ padding:'12px 14px',
              background:'rgba(0,0,0,0.2)', borderRadius:8,
              border:'1px solid rgba(255,255,255,0.05)' }}>
              <div style={{ fontSize:10, color:'#475569', letterSpacing:1,
                textTransform:'uppercase', marginBottom:4 }}>{label}</div>
              <div style={{ fontFamily:'JetBrains Mono,monospace',
                fontSize:11, color, wordBreak:'break-all', lineHeight:1.4 }}>
                {value || '—'}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Forensic report */}
      {metadata.length > 0 && (
        <div className="glass-card" style={{ padding:28 }}>
          <div style={{ fontFamily:'Orbitron,sans-serif', fontSize:11,
            fontWeight:700, color:'#00d4ff', letterSpacing:2,
            textTransform:'uppercase', marginBottom:20 }}>
            🔍 Forensic Report — Saved at verification time
          </div>

          {/* Metadata */}
          {metadata.map((cat, ci) => (
            <div key={ci} style={{ marginBottom:16,
              background:'rgba(0,0,0,0.2)',
              border:'1px solid rgba(255,255,255,0.06)', borderRadius:8 }}>
              <div style={{ padding:'8px 14px',
                borderBottom:'1px solid rgba(255,255,255,0.06)',
                fontSize:12, fontWeight:600, color:'#94a3b8' }}>
                {cat.icon} {cat.category}
              </div>
              {cat.fields?.map((f, fi) => (
                <div key={fi} style={{ display:'grid',
                  gridTemplateColumns:'160px 1fr', gap:8,
                  padding:'6px 14px',
                  background: f.highlight
                    ? 'rgba(255,193,7,0.05)' : 'transparent',
                  borderLeft: f.highlight
                    ? '2px solid rgba(255,193,7,0.5)'
                    : '2px solid transparent' }}>
                  <div style={{ fontSize:10, color:'#475569',
                    fontWeight:600, textTransform:'uppercase',
                    letterSpacing:0.5 }}>{f.label}</div>
                  <div style={{ fontSize:11,
                    color: f.highlight ? '#ffc107' : '#e2e8f0',
                    wordBreak:'break-all', lineHeight:1.5 }}>
                    {f.value}
                  </div>
                </div>
              ))}
            </div>
          ))}

          {/* RSID */}
          {rsid.total_sessions && (
            <div style={{ background:'rgba(0,255,234,0.04)',
              border:'1px solid rgba(0,255,234,0.15)', borderRadius:8,
              padding:'12px 16px', marginBottom:12 }}>
              <div style={{ fontSize:12, fontWeight:600,
                color:'#00ffea', marginBottom:6 }}>
                🔬 RSID — {rsid.total_sessions} editing session(s)
              </div>
              {rsid.suspicious && rsid.suspicious_reasons?.map((r, i) => (
                <div key={i} style={{ fontSize:11, color:'#ff6b8a',
                  padding:'2px 0' }}>⚠ {r}</div>
              ))}
            </div>
          )}

          {/* Track Changes */}
          {tc.has_track_changes && (
            <div style={{ background:'rgba(167,139,250,0.04)',
              border:'1px solid rgba(167,139,250,0.15)', borderRadius:8,
              padding:'12px 16px' }}>
              <div style={{ fontSize:12, fontWeight:600,
                color:'#a78bfa', marginBottom:6 }}>
                👥 Track Changes — {tc.editors?.length} editor(s)
              </div>
              {tc.editors?.map((e, i) => (
                <div key={i} style={{ fontSize:11, color:'#e2e8f0',
                  padding:'2px 0' }}>• {e}</div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tamper reasons */}
      {rt === 'tampered' && (
        <div className="glass-card" style={{ padding:28 }}>
          <div style={{ fontFamily:'Orbitron,sans-serif', fontSize:11,
            fontWeight:700, color:'#ff2d55', letterSpacing:2,
            textTransform:'uppercase', marginBottom:16 }}>
            ⚠ Tamper Evidence
          </div>
          <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
            {(forensic.tamper_reasons || [
              'Hash mismatch — file content differs from blockchain record'
            ]).map((r, i) => (
              <div key={i} style={{ padding:'10px 14px',
                background:'rgba(255,45,85,0.06)',
                border:'1px solid rgba(255,45,85,0.2)',
                borderRadius:8, display:'flex', gap:10 }}>
                <span style={{ color:'#ff2d55', flexShrink:0 }}>⚠</span>
                <span style={{ fontSize:13, color:'#e2e8f0',
                  lineHeight:1.5 }}>{r}</span>
              </div>
            ))}
          </div>
        </div>
      )}

    </div>
  );
}
