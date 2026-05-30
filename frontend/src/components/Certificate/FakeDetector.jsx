/**
 * FakeDetector — NEW COMPONENT, add to UploadPage or VerifyPage.
 * Zero changes to existing components.
 *
 * Usage — add to UploadPage.jsx before the upload button:
 *   import FakeDetector from '../components/Certificate/FakeDetector';
 *   <FakeDetector file={file} />
 */

import React, { useState, useEffect } from 'react';
import { notarizationAPI } from '../../services/api';
import axios from 'axios';

export default function FakeDetector({ file }) {
  const [result,    setResult]    = useState(null);
  const [analyzing, setAnalyzing] = useState(false);

  useEffect(() => {
    if (!file) { setResult(null); return; }
    const imageTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/bmp'];
    if (!imageTypes.includes(file.type)) return;

    const analyze = async () => {
      setAnalyzing(true);
      try {
        const token = localStorage.getItem('access_token');
        const fd = new FormData();
        fd.append('file', file);
        const res = await axios.post('/api/notarization/analyze/', fd, {
          headers: {
            'Content-Type': 'multipart/form-data',
            Authorization: `Bearer ${token}`,
          }
        });
        setResult(res.data);
      } catch (err) {
        console.log('Fake detector error:', err);
      } finally {
        setAnalyzing(false);
      }
    };
    analyze();
  }, [file]);

  if (!file) return null;

  const colors = {
    low:    { bg:'rgba(0,255,136,0.06)', border:'rgba(0,255,136,0.25)', color:'#00ff88' },
    medium: { bg:'rgba(255,193,7,0.06)', border:'rgba(255,193,7,0.25)',  color:'#ffc107' },
    high:   { bg:'rgba(255,45,85,0.06)', border:'rgba(255,45,85,0.25)',  color:'#ff2d55' },
  };

  const c = result ? (colors[result.risk_level] || colors.low) : colors.low;

  return (
    <div style={{
      marginTop: 12,
      padding: '14px 16px',
      background: analyzing ? 'rgba(0,212,255,0.04)' : c.bg,
      border: `1px solid ${analyzing ? 'rgba(0,212,255,0.2)' : c.border}`,
      borderRadius: 10,
      transition: 'all 0.3s',
    }}>
      {analyzing ? (
        <div style={{ fontSize: 13, color: '#00d4ff', display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ animation: 'spin 1s linear infinite', display: 'inline-block' }}>⟳</span>
          Analyzing document for signs of manipulation...
        </div>
      ) : result ? (
        <>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: c.color }}>
              {result.risk_level === 'low'    && '✓ Document looks genuine'}
              {result.risk_level === 'medium' && '⚠ Manual review recommended'}
              {result.risk_level === 'high'   && '✕ High risk of manipulation'}
            </div>
            <div style={{
              padding: '2px 10px', borderRadius: 12,
              background: c.bg, border: `1px solid ${c.border}`,
              fontSize: 11, fontWeight: 700, color: c.color,
            }}>
              Risk: {result.risk_score}/100
            </div>
          </div>
          <div style={{ fontSize: 12, color: '#94a3b8', marginBottom: result.flags?.length ? 8 : 0 }}>
            {result.summary}
          </div>
          {result.flags?.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginTop: 6 }}>
              {result.flags.map((flag, i) => (
                <div key={i} style={{ fontSize: 11, color: '#ffc107', display: 'flex', gap: 6 }}>
                  <span>⚠</span><span>{flag}</span>
                </div>
              ))}
            </div>
          )}
        </>
      ) : null}
    </div>
  );
}
