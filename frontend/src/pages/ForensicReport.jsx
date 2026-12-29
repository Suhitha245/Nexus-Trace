import React, { useCallback, useEffect, useState } from 'react';
import { FileText, Download, Printer, Plus, Info } from 'lucide-react';
import StatusBadge from '../components/common/StatusBadge';
import { EmptyState, LoadingState } from '../components/common/States';
import {
  fetchReportDetail,
  fetchReports,
  generateReport,
  getApprovalPackageDownloadUrl,
  getReportDownloadUrl,
} from '../services/investigationService';
import { fetchIncidents } from '../services/incidentService';
import { downloadAuthenticatedFile } from '../services/api';
import { PREVIEW_INCIDENTS } from '../data/demoPreviewData';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';

export default function ForensicReport() {
  const { backendConnected, selectedIncidentId, addToast } = useApp();
  const { hasRole } = useAuth();
  const canGenerate = hasRole('Investigator', 'Administrator');
  const [incidents, setIncidents] = useState(PREVIEW_INCIDENTS);
  const [incidentId, setIncidentId] = useState(selectedIncidentId || 'INC-001');
  const [reports, setReports] = useState([]);
  const [selectedReport, setSelectedReport] = useState(null);
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);

  const loadReports = useCallback(async () => {
    if (!backendConnected) {
      setReports([]);
      return;
    }
    setLoading(true);
    try {
      const [incData, repData] = await Promise.all([fetchIncidents(), fetchReports()]);
      const incList = Array.isArray(incData) ? incData : incData.items || [];
      if (incList.length) setIncidents(incList);
      const repList = Array.isArray(repData) ? repData : repData.items || [];
      setReports(repList);
      if (repList.length && !selectedReport) {
        const detail = await fetchReportDetail(repList[0].report_id);
        setSelectedReport(detail);
      }
    } catch (err) {
      addToast(err.message || 'Unable to load reports.', 'error');
    } finally {
      setLoading(false);
    }
  }, [backendConnected, selectedReport, addToast]);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  const handleGenerate = async () => {
    if (!backendConnected) {
      addToast('Connect the FastAPI backend to generate stored PDF forensic reports.', 'warning');
      return;
    }
    setGenerating(true);
    try {
      const created = await generateReport(incidentId);
      addToast(`Report ${created.report_id} generated.`, 'success');
      const detail = await fetchReportDetail(created.report_id);
      setSelectedReport(detail);
      await loadReports();
    } catch (err) {
      addToast(err.message || 'Report generation failed.', 'error');
    } finally {
      setGenerating(false);
    }
  };

  const handleSelectReport = async (reportId) => {
    try {
      const detail = await fetchReportDetail(reportId);
      setSelectedReport(detail);
    } catch (err) {
      addToast(err.message || 'Unable to load report preview.', 'error');
    }
  };

  const content = selectedReport?.content || {};

  return (
    <div>
      <div className="page-header no-print">
        <div>
          <h2 className="page-heading">Forensic Reports</h2>
          <p className="page-description">
            Generate transparent, evidence-backed investigation reports.
          </p>
        </div>
        <div className="header-actions">
          <select
            className="select"
            value={incidentId}
            onChange={(e) => setIncidentId(e.target.value)}
            aria-label="Select incident for report"
          >
            {incidents.map((inc) => (
              <option key={inc.incident_id} value={inc.incident_id}>
                {inc.incident_id} — {inc.title}
              </option>
            ))}
          </select>
          {canGenerate && (
            <button className="btn btn-primary btn-sm" onClick={handleGenerate} disabled={generating}>
              <Plus size={14} /> {generating ? 'Generating...' : 'Generate Report'}
            </button>
          )}
          <button className="btn btn-secondary btn-sm" onClick={() => window.print()} disabled={!selectedReport}>
            <Printer size={14} /> Print
          </button>
          {selectedReport && (
            <>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() =>
                  downloadAuthenticatedFile(
                    getReportDownloadUrl(selectedReport.report_id),
                    `${selectedReport.report_id}.pdf`
                  ).catch((err) => addToast(err.message || 'PDF download failed.', 'error'))
                }
              >
                <Download size={14} /> Download PDF
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() =>
                  downloadAuthenticatedFile(
                    getApprovalPackageDownloadUrl(selectedReport.report_id),
                    `${selectedReport.report_id}-approval-package.json`
                  ).catch((err) => addToast(err.message || 'Approval package download failed.', 'error'))
                }
              >
                <Download size={14} /> Approval Package (JSON)
              </button>
            </>
          )}
        </div>
      </div>

      {!backendConnected && (
        <div className="notice-banner warning no-print">
          <Info size={16} style={{ flexShrink: 0, marginTop: 1 }} />
          <span>
            Reports are strictly generated from persisted database investigation results and SHA-256 checks. Connect the FastAPI backend to generate and download PDFs.
          </span>
        </div>
      )}

      <div className="two-col-grid" style={{ gridTemplateColumns: '320px 1fr' }}>
        <div className="card no-print">
          <div className="card-header">
            <h3 className="card-title">Previous Reports</h3>
          </div>
          <div className="card-body" style={{ padding: 12 }}>
            {loading ? (
              <LoadingState rows={3} />
            ) : reports.length === 0 ? (
              <EmptyState
                icon={FileText}
                title="No reports yet"
                description="Generate a report after completing an investigation."
              />
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {reports.map((r) => (
                  <button
                    key={r.report_id}
                    onClick={() => handleSelectReport(r.report_id)}
                    style={{
                      textAlign: 'left',
                      padding: 12,
                      borderRadius: 8,
                      border: `1px solid ${selectedReport?.report_id === r.report_id ? 'var(--primary)' : 'var(--border)'}`,
                      background: selectedReport?.report_id === r.report_id ? 'var(--primary-soft)' : '#fff',
                    }}
                  >
                    <div className="mono" style={{ fontWeight: 700, fontSize: 12, color: 'var(--primary)' }}>
                      {r.report_id}
                    </div>
                    <div style={{ fontSize: 12.5, fontWeight: 600 }}>{r.incident_id}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
                      {r.created_at ? new Date(r.created_at).toLocaleString() : ''}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div>
          {!selectedReport ? (
            <div className="card">
              <EmptyState
                icon={FileText}
                title="No report selected"
                description="Select a previously generated report or click Generate Report to compile all 15 forensic sections."
              />
            </div>
          ) : (
            <div className="report-document">
              <div className="report-cover">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <span className="mono" style={{ fontWeight: 700, color: 'var(--primary)' }}>
                    {selectedReport.report_id}
                  </span>
                  <StatusBadge status={content.verdict?.outcome || 'INCONCLUSIVE'} />
                </div>
                <h2 style={{ margin: '0 0 4px', fontSize: 22 }}>NEXUS-TRACE Forensic Investigation Report</h2>
                <div style={{ color: 'var(--text-secondary)', fontSize: 13 }}>
                  Incident {selectedReport.incident_id} · Generated {new Date(selectedReport.created_at).toISOString()}
                </div>
              </div>

              <div className="report-section">
                <h3>1. Executive Summary</h3>
                <p style={{ margin: 0 }}>{content.executive_summary || 'No summary available.'}</p>
              </div>
              <div className="report-section">
                <h3>2. Incident Information</h3>
                <pre className="hash-box" style={{ whiteSpace: 'pre-wrap', margin: 0 }}>
                  {JSON.stringify(content.incident || {}, null, 2)}
                </pre>
              </div>
              <div className="report-section">
                <h3>3. Investigation Methodology</h3>
                <p style={{ margin: 0 }}>{content.methodology}</p>
              </div>
              <div className="report-section">
                <h3>4. Evidence Inventory ({(content.evidence || []).length})</h3>
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr><th>ID</th><th>Source</th><th>Type</th><th>Integrity</th></tr>
                    </thead>
                    <tbody>
                      {(content.evidence || []).map((e) => (
                        <tr key={e.evidence_id}>
                          <td className="mono">{e.evidence_id}</td>
                          <td>{e.source}</td>
                          <td>{e.evidence_type}</td>
                          <td><StatusBadge status={e.integrity_status} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
              <div className="report-section">
                <h3>5. SHA-256 Integrity Results</h3>
                <pre className="hash-box" style={{ whiteSpace: 'pre-wrap', margin: 0 }}>
                  {JSON.stringify(content.integrity_summary || {}, null, 2)}
                </pre>
              </div>
              <div className="report-section">
                <h3>6. Chronological Timeline</h3>
                <ul style={{ margin: 0, paddingLeft: 18 }}>
                  {(content.timeline || []).map((t) => (
                    <li key={t.event_id}>
                      <span className="mono">{t.timestamp || 'MISSING'}</span> — <strong>{t.source}</strong>: {t.description}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="report-section">
                <h3>7. Relationship Graph Summary</h3>
                <p style={{ margin: 0 }}>{content.graph_summary}</p>
              </div>
              <div className="report-section">
                <h3>8. Hypothesis Comparison</h3>
                <pre className="hash-box" style={{ whiteSpace: 'pre-wrap', margin: 0 }}>
                  {JSON.stringify(content.hypotheses || [], null, 2)}
                </pre>
              </div>
              <div className="report-section">
                <h3>9. Challenger Findings</h3>
                <pre className="hash-box" style={{ whiteSpace: 'pre-wrap', margin: 0 }}>
                  {JSON.stringify(content.challenges || [], null, 2)}
                </pre>
              </div>
              <div className="report-section">
                <h3>10. Final Verdict &amp; Limitations</h3>
                <pre className="hash-box" style={{ whiteSpace: 'pre-wrap', margin: 0 }}>
                  {JSON.stringify(content.verdict || {}, null, 2)}
                </pre>
              </div>
              <div className="report-section">
                <h3>11. Recommended Next Actions</h3>
                <ul style={{ margin: 0, paddingLeft: 18 }}>
                  {(content.verdict?.recommendations || []).map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
              </div>
              <div className="report-section">
                <h3>12. Audit Information</h3>
                <div className="mono" style={{ fontSize: 12 }}>
                  Report SHA-256: {selectedReport.sha256_hash || 'Computed server-side'}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
