import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { documentsAPI, notarizationAPI } from '../services/api';

const StatCard = ({ label, value, color, sub }) => (
  <div className="glass-card" style={{ padding:'20px 24px', cursor:'default' }}>
    <div style={{ fontSize:11, fontWeight:700, color:'#475569', letterSpacing:1,
      textTransform:'uppercase', marginBottom:8 }}>{label}</div>
    <div style={{ fontFamily:'Orbitron,sans-serif', fontSize:26, fontWeight:700,
      color, textShadow:`0 0 20px ${color}88` }}>{value}</div>
    {sub && <div style={{ fontSize:12, color:'#475569', marginTop:4 }}>{sub}</div>}
  </div>
);

const FeatureCard = ({ icon, title, desc, color, borderColor }) => (
  <div className="glass-card" style={{ padding:24, textAlign:'center', transition:'all 0.3s', cursor:'default' }}>
    <div style={{ width:56, height:56, borderRadius:14, display:'flex', alignItems:'center',
      justifyContent:'center', fontSize:24, margin:'0 auto 16px',
      background:`${color}1a`, border:`1px solid ${borderColor}` }}>
      {icon}
    </div>
    <div style={{ fontFamily:'Orbitron,sans-serif', fontSize:11, fontWeight:700,
      letterSpacing:1, color, marginBottom:8 }}>{title}</div>
    <p style={{ fontSize:13, color:'#94a3b8', lineHeight:1.5, fontWeight:400 }}>{desc}</p>
  </div>
);

