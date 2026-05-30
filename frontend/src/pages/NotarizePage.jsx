import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { documentsAPI, notarizationAPI } from '../services/api';
import toast from 'react-hot-toast';
import CertificateButton from '../components/Certificate/CertificateButton';

export default function NotarizePage() {
  const location = useLocation();
  const navigate  = useNavigate();
  const [documents,  setDocuments]  = useState([]);
  const [selected,   setSelected]   = useState(location.state?.document || null);
  const [notarizing, setNotarizing] = useState(false);
  const [result,     setResult]     = useState(null);

  useEffect(() => {
    documentsAPI.list().then(res => {
      const eligible = res.data.filter(d => d.status !== 'notarized');
      setDocuments(eligible);
    }).catch(() => {});
  }, []);

  // ── Cancel clears selection AND clears navigation state ──────────
  const handleCancel = () => {
    setSelected(null);
    window.history.replaceState({}, document.title);
  };

  const handleNotarize = async () => {
    if (!selected) return;
    setNotarizing(true);
    try {
      const res = await notarizationAPI.notarize(selected.id);
      setResult(res.data.record || res.data);
      toast.success('Document notarized on blockchain!');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Notarization failed');
    } finally {
      setNotarizing(false);
    }
  };

  const HashField = ({ label, value, color = '#00ffea' }) => (
    <div style={{ padding:'12px 16px', background:'rgba(0,212,255,0.04)',
      border:'1px solid rgba(0,212,255,0.12)', borderRadius:10 }}>
      <div style={{ fontSize:10, color:'#475569', letterSpacing:1,
        textTransform:'uppercase', marginBottom:6 }}>{label}</div>
      <div style={{ fontFamily:'JetBrains Mono,monospace', fontSize:12,
        color, wordBreak:'break-all', lineHeight:1.5 }}>{value || '—'}</div>
    </div>
  );

  return (
    <div style={{ display:'flex', flexDirection:'column', gap:24 }}>

      {/* Page header */}
      <div style={{ display:'flex', alignItems:'center', gap:16 }}>
        <div style={{ fontFamily:'Orbitron,sans-serif', fontSize:12, fontWeight:700,
          letterSpacing:2, textTransform:'uppercase' }}>Notarize Document</div>
        <div style={{ flex:1, height:1,
          background:'linear-gradient(90deg,rgba(0,212,255,0.3),transparent)' }} />
        {result && (
          <div style={{ padding:'4px 14px', background:'rgba(0,255,136,0.1)',
            border:'1px solid rgba(0,255,136,0.3)', borderRadius:20, fontSize:11,
            fontWeight:700, color:'#00ff88', letterSpacing:1 }}>⬡ CERTIFIED</div>
        )}
      </div>

      {!result ? (
        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:20 }}>

          {/* Left — select document */}
          <div className="glass-card" style={{ padding:28 }}>
            <div style={{ fontFamily:'Orbitron,sans-serif', fontSize:11, fontWeight:700,
              color:'#475569', letterSpacing:1, textTransform:'uppercase', marginBottom:16 }}>
              Select Document to Notarize
            </div>

            {/* Selected file preview */}
            {selected && (
              <div style={{ padding:'14px 18px', background:'rgba(0,212,255,0.06)',
                border:'1px solid rgba(0,212,255,0.3)', borderRadius:12, marginBottom:16 }}>
                <div style={{ display:'flex', alignItems:'flex-start',
                  justifyContent:'space-between', gap:10 }}>
                  <div style={{ flex:1 }}>
                    <div style={{ fontSize:13, fontWeight:600,
                      color:'#e2e8f0', marginBottom:4 }}>
                      {selected.original_filename}
                    </div>
                    <div className="hash-text" style={{ fontSize:11, marginTop:4 }}>
                      {selected.sha256_hash}
                    </div>
                    <div style={{ fontSize:11, color:'#475569', marginTop:4 }}>
                      {selected.file_size_display}
                    </div>
                  </div>
                  {/* Cancel button inside preview */}
                  <button
                    onClick={handleCancel}
                    title="Remove selection"
                    style={{ padding:'4px 10px', background:'rgba(255,45,85,0.1)',
                      border:'1px solid rgba(255,45,85,0.3)', borderRadius:6,
                      color:'#ff2d55', fontSize:11, cursor:'pointer',
                      fontWeight:700, flexShrink:0, lineHeight:1 }}>
                    ✕ Cancel
                  </button>
                </div>
              </div>
            )}

            {/* Document list */}
            {documents.length > 0 ? (
              <div style={{ display:'flex', flexDirection:'column', gap:8,
                maxHeight:260, overflowY:'auto' }}>
                {documents.map(doc => (
                  <div key={doc.id}
                    style={{ padding:'12px 16px', borderRadius:10,
                      background: selected?.id === doc.id
                        ? 'rgba(0,212,255,0.1)' : 'rgba(255,255,255,0.02)',
                      border: `1px solid ${selected?.id === doc.id
                        ? 'rgba(0,212,255,0.4)' : 'rgba(255,255,255,0.06)'}`,
                      transition:'all 0.2s',
                      display:'flex', alignItems:'center', gap:10 }}>

                    {/* Clickable area */}
                    <div onClick={() => setSelected(doc)}
                      style={{ flex:1, cursor:'pointer' }}>
                      <div style={{ fontSize:13, fontWeight:600,
                        color:'#e2e8f0' }}>{doc.original_filename}</div>
                      <div style={{ fontSize:11, color:'#475569',
                        marginTop:2 }}>{doc.file_size_display}</div>
                    </div>

                    {/* Delete button */}
                    <button
                      onClick={async (e) => {
                        e.stopPropagation();
                        if (!window.confirm(
                          `Delete "${doc.original_filename}"? This cannot be undone.`
                        )) return;
                        try {
                          await documentsAPI.delete(doc.id);
                          setDocuments(prev => prev.filter(d => d.id !== doc.id));
                          if (selected?.id === doc.id) handleCancel();
                          toast.success('Document deleted');
                        } catch (err) {
                          toast.error(
                            err.response?.data?.error || 'Delete failed'
                          );
                        }
                      }}
                      title="Delete this document"
                      style={{ padding:'4px 8px',
                        background:'rgba(255,45,85,0.08)',
                        border:'1px solid rgba(255,45,85,0.2)',
                        borderRadius:6, color:'#ff2d55', fontSize:11,
                        cursor:'pointer', fontWeight:700, flexShrink:0 }}>
                      🗑
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ textAlign:'center', padding:'30px 0', color:'#475569' }}>
                <div style={{ fontSize:30, marginBottom:10, opacity:0.3 }}>📄</div>
                <div style={{ fontSize:13 }}>No documents ready to notarize</div>
                <button className="btn-secondary" style={{ marginTop:14, fontSize:12 }}
                  onClick={() => navigate('/upload')}>⬆ Upload First</button>
              </div>
            )}

            {/* Action buttons */}
            <div style={{ display:'flex', gap:10, marginTop:20 }}>
              <button className="btn-primary" style={{ flex:1 }}
                onClick={handleNotarize} disabled={!selected || notarizing}>
                {notarizing ? '⛓ RECORDING ON BLOCKCHAIN...' : '◈ NOTARIZE ON BLOCKCHAIN'}
              </button>
              {selected && (
                <button
                  onClick={handleCancel}
                  style={{ padding:'10px 16px', background:'rgba(255,45,85,0.08)',
                    border:'1px solid rgba(255,45,85,0.25)', borderRadius:8,
                    color:'#ff2d55', fontSize:12, cursor:'pointer', fontWeight:600 }}>
                  ✕
                </button>
              )}
            </div>
          </div>

          {/* Right — info panel */}
          <div style={{ display:'flex', flexDirection:'column', gap:16 }}>
            <div className="glass-card" style={{ padding:24 }}>
              <div style={{ fontFamily:'Orbitron,sans-serif', fontSize:10, fontWeight:700,
                color:'#475569', letterSpacing:1, textTransform:'uppercase',
                marginBottom:16 }}>
                What Happens
              </div>
              {[
                { icon:'1', title:'Hash Lookup',        desc:'Your document SHA-256 hash is retrieved',  color:'#00d4ff' },
                { icon:'2', title:'Smart Contract',     desc:'notarizeDocument() called on Ethereum',    color:'#a78bfa' },
                { icon:'3', title:'Transaction Mined',  desc:'Hash permanently recorded on blockchain',  color:'#00ff88' },
                { icon:'4', title:'Certificate Issued', desc:'Notarization record saved to database',    color:'#00ff88' },
              ].map(({ icon, title, desc, color }, i, arr) => (
                <div key={icon} style={{ display:'flex', gap:12,
                  paddingBottom: i < arr.length-1 ? 16 : 0, position:'relative' }}>
                  {i < arr.length-1 && (
                    <div style={{ position:'absolute', left:13, top:28, bottom:0,
                      width:1,
                      background:`linear-gradient(180deg,${color}66,transparent)` }} />
                  )}
                  <div style={{ width:28, height:28, borderRadius:'50%',
                    background:`${color}22`, border:`2px solid ${color}66`,
                    display:'flex', alignItems:'center', justifyContent:'center',
                    fontSize:11, fontWeight:700, flexShrink:0 }}>
                    {icon}
                  </div>
                  <div style={{ paddingTop:2 }}>
                    <div style={{ fontSize:13, fontWeight:600,
                      color:'#e2e8f0' }}>{title}</div>
                    <div style={{ fontSize:11, color:'#475569' }}>{desc}</div>
                  </div>
                </div>
              ))}
            </div>

            <div className="glass-card" style={{ padding:20,
              background:'rgba(255,193,7,0.03)',
              border:'1px solid rgba(255,193,7,0.15)' }}>
              <div style={{ fontSize:11, color:'#ffc107',
                fontWeight:600, marginBottom:8 }}>
                ⚠ Note on Blockchain
              </div>
              <div style={{ fontSize:12, color:'#94a3b8', lineHeight:1.5 }}>
                When Ganache is running, transactions are real Ethereum calls.
                Without Ganache, the system simulates blockchain data for demo purposes.
              </div>
            </div>
          </div>

        </div>
      ) : (
        /* Result view */
        <div style={{ display:'grid', gridTemplateColumns:'1fr 280px', gap:20 }}>

          <div style={{ display:'flex', flexDirection:'column', gap:16 }}>

            <div className="glass-card" style={{ padding:24,
              background:'linear-gradient(135deg,rgba(0,255,136,0.06),rgba(0,212,255,0.03))',
              border:'1px solid rgba(0,255,136,0.3)' }}>
              <div style={{ display:'flex', alignItems:'center', gap:14 }}>
                <div style={{ width:52, height:52, background:'rgba(0,255,136,0.15)',
                  border:'2px solid #00ff88', borderRadius:'50%', display:'flex',
                  alignItems:'center', justifyContent:'center', fontSize:22,
                  boxShadow:'0 0 25px rgba(0,255,136,0.4)', flexShrink:0 }}>✓</div>
                <div>
                  <div style={{ fontFamily:'Orbitron,sans-serif', fontSize:15,
                    fontWeight:900, color:'#00ff88',
                    textShadow:'0 0 20px rgba(0,255,136,0.6)', marginBottom:4 }}>
                    NOTARIZATION SUCCESSFUL
                  </div>
                  <div style={{ fontSize:13, color:'#94a3b8' }}>
                    Document recorded on Ethereum blockchain · Block confirmed
                  </div>
                </div>
              </div>
            </div>

            <div className="glass-card" style={{ padding:24 }}>
              <div style={{ fontFamily:'Orbitron,sans-serif', fontSize:10, fontWeight:700,
                color:'#475569', letterSpacing:1, textTransform:'uppercase',
                marginBottom:16 }}>
                Cryptographic Details
              </div>
              <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
                <HashField label="Document Hash (SHA-256)" value={result.document_hash} />
                <HashField label="Blockchain Transaction Hash"
                  value={result.tx_hash} color="#a78bfa" />
                <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:10 }}>
                  <HashField label="IPFS CID"     value={result.ipfs_cid}       color="#00ffea" />
                  <HashField label="Block Number"
                    value={result.block_number?.toLocaleString()} color="#00d4ff" />
                  <HashField label="Gas Used"
                    value={result.gas_used?.toLocaleString()} color="#a78bfa" />
                  <HashField label="Notarized At"
                    value={result.notarized_at
                      ? new Date(result.notarized_at).toLocaleString('en-IN') : ''} />
                </div>
              </div>
            </div>

            <div style={{ display:'flex', gap:12 }}>
              <button className="btn-primary" style={{ flex:1 }}
                onClick={() => navigate('/verify')}>✦ Verify This Document</button>
              <CertificateButton
                notarizationId={result.id}
                documentName={result.document_name}
              />
              <button className="btn-secondary"
                onClick={() => navigate('/history')}>⊞ View History</button>
            </div>

          </div>

          <div style={{ display:'flex', flexDirection:'column', gap:16 }}>
            <div className="glass-card" style={{ padding:24, textAlign:'center' }}>
              <div style={{ fontFamily:'Orbitron,sans-serif', fontSize:10, fontWeight:700,
                color:'#475569', marginBottom:16, letterSpacing:1,
                textTransform:'uppercase' }}>
                Certificate QR
              </div>
              <div style={{ display:'flex', alignItems:'center', justifyContent:'center',
                padding:16, background:'rgba(255,255,255,0.96)', borderRadius:12,
                boxShadow:'0 0 25px rgba(0,212,255,0.2)' }}>
                <svg width="120" height="120" viewBox="0 0 140 140">
                  <rect width="140" height="140" fill="white"/>
                  <rect x="10" y="10" width="50" height="50" rx="4" fill="none" stroke="#000" strokeWidth="3"/>
                  <rect x="20" y="20" width="30" height="30" rx="2" fill="#000"/>
                  <rect x="80" y="10" width="50" height="50" rx="4" fill="none" stroke="#000" strokeWidth="3"/>
                  <rect x="90" y="20" width="30" height="30" rx="2" fill="#000"/>
                  <rect x="10" y="80" width="50" height="50" rx="4" fill="none" stroke="#000" strokeWidth="3"/>
                  <rect x="20" y="90" width="30" height="30" rx="2" fill="#000"/>
                  <rect x="70" y="70" width="8" height="8" fill="#000"/>
                  <rect x="82" y="70" width="8" height="8" fill="#000"/>
                  <rect x="94" y="70" width="8" height="8" fill="#000"/>
                  <rect x="70" y="82" width="8" height="8" fill="#000"/>
                  <rect x="94" y="94" width="8" height="8" fill="#000"/>
                  <rect x="106" y="82" width="8" height="8" fill="#000"/>
                  <rect x="118" y="70" width="8" height="8" fill="#000"/>
                </svg>
              </div>
              <div style={{ marginTop:10, fontSize:11, color:'#475569',
                fontFamily:'JetBrains Mono,monospace' }}>Scan to verify</div>
            </div>

            {result.simulated && (
              <div style={{ padding:'10px 14px', background:'rgba(255,193,7,0.06)',
                border:'1px solid rgba(255,193,7,0.2)', borderRadius:10,
                fontSize:11, color:'#ffc107', lineHeight:1.5 }}>
                ⚠ Simulated blockchain data. Start Ganache + deploy contract
                for real transactions.
              </div>
            )}
          </div>

        </div>
      )}

    </div>
  );
}