import React, { useState } from 'react';
import { ShieldCheck, Upload, AlertTriangle } from 'lucide-react';
import StatusBadge from '../components/common/StatusBadge';
import { verifyPassport } from '../services/passportService';
import { useApp } from '../context/AppContext';

export default function PassportVerification() {
  const { addToast } = useApp();
  const [jsonText, setJsonText] = useState('');
  const [result, setResult] = useState(null);
  const [verifying, setVerifying] = useState(false);

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setJsonText(text);
    e.target.value = '';
  };

  const handleVerify = async () => {
    setVerifying(true);
    setResult(null);
    try {
      const parsed = JSON.parse(jsonText);
      const res = await verifyPassport({ package: parsed });
      setResult(res);
      addToast(
        res.overall_valid ? 'Passport verified cleanly.' : 'Discrepancies detected in passport.',
        res.overall_valid ? 'success' : 'error'
      );
    } catch (err) {
      addToast(err.message || 'Invalid passport JSON or verification error.', 'error');
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2 className="page-heading">Passport Verification</h2>
          <p className="page-description">
            Upload or paste an exported Forensic Trust Passport JSON package to independently verify manifest integrity, signatures, and evidence hash consistency.
          </p>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 18 }}>
        <div className="card-header">
          <h3 className="card-title"><Upload size={16} color="var(--primary)" /> Upload Passport Package (.json)</h3>
          <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer' }}>
            Choose JSON File
            <input type="file" accept=".json,application/json" style={{ display: 'none' }} onChange={handleFileUpload} />
          </label>
        </div>
        <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <textarea
            className="copilot-textarea mono"
            style={{ minHeight: 170, fontSize: 12 }}
            placeholder='Paste exported Trust Passport JSON here (must contain "manifest" and "manifest_sha256")...'
            value={jsonText}
            onChange={(e) => setJsonText(e.target.value)}
          />
          <div>
            <button className="btn btn-primary" onClick={handleVerify} disabled={!jsonText.trim() || verifying}>
              <ShieldCheck size={15} /> {verifying ? 'Verifying...' : 'Verify Passport'}
            </button>
          </div>
        </div>
      </div>

      {result && (
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Verification Result: {result.passport_id}</h3>
            <StatusBadge status={result.overall_valid ? 'VERIFIED' : 'MISMATCH'} label={result.overall_valid ? 'PASS' : 'FAILED / ISSUES'} dot />
          </div>
          <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="integrity-stats">
              <div className="integrity-stat">
                <div className="integrity-stat-label">Manifest Integrity</div>
                <div style={{ marginTop: 4 }}><StatusBadge status={result.manifest_integrity} dot /></div>
              </div>
              <div className="integrity-stat">
                <div className="integrity-stat-label">Signature Validity</div>
                <div style={{ marginTop: 4 }}><StatusBadge status={result.signature_validity === 'VERIFIED' ? 'VERIFIED' : 'Warning'} label={result.signature_validity} dot /></div>
              </div>
              <div className="integrity-stat">
                <div className="integrity-stat-label">Evidence Hash Consistency</div>
                <div style={{ marginTop: 4 }}><StatusBadge status={result.evidence_hash_consistency} dot /></div>
              </div>
              <div className="integrity-stat">
                <div className="integrity-stat-label">Provenance Completeness</div>
                <div style={{ marginTop: 4 }}><StatusBadge status={result.evidence_provenance_completeness === 'COMPLETE' ? 'VERIFIED' : 'Warning'} label={result.evidence_provenance_completeness} dot /></div>
              </div>
            </div>

            {result.issues?.length > 0 && (
              <div className="notice-banner danger" style={{ marginBottom: 0 }}>
                <AlertTriangle size={16} style={{ flexShrink: 0 }} />
                <ul style={{ margin: 0, paddingLeft: 18 }}>
                  {result.issues.map((iss, i) => <li key={i}>{iss}</li>)}
                </ul>
              </div>
            )}

            <div className="kv-grid">
              <div>
                <div className="section-label">Claimed Manifest SHA-256</div>
                <div className="hash-box">{result.claimed_manifest_sha256 || 'None'}</div>
              </div>
              <div>
                <div className="section-label">Calculated Manifest SHA-256</div>
                <div className="hash-box">{result.calculated_manifest_sha256 || 'None'}</div>
              </div>
            </div>

            <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
              {result.authenticity_disclaimer}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
