import React, { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { useNavigate } from 'react-router-dom';
import { documentsAPI } from '../services/api';
import toast from 'react-hot-toast';
import FakeDetector from '../components/Certificate/FakeDetector';

function SectionHeader({ title, badge }) {
  return (
    <div style={{ display:'flex', alignItems:'center', gap:16, marginBottom:20 }}>
      <div style={{ fontFamily:'Orbitron,sans-serif', fontSize:12, fontWeight:700,
        letterSpacing:2, textTransform:'uppercase', whiteSpace:'nowrap' }}>{title}</div>
      <div style={{ flex:1, height:1, background:'linear-gradient(90deg,rgba(0,212,255,0.3),transparent)' }} />
      {badge && <div style={{ padding:'3px 12px', background:'rgba(0,212,255,0.1)',
        border:'1px solid rgba(0,212,255,0.3)', borderRadius:20, fontSize:11,
        fontWeight:700, color:'#00d4ff', letterSpacing:1 }}>{badge}</div>}
    </div>
  );
}

export default function UploadPage() {
  const [file,        setFile]        = useState(null);
  const [uploading,   setUploading]   = useState(false);
  const [progress,    setProgress]    = useState(0);
  const [uploadedDoc, setUploadedDoc] = useState(null);
  const navigate = useNavigate();

  const onDrop = useCallback(acceptedFiles => {
    if (acceptedFiles.length) {
      setFile(acceptedFiles[0]);
      setUploadedDoc(null);
      setProgress(0);
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    multiple: false,
    accept: {
      'application/pdf': ['.pdf'],
      'application/msword': ['.doc'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
      'image/*': ['.jpg','.jpeg','.png'],
    }
  });

  const handleUpload = async () => {
    if (!file) return;
    setUploading(true);
    setProgress(10);
    const formData = new FormData();
    formData.append('file', file);
    formData.append('title', file.name);
    try {
      setProgress(40);
      const res = await documentsAPI.upload(formData);
      setProgress(100);
      setUploadedDoc(res.data.document);
      toast.success(res.data.message || 'Document uploaded successfully!');
    } catch (err) {
      toast.error(err.response?.data?.file?.[0] || 'Upload failed');
      setProgress(0);
    } finally {
      setUploading(false);
    }
  };

  const formatSize = (bytes) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024*1024) return (bytes/1024).toFixed(1) + ' KB';
    return (bytes/1024/1024).toFixed(2) + ' MB';
  };

  return (
    <div style={{ display:'flex', flexDirection:'column', gap:24 }}>
      <SectionHeader title="Upload Document" badge="STEP 1 OF 3" />

      <div style={{ display:'grid', gridTemplateColumns:'1fr 340px', gap:20, flexWrap:'wrap' }}>

        {/* Drop zone card */}
        <div className="glass-card" style={{ padding:28 }}>
          <div style={{ fontSize:11, fontWeight:700, color:'#475569', letterSpacing:1,
            textTransform:'uppercase', fontFamily:'Orbitron,sans-serif', marginBottom:20 }}>
            Drop Zone
          </div>

          {/* Dropzone */}
          <div {...getRootProps()} style={{
            border: `2px dashed ${isDragActive ? '#00d4ff' : 'rgba(0,212,255,0.3)'}`,
            borderRadius:16, padding:'50px 30px', textAlign:'center', cursor:'pointer',
            background: isDragActive ? 'rgba(0,212,255,0.06)' : 'rgba(0,212,255,0.02)',
            transition:'all 0.3s',
            boxShadow: isDragActive ? '0 0 40px rgba(0,212,255,0.1)' : 'none',
          }}>
            <input {...getInputProps()} />
            <div style={{ fontSize:44, marginBottom:14,
              filter:`drop-shadow(0 0 12px rgba(0,212,255,${isDragActive ? 0.8 : 0.4}))` }}>
              📄
            </div>
            <div style={{ fontFamily:'Orbitron,sans-serif', fontSize:13, fontWeight:700,
              color:'#00d4ff', marginBottom:8, letterSpacing:1 }}>
              {isDragActive ? 'DROP IT!' : 'Drop Document Here'}
            </div>
            <p style={{ fontSize:13, color:'#475569' }}>PDF, DOCX, JPG, PNG · Max 50MB</p>
            <p style={{ fontSize:12, color:'#475569', marginTop:8 }}>
              or <span style={{ color:'#00d4ff' }}>browse files</span>
            </p>
          </div>

          {/* File preview */}
          {file && (
            <div style={{ marginTop:20 }}>
              <div style={{ padding:'16px 20px', background:'rgba(0,212,255,0.04)',
                border:'1px solid rgba(0,212,255,0.2)', borderRadius:12,
                display:'flex', alignItems:'flex-start', gap:14 }}>
                <div style={{ fontSize:30 }}>📋</div>
                <div style={{ flex:1 }}>
                  <div style={{ fontFamily:'JetBrains Mono,monospace', fontSize:13,
                    color:'#e2e8f0', fontWeight:500, wordBreak:'break-all' }}>{file.name}</div>
                  <div style={{ fontSize:12, color:'#475569', marginTop:3 }}>
                    {formatSize(file.size)} · {file.type}
                  </div>
                </div>
                <div style={{ color:'#00ff88', fontSize:18 }}>✓</div>
              </div>

              {/* Progress bar */}
              {progress > 0 && (
                <div style={{ marginTop:16 }}>
                  <div style={{ display:'flex', justifyContent:'space-between', marginBottom:6 }}>
                    <span style={{ fontSize:12, color:'#475569', fontWeight:600 }}>Progress</span>
                    <span style={{ fontSize:12, fontFamily:'JetBrains Mono,monospace',
                      color:'#00d4ff' }}>{progress}%</span>
                  </div>
                  <div style={{ background:'rgba(255,255,255,0.05)', borderRadius:4,
                    height:6, overflow:'hidden' }}>
                    <div style={{ height:'100%', width:`${progress}%`,
                      background:'linear-gradient(90deg,#00d4ff,#00ffea)',
                      borderRadius:4, transition:'width 0.4s ease',
                      boxShadow:'0 0 10px #00d4ff' }} />
                  </div>
                </div>
              )}

              {/* Fake Detector — auto-analyzes image files */}
              <FakeDetector file={file} />

              {/* Upload buttons */}
              <div style={{ display:'flex', gap:12, marginTop:16 }}>
                <button className="btn-primary" style={{ flex:1 }}
                  onClick={handleUpload} disabled={uploading || !!uploadedDoc}>
                  {uploading ? 'UPLOADING...' : uploadedDoc ? '✓ UPLOADED' : '⬆ UPLOAD TO IPFS'}
                </button>
                <button className="btn-secondary"
                  onClick={() => { setFile(null); setProgress(0); setUploadedDoc(null); }}>
                  ✕
                </button>
              </div>
            </div>
          )}

          {/* Success result */}
          {uploadedDoc && (
            <div style={{ marginTop:20, padding:20, background:'rgba(0,255,136,0.04)',
              border:'1px solid rgba(0,255,136,0.25)', borderRadius:12 }}>
              <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:16 }}>
                <div style={{ width:32, height:32, background:'rgba(0,255,136,0.15)',
                  border:'2px solid #00ff88', borderRadius:'50%', display:'flex',
                  alignItems:'center', justifyContent:'center', fontSize:14,
                  boxShadow:'0 0 15px rgba(0,255,136,0.4)' }}>✓</div>
                <div style={{ fontFamily:'Orbitron,sans-serif', fontSize:13, fontWeight:700,
                  color:'#00ff88' }}>UPLOADED & HASHED</div>
              </div>
              {[
                { label:'SHA-256 Hash', value: uploadedDoc.sha256_hash },
                { label:'IPFS CID',     value: uploadedDoc.ipfs_cid },
              ].map(({ label, value }) => (
                <div key={label} style={{ marginBottom:10, padding:'10px 14px',
                  background:'rgba(0,212,255,0.04)', border:'1px solid rgba(0,212,255,0.12)',
                  borderRadius:8 }}>
                  <div style={{ fontSize:10, color:'#475569', letterSpacing:1,
                    textTransform:'uppercase', marginBottom:4 }}>{label}</div>
                  <div className="hash-text">{value}</div>
                </div>
              ))}
              <button className="btn-primary" style={{ width:'100%', marginTop:4 }}
                onClick={() => navigate('/notarize', { state: { document: uploadedDoc } })}>
                ◈ PROCEED TO NOTARIZE
              </button>
            </div>
          )}
        </div>

        {/* Right panel */}
        <div style={{ display:'flex', flexDirection:'column', gap:16 }}>
          {/* Process steps */}
          <div className="glass-card" style={{ padding:24 }}>
            <div style={{ fontFamily:'Orbitron,sans-serif', fontSize:10, fontWeight:700,
              letterSpacing:1, color:'#475569', marginBottom:16, textTransform:'uppercase' }}>
              Process Flow
            </div>
            {[
              { num:1, title:'Select Document', desc:'PDF, DOCX or image file',         color:'#00d4ff', border:'rgba(0,212,255,0.4)' },
              { num:2, title:'SHA-256 Hashing', desc:'Computed server-side',             color:'#00d4ff', border:'rgba(0,212,255,0.4)' },
              { num:3, title:'IPFS Upload',     desc:'Pinned to decentralized storage',  color:'#00d4ff', border:'rgba(0,212,255,0.4)' },
              { num:4, title:'Blockchain Ready',desc:'Hash written to smart contract',   color:'#00ff88', border:'rgba(0,255,136,0.4)' },
            ].map(({ num, title, desc, color, border }, i, arr) => (
              <div key={num} style={{ display:'flex', gap:14, paddingBottom: i < arr.length-1 ? 18 : 0,
                position:'relative' }}>
                {i < arr.length-1 && <div style={{ position:'absolute', left:14, top:30, bottom:0,
                  width:1, background:`linear-gradient(180deg,${color}66,transparent)` }} />}
                <div style={{ width:30, height:30, borderRadius:'50%', border:`2px solid ${border}`,
                  background:`${color}22`, display:'flex', alignItems:'center', justifyContent:'center',
                  fontSize:11, fontWeight:700, flexShrink:0, boxShadow:`0 0 10px ${border}` }}>
                  {num}
                </div>
                <div style={{ paddingTop:4 }}>
                  <div style={{ fontSize:13, fontWeight:600, color:'#e2e8f0', marginBottom:2 }}>{title}</div>
                  <div style={{ fontSize:11, color:'#475569', fontFamily:'JetBrains Mono,monospace' }}>{desc}</div>
                </div>
              </div>
            ))}
          </div>

          {/* Supported formats */}
          <div className="glass-card" style={{ padding:20 }}>
            <div style={{ fontFamily:'Orbitron,sans-serif', fontSize:10, fontWeight:700,
              color:'#475569', marginBottom:12, letterSpacing:1, textTransform:'uppercase' }}>
              Supported Formats
            </div>
            <div style={{ display:'flex', flexWrap:'wrap', gap:8 }}>
              {[
                { ext:'PDF',  color:'#00d4ff' },
                { ext:'DOCX', color:'#a78bfa' },
                { ext:'JPG',  color:'#00ffea' },
                { ext:'PNG',  color:'#00ff88' },
              ].map(({ ext, color }) => (
                <span key={ext} style={{ padding:'4px 12px',
                  background:`${color}1a`, border:`1px solid ${color}44`,
                  borderRadius:6, fontSize:12, fontWeight:700, color }}>{ext}</span>
              ))}
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
