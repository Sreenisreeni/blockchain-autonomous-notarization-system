/**
 * CertificateButton — NEW COMPONENT, add anywhere in the app.
 * Zero changes to existing components.
 *
 * Usage — add to NotarizePage.jsx after successful notarization:
 *   import CertificateButton from '../components/Certificate/CertificateButton';
 *   <CertificateButton notarizationId={result.id} documentName={result.document_name} />
 */

import React, { useState } from 'react';
import toast from 'react-hot-toast';

export default function CertificateButton({ notarizationId, documentName }) {
  const [downloading, setDownloading] = useState(false);

  const downloadCertificate = async () => {
    if (!notarizationId) {
      toast.error('No notarization ID found');
      return;
    }
    setDownloading(true);
    try {
      const token = localStorage.getItem('access_token');
      const response = await fetch(
        `/api/notarization/${notarizationId}/certificate/`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.error || 'Download failed');
      }
      const blob = await response.blob();
      const url  = window.URL.createObjectURL(blob);
      const a    = document.createElement('a');
      a.href     = url;
      a.download = `BANS_Certificate_${documentName || 'document'}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      toast.success('Certificate downloaded!');
    } catch (err) {
      toast.error(err.message || 'Could not download certificate');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <button
      className="btn-secondary"
      onClick={downloadCertificate}
      disabled={downloading}
      style={{ display: 'flex', alignItems: 'center', gap: 8 }}
    >
      {downloading ? '⏳ Generating...' : '📄 Download Certificate'}
    </button>
  );
}
