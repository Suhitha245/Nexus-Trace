import React, { useCallback, useEffect, useState } from 'react';
import { Award, Download, Plus, ShieldCheck, AlertTriangle } from 'lucide-react';
import StatusBadge from '../components/common/StatusBadge';
import { EmptyState, LoadingState } from '../components/common/States';
import {
  fetchPassportDetail,
  fetchPassports,
  generatePassport,
  getPassportDownloadUrl,
} from '../services/passportService';
import { fetchIncidents } from '../services/incidentService';
import { downloadAuthenticatedFile } from '../services/api';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';

export default function TrustPassports() {
  const { selectedIncidentId, addToast } = useApp();
  const { hasRole } = useAuth();
  const canGenerate = hasRole('Investigator', 'Administrator');

  const [incidents, setIncidents] = useState([]);
  const [incidentId, setIncidentId] = useState(selectedIncidentId || 'INC-001');
  const [passports, setPassports] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [incData, pData] = await Promise.all([fetchIncidents(), fetchPassports()]);
      setIncidents(incData.items || []);
      const list = pData.items || [];
      setPassports(list);
      if (list.length) {
        const detail = await fetchPassportDetail(list[0].passport_id);
        setSelected(detail);
      }
    } catch (err) {
      addToast(err.message || 'Failed to load trust passports.', 'error');
    } finally {
      setLoading(false);
    }
  }, [addToast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleGenerate = async () => {
    setCreating(true);
    try {
      const created = await generatePassport(incidentId);
      setSelected(created);
      addToast(`Trust Passport ${created.passport_id} generated.`, 'success');
      const pData = await fetchPassports();
      setPassports(pData.items || []);
    } catch (err) {
      addToast(err.message || 'Failed to generate passport.', 'error');
    } finally {
      setCreating(false);
    }
  };

  const handleSelect = async (passportId) => {
    try {
      const detail = await fetchPassportDetail(passportId);
      setSelected(detail);
    } catch (err) {
      addToast(err.message || 'Unable to load passport.', 'error');
    }
  };

  const ver = selected?.verification;
  const manifest = selected?.manifest || {};

  return (
    <div>
      <div className="page-header">
        <div>
          <h2 className="page-heading">Forensic Trust Passports</h2>
          <p className="page-description">
            Cryptographically hashed investigation manifests with evidence provenance, agent records, and verification exports.
          </p>
        </div>
        {canGenerate && (
          <div className="header-actions">
            <select className="select" value={incidentId} onChange={(e) => setIncidentId(e.target.value)} aria-label="Select incident">
              {incidents.map((inc) => (
                <option key={inc.incident_id} value={inc.incident_id}>
                  {inc.incident_id} — {inc.title}
                </option>
              ))}
            </select>
            <button className="btn btn-primary btn-sm" onClick={handleGenerate} disabled={creating}>
              <Plus size={14} /> {creating ? 'Generating...' : 'Generate Trust Passport'}
            </button>
          </div>
        )}
      </div>

      <div className="two-col-grid" style={{ gridTemplateColumns: '310px 1fr' }}>
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Issued Passports ({passports.length})</h3>
          </div>
          <div className="card-body" style={{ padding: 12 }}>
            {loading ? (
              <LoadingState rows={3} />
            ) : passports.length === 0 ? (
              <EmptyState icon={Award} title="No passports issued yet" description="Generate a passport after running an investigation." />
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {passports.map((p) => (
                  <button
                    key={p.passport_id}
                    onClick={() => handleSelect(p.passport_id)}
                    style={{
                      textAlign: 'left',
                      padding: 11,
                      borderRadius: 8,
                      border: `1px solid ${selected?.passport_id === p.passport_id ? 'var(--primary)' : 'var(--border)'}`,
                      background: selected?.passport_id === p.passport_id ? 'var(--primary-soft)' : '#fff',
                    }}
                  >
                    <div className="mono" style={{ fontWeight: 700, fontSize: 12, color: 'var(--primary)' }}>
                      {p.passport_id}
                    </div>
                    <div style={{ fontSize: 12.5, fontWeight: 600 }}>{p.incident_id} · @{p.investigator_username}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
                      {new Date(p.created_at).toLocaleString()}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div>
          {!selected ? (
            <div className="card">
              <EmptyState icon={Award} title="Select or generate a Trust Passport" description="Each passport bundles canonical evidence hashes, agent logs, hypotheses, challenger findings, and verdict limitations." />
            </div>
          ) : (
            <div className="card">
              <div className="card-header" style={{ flexWrap: 'wrap' }}>
                <div>
                  <div className="mono" style={{ fontWeight: 700, color: 'var(--primary)', fontSize: 13 }}>
                    {selected.passport_id}
                  </div>
                  <h3 className="card-title" style={{ marginTop: 2 }}>
                    {manifest.incident?.incident_id} — {manifest.incident?.title}
                  </h3>
                </div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() =>
                      downloadAuthenticatedFile(
                        getPassportDownloadUrl(selected.passport_id, 'json'),
                        `${selected.passport_id}.json`
                      ).catch((err) => addToast(err.message || 'Download failed.', 'error'))
                    }
                  >
                    <Download size={13} /> Passport JSON
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() =>
                      downloadAuthenticatedFile(
                        getPassportDownloadUrl(selected.passport_id, 'pdf'),
                        `${selected.passport_id}.pdf`
                      ).catch((err) => addToast(err.message || 'Download failed.', 'error'))
                    }
                  >
                    <Download size={13} /> Passport PDF
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() =>
                      downloadAuthenticatedFile(
                        getPassportDownloadUrl(selected.passport_id, 'manifest'),
                        `${selected.passport_id}-manifest.json`
                      ).catch((err) => addToast(err.message || 'Download failed.', 'error'))
                    }
                  >
                    Manifest
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() =>
                      downloadAuthenticatedFile(
                        getPassportDownloadUrl(selected.passport_id, 'trace'),
                        `${selected.passport_id}-trace.json`
                      ).catch((err) => addToast(err.message || 'Download failed.', 'error'))
                    }
                  >
                    Reasoning Trace
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() =>
                      downloadAuthenticatedFile(
                        getPassportDownloadUrl(selected.passport_id, 'verification'),
                        `${selected.passport_id}-verification.json`
                      ).catch((err) => addToast(err.message || 'Download failed.', 'error'))
                    }
                  >
                    Verification
                  </button>
                </div>
              </div>

              <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {/* Four Separate Verification Statuses */}
                {ver && (
                  <div className="integrity-stats">
                    <div className="integrity-stat">
                      <div className="integrity-stat-label">Manifest Integrity</div>
                      <div style={{ marginTop: 4 }}><StatusBadge status={ver.manifest_integrity} dot /></div>
                    </div>
                    <div className="integrity-stat">
                      <div className="integrity-stat-label">Signature Validity</div>
                      <div style={{ marginTop: 4 }}><StatusBadge status={ver.signature_validity === 'VERIFIED' ? 'VERIFIED' : 'PENDING'} label={ver.signature_validity} dot /></div>
                    </div>
                    <div className="integrity-stat">
                      <div className="integrity-stat-label">Evidence Hash Consistency</div>
                      <div style={{ marginTop: 4 }}><StatusBadge status={ver.evidence_hash_consistency} dot /></div>
                    </div>
                    <div className="integrity-stat">
                      <div className="integrity-stat-label">Provenance Completeness</div>
                      <div style={{ marginTop: 4 }}><StatusBadge status={ver.evidence_provenance_completeness === 'COMPLETE' ? 'VERIFIED' : 'Warning'} label={ver.evidence_provenance_completeness} dot /></div>
                    </div>
                  </div>
                )}

                <div className="notice-banner" style={{ marginBottom: 0 }}>
                  <ShieldCheck size={16} style={{ flexShrink: 0 }} />
                  <span>
                    SHA-256 and signatures prove manifest and byte consistency since passport creation; they do not independently prove upstream source authenticity.
                  </span>
                </div>

                <div>
                  <div className="section-label">Canonical Manifest SHA-256</div>
                  <div className="hash-box">{selected.manifest_sha256}</div>
                </div>

                <div className="kv-grid">
                  <div className="kv-item">
                    <span className="kv-label">Investigator</span>
                    <span className="kv-value mono">@{selected.investigator_username}</span>
                  </div>
                  <div className="kv-item">
                    <span className="kv-label">Verdict Outcome</span>
                    <span className="kv-value">
                      <StatusBadge status={manifest.verdict?.outcome || 'INCONCLUSIVE'} />
                    </span>
                  </div>
                  <div className="kv-item">
                    <span className="kv-label">AI Model / Modes</span>
                    <span className="kv-value mono" style={{ fontSize: 12 }}>
                      {manifest.ai_model_info?.gemini_model || 'Deterministic Fallback'} ({(manifest.ai_model_info?.reasoning_modes_used || []).join(', ')})
                    </span>
                  </div>
                  <div className="kv-item">
                    <span className="kv-label">Report Reference</span>
                    <span className="kv-value mono">{selected.report_id || 'None generated'}</span>
                  </div>
                </div>

                <div>
                  <div className="section-label">Evidence Manifest ({(manifest.evidence_manifest || []).length})</div>
                  <div className="table-wrap">
                    <table className="data-table">
                      <thead>
                        <tr><th>ID</th><th>Source</th><th>Integrity</th><th>SHA-256</th></tr>
                      </thead>
                      <tbody>
                        {(manifest.evidence_manifest || []).map((e) => (
                          <tr key={e.evidence_id}>
                            <td className="mono">{e.evidence_id}</td>
                            <td>{e.source}</td>
                            <td><StatusBadge status={e.integrity_status} /></td>
                            <td className="mono" style={{ fontSize: 11.5 }}>{e.sha256_hash.slice(0, 20)}…</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {(manifest.known_limitations || []).length > 0 && (
                  <div className="notice-banner warning" style={{ marginBottom: 0 }}>
                    <AlertTriangle size={15} style={{ flexShrink: 0 }} />
                    <div>
                      <strong>Known Limitations:</strong> {manifest.known_limitations.join(' ')}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
