import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    email: '', full_name: '', phone: '', eid_number: '', password: ''
  });
  const [errors,     setErrors]     = useState({});
  const [alertMsg,   setAlertMsg]   = useState('');
  const [alertType,  setAlertType]  = useState('error'); // 'error' | 'success'
  const [loading,    setLoading]    = useState(false);

  const showAlert = (msg, type = 'error') => {
    setAlertMsg(msg);
    setAlertType(type);
    setTimeout(() => setAlertMsg(''), 4000);
  };

  const validateForm = () => {
    const e = {};

    if (!form.full_name.trim()) {
      e.full_name = 'Full name is required';
    } else if (form.full_name.trim().length < 3) {
      e.full_name = 'Full name must be at least 3 characters';
    } else if (!/^[A-Za-z\s]+$/.test(form.full_name.trim())) {
      e.full_name = 'Full name should contain only letters and spaces';
    }

    if (!form.email) {
      e.email = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      e.email = 'Enter a valid email (e.g. example@gmail.com)';
    }

    if (form.phone) {
      const cleaned = form.phone.replace(/\s|-/g, '').replace('+91', '');
      if (!/^\d+$/.test(cleaned)) {
        e.phone = 'Phone must contain only digits';
      } else if (cleaned.length !== 10) {
        e.phone = 'Phone must be exactly 10 digits';
      } else if (!['6','7','8','9'].includes(cleaned[0])) {
        e.phone = 'Phone must start with 6, 7, 8, or 9';
      }
    }

    const eidCleaned = form.eid_number.replace(/\s|-/g, '');
    if (!form.eid_number) {
      e.eid_number = 'eID number is required';
    } else if (!/^\d+$/.test(eidCleaned)) {
      e.eid_number = 'eID must contain only digits';
    } else if (eidCleaned.length !== 12) {
      e.eid_number = 'eID must be exactly 12 digits';
    }

    if (!form.password) {
      e.password = 'Password is required';
    } else if (form.password.length < 8) {
      e.password = 'Password must be at least 8 characters';
    } else if (!/[A-Za-z]/.test(form.password)) {
      e.password = 'Password must contain at least one letter';
    } else if (!/[0-9]/.test(form.password)) {
      e.password = 'Password must contain at least one number';
    }

    setErrors(e);
    return e;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setAlertMsg('');
    const validationErrors = validateForm();

    if (Object.keys(validationErrors).length > 0) {
      // Show first error as centered alert
      showAlert(Object.values(validationErrors)[0], 'error');
      return;
    }

    setLoading(true);
    try {
      await register(form);
      showAlert('Registration successful! eID verified ✓', 'success');
      setTimeout(() => navigate('/'), 1500);
    } catch (err) {
      const serverErrors = err.response?.data;
      if (serverErrors) {
        const newErrors = {};
        if (serverErrors.full_name)  newErrors.full_name  = serverErrors.full_name[0];
        if (serverErrors.email)      newErrors.email      = serverErrors.email[0];
        if (serverErrors.phone)      newErrors.phone      = serverErrors.phone[0];
        if (serverErrors.eid_number) newErrors.eid_number = serverErrors.eid_number[0];
        if (serverErrors.password)   newErrors.password   = serverErrors.password[0];

        if (Object.keys(newErrors).length > 0) {
          setErrors(newErrors);
          showAlert(Object.values(newErrors)[0], 'error');
        } else {
          const msg = Object.values(serverErrors).flat().join(' ');
          showAlert(msg || 'Registration failed', 'error');
        }
      } else {
        showAlert('Registration failed — please try again', 'error');
      }
    } finally {
      setLoading(false);
    }
  };

  const fields = [
    { key:'full_name',  label:'Full Name',          type:'text',     placeholder:'Arjun Kumar' },
    { key:'email',      label:'Email Address',       type:'email',    placeholder:'you@example.com' },
    { key:'phone',      label:'Phone Number',        type:'tel',      placeholder:'+91 98765 43210 (optional)' },
    { key:'eid_number', label:'National eID Number', type:'text',     placeholder:'1234 5678 9012 (12 digits)' },
    { key:'password',   label:'Password',            type:'password', placeholder:'Min 8 chars with letters & numbers' },
  ];

  const alertColors = {
    error:   { bg:'rgba(255,45,85,0.12)',  border:'rgba(255,45,85,0.5)',  color:'#ff2d55',  icon:'❌' },
    success: { bg:'rgba(0,255,136,0.12)',  border:'rgba(0,255,136,0.5)',  color:'#00ff88',  icon:'✅' },
  };

  return (
    <div style={{ minHeight:'100vh', display:'flex', alignItems:'center',
      justifyContent:'center', background:'#030712', padding:20 }}>

      {/* ── Centered Alert Popup ─────────────────────────────────── */}
      {alertMsg && (
        <div style={{
          position:  'fixed',
          top:       0, left: 0, right: 0, bottom: 0,
          display:   'flex',
          alignItems:'center',
          justifyContent:'center',
          zIndex:    9999,
          background:'rgba(0,0,0,0.5)',
          backdropFilter:'blur(4px)',
          animation: 'fadeIn 0.2s ease',
        }}
          onClick={() => setAlertMsg('')}>
          <div style={{
            padding:      '28px 36px',
            background:   alertColors[alertType].bg,
            border:       `1.5px solid ${alertColors[alertType].border}`,
            borderRadius: 16,
            textAlign:    'center',
            maxWidth:     380,
            width:        '90%',
            boxShadow:    `0 0 40px ${alertColors[alertType].border}`,
            animation:    'slideUp 0.3s cubic-bezier(0.175,0.885,0.32,1.275)',
          }}
            onClick={ev => ev.stopPropagation()}>

            <div style={{ fontSize:40, marginBottom:14 }}>
              {alertColors[alertType].icon}
            </div>

            <div style={{
              fontFamily:    'Orbitron,sans-serif',
              fontSize:      11,
              fontWeight:    700,
              letterSpacing: 2,
              textTransform: 'uppercase',
              color:         alertColors[alertType].color,
              marginBottom:  10,
            }}>
              {alertType === 'error' ? 'Validation Error' : 'Success'}
            </div>

            <div style={{
              fontSize:   14,
              color:      '#e2e8f0',
              lineHeight: 1.6,
              marginBottom: 20,
            }}>
              {alertMsg}
            </div>

            <button
              onClick={() => setAlertMsg('')}
              style={{
                padding:      '8px 28px',
                background:   alertColors[alertType].border,
                border:       'none',
                borderRadius: 8,
                color:        '#fff',
                fontWeight:   700,
                fontSize:     13,
                cursor:       'pointer',
                fontFamily:   'Orbitron,sans-serif',
                letterSpacing:1,
              }}>
              OK
            </button>
          </div>
        </div>
      )}

      {/* ── Registration Card ────────────────────────────────────── */}
      <div className="glass-card" style={{ width:'100%', maxWidth:460, padding:40 }}>

        <div style={{ textAlign:'center', marginBottom:32 }}>
          <div style={{ width:56, height:56,
            background:'linear-gradient(135deg,#00d4ff,#7c3aed)',
            borderRadius:12, display:'flex', alignItems:'center',
            justifyContent:'center', fontSize:24, margin:'0 auto 16px',
            boxShadow:'0 0 25px rgba(0,212,255,0.4)' }}>⬡</div>
          <div style={{ fontFamily:'Orbitron,sans-serif', fontSize:16, fontWeight:900,
            background:'linear-gradient(90deg,#00d4ff,#00ffea)',
            WebkitBackgroundClip:'text', WebkitTextFillColor:'transparent',
            marginBottom:6 }}>CREATE ACCOUNT</div>
          <div style={{ fontSize:13, color:'#475569' }}>
            Register with your National eID
          </div>
        </div>

        <div style={{ padding:'12px 16px', background:'rgba(0,212,255,0.06)',
          border:'1px solid rgba(0,212,255,0.2)', borderRadius:10,
          marginBottom:24, fontSize:12, color:'#94a3b8', lineHeight:1.5 }}>
          🪪 Your 12-digit National eID will be cryptographically verified
          and linked to a blockchain Decentralized Identity (DID).
        </div>

        <form onSubmit={handleSubmit}
          style={{ display:'flex', flexDirection:'column', gap:14 }}>
          {fields.map(({ key, label, type, placeholder }) => (
            <div key={key}>
              <label style={{ fontSize:11, fontWeight:700, color:'#475569',
                letterSpacing:1, textTransform:'uppercase',
                display:'block', marginBottom:6 }}>
                {label}
              </label>
              <input
                className="neon-input"
                type={type}
                placeholder={placeholder}
                value={form[key]}
                onChange={e => {
                  setForm({ ...form, [key]: e.target.value });
                  if (errors[key]) setErrors({ ...errors, [key]: '' });
                }}
                required={key !== 'phone'}
                style={{
                  borderColor: errors[key]
                    ? 'rgba(255,45,85,0.6)' : undefined,
                  outline: errors[key]
                    ? '1px solid rgba(255,45,85,0.3)' : undefined,
                }}
              />
              {/* Inline error below field */}
              {errors[key] && (
                <div style={{ fontSize:11, color:'#ff2d55',
                  marginTop:5, paddingLeft:2, lineHeight:1.4 }}>
                  ⚠ {errors[key]}
                </div>
              )}
            </div>
          ))}

          <button className="btn-primary" type="submit" disabled={loading}
            style={{ marginTop:8, width:'100%' }}>
            {loading ? 'VERIFYING eID...' : '🪪 REGISTER & VERIFY eID'}
          </button>
        </form>

        <div style={{ textAlign:'center', marginTop:24,
          fontSize:13, color:'#475569' }}>
          Already have an account?{' '}
          <Link to="/login"
            style={{ color:'#00d4ff', fontWeight:700, textDecoration:'none' }}>
            Login →
          </Link>
        </div>
      </div>

      <style>{`
        @keyframes fadeIn  { from { opacity:0 } to { opacity:1 } }
        @keyframes slideUp { from { transform:scale(0.8); opacity:0 }
                             to   { transform:scale(1);   opacity:1 } }
      `}</style>
    </div>
  );
}