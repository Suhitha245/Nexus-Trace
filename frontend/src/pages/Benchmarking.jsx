import React, { useEffect, useState } from 'react';
import { BarChart3, Play, CheckCircle2, Info } from 'lucide-react';
import StatusBadge from '../components/common/StatusBadge';
import { EmptyState, LoadingState } from '../components/common/States';
import { fetchBenchmarkCategories, runBenchmarkSuite } from '../services/investigationService';
import { useApp } from '../context/AppContext';

export default function Benchmarking() {
  const { addToast, refreshSystemStatus } = useApp();
  const [categories, setCategories] = useState([]);
  const [report, setReport] = useState(null);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    fetchBenchmarkCategories()
      .then((res) => setCategories(res.categories || []))
      .catch(() => {});
  }, []);

  const handleRun = async () => {
    setRunning(true);
    try {
      const res = await runBenchmarkSuite();
      setReport(res);
      await refreshSystemStatus();
      addToast(`Benchmark completed across ${res.total_bundles} incident bundles.`, 'success');
    } catch (err) {
      addToast(err.message || 'Benchmark execution failed.', 'error');
    } finally {
      setRunning(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2 className="page-heading">Investigation Benchmarking</h2>
          <p className="page-description">
            Evaluate the 8-agent forensic pipeline across multi-category incident bundles with hidden ground truth.
          </p>
        </div>
        <div className="header-actions">
          <StatusBadge status="DEMO" label="EVALUATION BUNDLES (DEMO)" />
          <button className="btn btn-primary btn-sm" onClick={handleRun} disabled={running}>
            <Play size={14} /> {running ? 'Running Benchmark...' : 'Run Benchmark Suite'}
          </button>
        </div>
      </div>

      <div className="notice-banner">
        <Info size={16} style={{ flexShrink: 0 }} />
        <span>
          Evaluation ground truth is strictly isolated from the 8 AI agents. Metrics below reflect actual measured outputs from live pipeline executions, never fabricated accuracy claims.
        </span>
      </div>

      {!report && !running && (
        <div className="card">
          <div className="card-header">
            <h3 className="card-title"><BarChart3 size={16} color="var(--primary)" /> Evaluation Bundles ({categories.length})</h3>
          </div>
          <div className="card-body">
            {categories.length === 0 ? (
              <EmptyState title="No benchmark categories loaded" />
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {categories.map((c) => (
                  <div key={c.category_key} className="hash-box" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span><strong>{c.label}</strong></span>
                    <span className="badge badge-neutral mono">{c.scenario_key}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {running && (
        <div className="card"><LoadingState rows={5} label="Executing 8-agent pipeline across all evaluation bundles..." /></div>
      )}

      {report && !running && (
        <>
          <div className="metrics-grid">
            <div className="metric-card">
              <span className="metric-label">Bundles Evaluated</span>
              <div className="metric-value">0{report.total_bundles}</div>
              <div className="metric-sub">Simulated incident categories</div>
            </div>
            <div className="metric-card">
              <span className="metric-label">Completed (8/8 Agents)</span>
              <div className="metric-value">0{report.completed_bundles}</div>
              <div className="metric-sub">Full pipeline completion</div>
            </div>
            <div className="metric-card">
              <span className="metric-label">Unsupported Conclusions</span>
              <div className="metric-value">0{report.unsupported_conclusion_count}</div>
              <div className="metric-sub">SUPPORTED with 0 evidence refs</div>
            </div>
            <div className="metric-card">
              <span className="metric-label">Execution Errors</span>
              <div className="metric-value">0{report.total_execution_errors}</div>
              <div className="metric-sub">Failed agent steps</div>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h3 className="card-title"><CheckCircle2 size={16} color="var(--success)" /> Measured Benchmark Results</h3>
              <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{report.measurement_note}</span>
            </div>
            <div className="card-body" style={{ padding: 0 }}>
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Category</th>
                      <th>Incident</th>
                      <th>Evidence Coverage</th>
                      <th>Hypotheses (Cited)</th>
                      <th>Contra Detected</th>
                      <th>Verdict</th>
                      <th>Expected Range</th>
                      <th>Errors</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(report.results || []).map((r) => (
                      <tr key={r.incident_id}>
                        <td style={{ fontWeight: 600 }}>{r.category}</td>
                        <td className="mono">{r.incident_id}</td>
                        <td className="mono">{r.evidence_verified}/{r.evidence_total} ({Math.round(r.evidence_coverage_ratio * 100)}%)</td>
                        <td className="mono">{r.hypotheses_with_valid_citations}/{r.hypotheses_generated}</td>
                        <td><StatusBadge status={r.contradictory_evidence_detected ? 'SUPPORTED' : 'Waiting'} label={r.contradictory_evidence_detected ? 'Yes' : 'No'} /></td>
                        <td><StatusBadge status={r.verdict_outcome} /></td>
                        <td><StatusBadge status={r.outcome_within_expected_range ? 'VERIFIED' : 'Warning'} label={r.outcome_within_expected_range ? 'Aligned' : 'Diverged'} /></td>
                        <td className="mono">{r.execution_errors}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
