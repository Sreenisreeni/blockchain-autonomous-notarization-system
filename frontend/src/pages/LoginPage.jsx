import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await login(form.email, form.password);
      toast.success('Welcome back!');
      navigate('/');
    } catch (err) {
      toast.error(err.response?.data?.non_field_errors?.[0] || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight:'100vh', display:'flex', alignItems:'center', justifyContent:'center',
      background:'#030712', padding:20 }}>
      <div className="glass-card" style={{ width:'100%', maxWidth:420, padding:40 }}>
        <div style={{ textAlign:'center', marginBottom:32 }}>
          <div style={{ width:56, height:56, background:'linear-gradient(135deg,#00d4ff,#7c3aed)',
            borderRadius:12, display:'flex', alignItems:'center', justifyContent:'center',
            fontSize:24, margin:'0 auto 16px', boxShadow:'0 0 25px rgba(0,212,255,0.4)' }}>⬡</div>
          <div style={{ fontFamily:'Orbitron,sans-serif', fontSize:18, fontWeight:900,
            background:'linear-gradient(90deg,#00d4ff,#00ffea)', WebkitBackgroundClip:'text',
            WebkitTextFillColor:'transparent', marginBottom:6 }}>BANS eID</div>
          <div style={{ fontSize:13, color:'#475569' }}>Blockchain Notarization System</div>
        </div>

        <form onSubmit={handleSubmit} style={{ display:'flex', flexDirection:'column', gap:16 }}>
          <div>
            <label style={{ fontSize:11, fontWeight:700, color:'#475569',
              letterSpacing:1, textTransform:'uppercase', display:'block', marginBottom:6 }}>
              Email
            </label>
            <input className="neon-input" type="email" placeholder="your@email.com"
              value={form.email} onChange={e => setForm({...form, email: e.target.value})} required />
          </div>
          <div>
            <label style={{ fontSize:11, fontWeight:700, color:'#475569',
              letterSpacing:1, textTransform:'uppercase', display:'block', marginBottom:6 }}>
              Password
            </label>
            <input className="neon-input" type="password" placeholder="••••••••"
              value={form.password} onChange={e => setForm({...form, password: e.target.value})} required />
          </div>
          <button className="btn-primary" type="submit" disabled={loading} style={{ marginTop:8, width:'100%' }}>
            {loading ? 'AUTHENTICATING...' : '⬡ LOGIN WITH eID'}
          </button>
        </form>

        <div style={{ textAlign:'center', marginTop:24, fontSize:13, color:'#475569' }}>
          No account?{' '}
          <Link to="/register" style={{ color:'#00d4ff', fontWeight:700, textDecoration:'none' }}>
            Register with eID →
          </Link>
        </div>
      </div>
    </div>
  );
}