export default function HomePage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState({ docs: 0, notarized: 0 });

  useEffect(() => {
    documentsAPI.list().then(res => {
      const docs = res.data;
      setStats({
        docs: docs.length,
        notarized: docs.filter(d => d.status === 'notarized').length,
      });
    }).catch(() => {});
  }, []);

  const features = [
    { icon:'⛓', title:'BLOCKCHAIN SECURITY',  color:'#00d4ff', borderColor:'rgba(0,212,255,0.3)',
      desc:'SHA-256 hashes recorded immutably on Ethereum. Zero possibility of retroactive tampering.' },
    { icon:'◎', title:'IPFS STORAGE',          color:'#a78bfa', borderColor:'rgba(124,58,237,0.3)',
      desc:'Decentralized content-addressed storage. No single point of failure.' },
    { icon:'🪪', title:'NATIONAL eID AUTH',    color:'#00ffea', borderColor:'rgba(0,255,234,0.3)',
      desc:'Cryptographic identity verification using government-issued National eID with PKI.' },
    { icon:'🛡', title:'TAMPER-PROOF DOCS',    color:'#00ff88', borderColor:'rgba(0,255,136,0.3)',
      desc:'Any document modification changes the hash instantly. Cryptographic proof of integrity.' },
  ];

  return (
    <div style={{ display:'flex', flexDirection:'column', gap:24 }}>

      {/* Hero */}
      <div className="glass-card" style={{ padding:48,
        background:'linear-gradient(135deg,rgba(0,212,255,0.05),rgba(10,18,40,0.9),rgba(124,58,237,0.05))',
        border:'1px solid rgba(0,212,255,0.3)' }}>
        <div style={{ display:'flex', gap:40, flexWrap:'wrap', alignItems:'flex-start' }}>
          <div style={{ flex:1, minWidth:260 }}>
            <div style={{ display:'inline-flex', alignItems:'center', gap:8, padding:'6px 14px',
              background:'rgba(0,212,255,0.08)', border:'1px solid rgba(0,212,255,0.2)',
              borderRadius:20, fontSize:11, fontWeight:700, color:'#00d4ff',
              letterSpacing:1, marginBottom:20 }}>
              ⬡ POWERED BY ETHEREUM + IPFS
            </div>
            <div style={{ fontFamily:'Orbitron,sans-serif', fontSize:26, fontWeight:900,
              lineHeight:1.2, marginBottom:12 }}>
              <span style={{ background:'linear-gradient(90deg,#00d4ff,#00ffea,#7c3aed)',
                WebkitBackgroundClip:'text', WebkitTextFillColor:'transparent',
                filter:'drop-shadow(0 0 20px rgba(0,212,255,0.5))' }}>
                Blockchain<br/>Autonomous<br/>Notarization
              </span>
            </div>
            <p style={{ fontSize:14, color:'#94a3b8', lineHeight:1.6, maxWidth:500,
              marginBottom:28, fontWeight:400 }}>
              Tamper-proof document certification using National eID authentication.
              Every document is cryptographically hashed, stored on IPFS, and recorded
              immutably on the Ethereum blockchain.
            </p>
            <div style={{ display:'flex', gap:12, flexWrap:'wrap' }}>
              <button className="btn-primary" onClick={() => navigate('/upload')}>
                ⬆ Upload Document
              </button>
              <button className="btn-secondary" onClick={() => navigate('/verify')}>
                ✦ Verify Document
              </button>
            </div>
          </div>

          {/* Live info cards */}
          <div style={{ display:'flex', flexDirection:'column', gap:12, minWidth:180, flexShrink:0 }}>
            {[
              { label:'NETWORK',   value:'Ethereum',    color:'#00ff88',  bg:'rgba(0,255,136,0.05)',  border:'rgba(0,255,136,0.15)' },
              { label:'YOUR DOCS', value: stats.docs,   color:'#00d4ff',  bg:'rgba(0,212,255,0.05)',  border:'rgba(0,212,255,0.15)' },
              { label:'NOTARIZED', value: stats.notarized, color:'#a78bfa', bg:'rgba(124,58,237,0.05)', border:'rgba(124,58,237,0.15)' },
            ].map(({ label, value, color, bg, border }) => (
              <div key={label} style={{ padding:'14px 18px', background:bg,
                border:`1px solid ${border}`, borderRadius:12 }}>
                <div style={{ fontSize:10, color:'#475569', letterSpacing:1,
                  marginBottom:4, fontWeight:700 }}>{label}</div>
                <div style={{ fontSize:15, fontWeight:700, color,
                  fontFamily:'Orbitron,sans-serif' }}>{value}</div>
              </div>
            ))}
            <div style={{ padding:'14px 18px', background:'rgba(0,212,255,0.04)',
              border:'1px solid rgba(0,212,255,0.1)', borderRadius:12 }}>
              <div style={{ fontSize:10, color:'#475569', letterSpacing:1, marginBottom:4, fontWeight:700 }}>eID STATUS</div>
              <div style={{ fontSize:12, fontWeight:700, color: user?.eid_verified ? '#00ff88' : '#ff2d55' }}>
                {user?.eid_verified ? '✓ VERIFIED' : '✕ UNVERIFIED'}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Stats row */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(160px,1fr))', gap:16 }}>
        <StatCard label="Your Documents"  value={stats.docs}       color="#00d4ff" sub="uploaded" />
        <StatCard label="Notarized"       value={stats.notarized}  color="#00ff88" sub="on blockchain" />
        <StatCard label="eID Identity"    value={user?.eid_verified ? 'Active' : 'Pending'} color={user?.eid_verified ? '#00ff88' : '#ff2d55'} />
        <StatCard label="Wallet"          value={user?.wallet_address ? user.wallet_address.slice(0,10)+'...' : 'N/A'} color="#a78bfa" />
      </div>

      {/* Features */}
      <div>
        <div style={{ display:'flex', alignItems:'center', gap:16, marginBottom:16 }}>
          <div style={{ fontFamily:'Orbitron,sans-serif', fontSize:12, fontWeight:700,
            letterSpacing:2, textTransform:'uppercase' }}>System Features</div>
          <div style={{ flex:1, height:1, background:'linear-gradient(90deg,rgba(0,212,255,0.3),transparent)' }} />
        </div>
        <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(200px,1fr))', gap:16 }}>
          {features.map(f => <FeatureCard key={f.title} {...f} />)}
        </div>
      </div>

      {/* DID card */}
      {user?.did && (
        <div className="glass-card" style={{ padding:24,
          background:'linear-gradient(135deg,rgba(124,58,237,0.06),rgba(0,212,255,0.03))',
          border:'1px solid rgba(124,58,237,0.25)' }}>
          <div style={{ fontSize:11, fontWeight:700, color:'#475569', letterSpacing:1,
            textTransform:'uppercase', marginBottom:12, fontFamily:'Orbitron,sans-serif' }}>
            Your Blockchain Identity
          </div>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
            {[
              { label:'Decentralized ID (DID)', value: user.did },
              { label:'Wallet Address',          value: user.wallet_address },
            ].map(({ label, value }) => (
              <div key={label} style={{ padding:'12px 16px', background:'rgba(0,212,255,0.04)',
                border:'1px solid rgba(0,212,255,0.12)', borderRadius:10 }}>
                <div style={{ fontSize:10, color:'#475569', letterSpacing:1,
                  textTransform:'uppercase', marginBottom:6 }}>{label}</div>
                <div className="hash-text">{value}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
