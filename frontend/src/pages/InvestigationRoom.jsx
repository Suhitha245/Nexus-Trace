import React, { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Play, RotateCcw, FastForward, History, ShieldAlert, Info, Sparkles } from 'lucide-react';
import StatusBadge from '../components/common/StatusBadge';
import AgentStatusCard from '../components/investigation/AgentStatusCard';
import HypothesisCard from '../components/investigation/HypothesisCard';
import VerdictPanel from '../components/investigation/VerdictPanel';
import { ConfirmDialog } from '../components/common/Feedback';
import {
  fetchChallenges,
  fetchHypotheses,
  fetchIncidentInvestigations,
  fetchInvestigationAgents,
  fetchReasoningTrace,
  fetchVerdict,
  resumeInvestigation,
  startInvestigation,
  fetchSimulatorScenarios,
  triggerScenario,
  resetDemoData,
  exportReasoningTraceUrl,
} from '../services/investigationService';
import { fetchIncidents as getIncidents } from '../services/incidentService';
import { downloadAuthenticatedFile } from '../services/api';
import { AGENT_DEFINITIONS, PREVIEW_INCIDENTS } from '../data/demoPreviewData';
import { useApp } from '../context/AppContext';

export default function InvestigationRoom() {
  const { incidentId: routeIncidentId } = useParams();
  const { backendConnected, selectedIncidentId, setSelectedIncidentId, addToast, refreshSystemStatus } = useApp();

  const [incidents, setIncidents] = useState(PREVIEW_INCIDENTS);
  const [incidentId, setIncidentId] = useState(routeIncidentId || selectedIncidentId || 'INC-001');
  const [agents, setAgents] = useState(AGENT_DEFINITIONS);
  const [hypotheses, setHypotheses] = useState([]);
  const [challenges, setChallenges] = useState([]);
  const [verdict, setVerdict] = useState(null);
  const [reasoningTrace, setReasoningTrace] = useState([]);
  const [compareMode, setCompareMode] = useState('cards');
  const [history, setHistory] = useState([]);
  const [activeExecutionId, setActiveExecutionId] = useState(null);
  const [running, setRunning] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [scenarios, setScenarios] = useState([]);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    if (routeIncidentId) setIncidentId(routeIncidentId);
  }, [routeIncidentId]);

  const loadIncidentData = useCallback(async () => {
    if (!backendConnected) {
      setAgents(AGENT_DEFINITIONS);
      setHypotheses([]);
      setChallenges([]);
      setVerdict(null);
      setHistory([]);
      return;
    }

    try {
      const [incData, invHist, hypData, chalData, verData, scenData, traceData] = await Promise.allSettled([
        getIncidents(),
        fetchIncidentInvestigations(incidentId),
        fetchHypotheses(incidentId),
        fetchChallenges(incidentId),
        fetchVerdict(incidentId),
        fetchSimulatorScenarios(),
        fetchReasoningTrace(incidentId),
      ]);

      if (incData.status === 'fulfilled') {
        const list = Array.isArray(incData.value) ? incData.value : incData.value.items || [];
        if (list.length) setIncidents(list);
      }
      if (invHist.status === 'fulfilled') {
        const runs = Array.isArray(invHist.value) ? invHist.value : invHist.value.items || [];
        setHistory(runs);
        if (runs.length) {
          const latest = runs[0];
          setActiveExecutionId(latest.execution_id);
          const agRes = await fetchInvestigationAgents(latest.execution_id).catch(() => null);
          if (agRes?.agents?.length) setAgents(agRes.agents);
          else if (Array.isArray(agRes) && agRes.length) setAgents(agRes);
        }
      }
      if (hypData.status === 'fulfilled') {
        setHypotheses(Array.isArray(hypData.value) ? hypData.value : hypData.value.items || []);
      }
      if (chalData.status === 'fulfilled') {
        setChallenges(Array.isArray(chalData.value) ? chalData.value : chalData.value.items || []);
      }
      if (verData.status === 'fulfilled') {
        setVerdict(verData.value?.outcome ? verData.value : null);
      }
      if (scenData.status === 'fulfilled') {
        setScenarios(scenData.value?.scenarios || scenData.value || []);
      }
      if (traceData.status === 'fulfilled') {
        setReasoningTrace(traceData.value?.items || []);
      }
    } catch (err) {
      addToast(err.message || 'Failed to load investigation state.', 'error');
    }
  }, [backendConnected, incidentId, addToast]);

  useEffect(() => {
    setSelectedIncidentId(incidentId);
    loadIncidentData();
  }, [incidentId, setSelectedIncidentId, loadIncidentData]);

  const currentIncident =
    incidents.find((i) => i.incident_id === incidentId) || PREVIEW_INCIDENTS[0];

  const completedCount = agents.filter(
    (a) => a.execution_status === 'COMPLETED' || a.execution_status === 'Completed'
  ).length;
  const progressPct = Math.round((completedCount / 8) * 100);

  const handleStart = async () => {
    if (!backendConnected) {
      addToast('Connect the FastAPI backend (Phase 3+) to execute the 8-agent investigation.', 'warning');
      return;
    }
    setRunning(true);
    try {
      const res = await startInvestigation(incidentId);
      setActiveExecutionId(res.execution_id);
      addToast(`Investigation ${res.execution_id} completed (${res.status || 'DONE'}).`, 'success');
      await loadIncidentData();
      await refreshSystemStatus();
    } catch (err) {
      addToast(err.message || 'Investigation failed.', 'error');
    } finally {
      setRunning(false);
    }
  };

  const handleResume = async () => {
    if (!backendConnected || !activeExecutionId) {
      addToast('No paused or failed execution available to resume.', 'warning');
      return;
    }
    setRunning(true);
    try {
      await resumeInvestigation(activeExecutionId);
      addToast(`Resumed execution ${activeExecutionId}.`, 'success');
      await loadIncidentData();
    } catch (err) {
      addToast(err.message || 'Resume failed.', 'error');
    } finally {
      setRunning(false);
    }
  };

  const handleTriggerScenario = async (key) => {
    if (!backendConnected) {
      addToast('Backend required to trigger demo scenarios.', 'warning');
      return;
    }
    try {
      const res = await triggerScenario(key);
      addToast(`Triggered demo scenario: ${res.incident_id}`, 'success');
      await refreshSystemStatus();
      setIncidentId(res.incident_id);
    } catch (err) {
      addToast(err.message || 'Scenario trigger failed.', 'error');
    }
  };

  const handleResetDemo = async () => {
    setConfirmReset(false);
    try {
      await resetDemoData();
      addToast('Demo environment reset to baseline INC-001.', 'success');
      await refreshSystemStatus();
      setIncidentId('INC-001');
      await loadIncidentData();
    } catch (err) {
      addToast(err.message || 'Demo reset failed.', 'error');
    }
  };

  const latestChallenge = challenges[0] || null;

  return (
    <div>
      <div className="page-header">
        <div>
          <h2 className="page-heading">Investigation Room</h2>
          <p className="page-description">
            Analyze evidence, evaluate competing explanations and generate explainable forensic findings.
          </p>
        </div>
        <div className="header-actions">
          <select
            className="select"
            value={incidentId}
            onChange={(e) => setIncidentId(e.target.value)}
            aria-label="Select incident"
          >
            {incidents.map((inc) => (
              <option key={inc.incident_id} value={inc.incident_id}>
                {inc.incident_id} — {inc.title}
              </option>
            ))}
          </select>
          <button className="btn btn-secondary btn-sm" onClick={() => setShowHistory((v) => !v)}>
            <History size={14} /> History ({history.length})
          </button>
          <button className="btn btn-secondary btn-sm" onClick={handleResume} disabled={running || !activeExecutionId}>
            <FastForward size={14} /> Resume
          </button>
          <button className="btn btn-primary btn-sm" onClick={handleStart} disabled={running}>
            {running ? <RotateCcw size={14} /> : <Play size={14} />}
            {running ? 'Running Pipeline...' : verdict ? 'Run Again' : 'Start Investigation'}
          </button>
        </div>
      </div>

      {!backendConnected && (
        <div className="notice-banner warning">
          <Info size={16} style={{ flexShrink: 0, marginTop: 1 }} />
          <span>
            <strong>Awaiting Backend:</strong> No AI hypotheses, challenger critiques, or verdicts are hardcoded in the frontend. Start the FastAPI backend to execute the real 8-agent pipeline.
          </span>
        </div>
      )}

      {/* Incident Overview */}
      <div className="card" style={{ marginBottom: 18 }}>
        <div className="card-body" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
          <div style={{ maxWidth: 740 }}>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 6, flexWrap: 'wrap' }}>
              <span className="mono" style={{ fontWeight: 700, color: 'var(--danger)' }}>
                {currentIncident.incident_id}
              </span>
              <StatusBadge status={currentIncident.severity} />
              <StatusBadge status={currentIncident.status} dot />
              {currentIncident.is_demo && <StatusBadge status="DEMO" />}
            </div>
            <h3 style={{ margin: '0 0 4px', fontSize: 16.5 }}>{currentIncident.title}</h3>
            <p style={{ margin: 0, fontSize: 13, color: 'var(--text-secondary)' }}>
              {currentIncident.description}
            </p>
          </div>
          <div style={{ minWidth: 220 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 6 }}>
              <span style={{ color: 'var(--text-secondary)' }}>Pipeline progress</span>
              <strong>{completedCount} / 8 agents</strong>
            </div>
            <div className="progress-bar-track">
              <div className="progress-bar-fill" style={{ width: `${progressPct}%` }} />
            </div>
          </div>
        </div>
      </div>

      {/* Demo Scenario Trigger Bar when backend is connected */}
      {backendConnected && scenarios.length > 0 && (
        <div className="card" style={{ marginBottom: 18 }}>
          <div className="card-body" style={{ padding: '12px 18px', display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 12.5, fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Sparkles size={14} color="var(--primary)" /> Demo Scenarios:
            </span>
            {scenarios.map((s) => (
              <button
                key={s.scenario_key}
                className="btn btn-secondary btn-sm"
                onClick={() => handleTriggerScenario(s.scenario_key)}
              >
                {s.title}
              </button>
            ))}
            <button
              className="btn btn-ghost btn-sm"
              style={{ marginLeft: 'auto', color: 'var(--danger)' }}
              onClick={() => setConfirmReset(true)}
            >
              Reset Demo
            </button>
          </div>
        </div>
      )}

      {/* Execution History Panel */}
      {showHistory && (
        <div className="card" style={{ marginBottom: 18 }}>
          <div className="card-header">
            <h3 className="card-title">Execution History</h3>
          </div>
          <div className="card-body">
            {history.length === 0 ? (
              <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                No past investigation runs recorded for {incidentId}.
              </div>
            ) : (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Execution ID</th>
                      <th>Status</th>
                      <th>Started</th>
                      <th>Completed Agents</th>
                    </tr>
                  </thead>
                  <tbody>
                    {history.map((run) => (
                      <tr key={run.execution_id}>
                        <td className="mono">{run.execution_id}</td>
                        <td><StatusBadge status={run.status} dot /></td>
                        <td className="mono" style={{ fontSize: 12 }}>{run.started_at}</td>
                        <td>{run.completed_agents ?? '—'} / 8</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Agent Execution Panel */}
      <div style={{ marginBottom: 10 }}>
        <div className="section-label">Agent Execution Panel (8 Specialized Agents)</div>
      </div>
      <div className="metrics-grid" style={{ marginBottom: 22 }}>
        {agents.map((agent, idx) => (
          <AgentStatusCard key={agent.agent_name} agent={agent} index={idx} />
        ))}
      </div>

      {/* Hypothesis Comparison */}
      <div className="card" style={{ marginBottom: 18 }}>
        <div className="card-header">
          <div>
            <h2 className="card-title">Competing Root-Cause Hypotheses</h2>
            <p className="card-subtitle">Side-by-side comparison (non-calibrated alignment scores — not statistical probabilities)</p>
          </div>
          {hypotheses.length > 0 && (
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                className={`btn btn-sm ${compareMode === 'cards' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setCompareMode('cards')}
              >
                Cards
              </button>
              <button
                className={`btn btn-sm ${compareMode === 'table' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setCompareMode('table')}
              >
                Side-by-Side Matrix
              </button>
            </div>
          )}
        </div>
        <div className="card-body">
          {hypotheses.length === 0 ? (
            <div className="empty-state" style={{ padding: '24px 16px' }}>
              <div>No hypotheses generated yet. Click <strong>Start Investigation</strong> once backend is connected.</div>
            </div>
          ) : compareMode === 'table' ? (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Hypothesis</th>
                    <th>Alignment Score*</th>
                    <th>Supporting Evidence</th>
                    <th>Contradictory Evidence</th>
                    <th>Missing Evidence</th>
                  </tr>
                </thead>
                <tbody>
                  {hypotheses.map((h, i) => (
                    <tr key={h.hypothesis_id}>
                      <td>
                        <div className="mono" style={{ fontSize: 11.5, color: 'var(--primary)', fontWeight: 700 }}>
                          {h.hypothesis_id} {i === 0 && '· LEADING'}
                        </div>
                        <div style={{ fontWeight: 600 }}>{h.title}</div>
                        <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{h.explanation}</div>
                      </td>
                      <td className="mono" style={{ fontWeight: 700 }}>{Number(h.support_score).toFixed(0)} / 100</td>
                      <td>{(h.supporting_evidence || []).join(', ') || 'None'}</td>
                      <td>{(h.contradictory_evidence || []).join(', ') || 'None'}</td>
                      <td style={{ fontSize: 12 }}>{(h.missing_evidence || []).join('; ') || 'None'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="two-col-even" style={{ marginBottom: 0 }}>
              {hypotheses.map((h) => (
                <HypothesisCard
                  key={h.hypothesis_id}
                  hypothesis={h}
                  isLeading={verdict?.leading_hypothesis_id === h.hypothesis_id}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Challenger Analysis */}
      <div className="card" style={{ marginBottom: 18 }}>
        <div className="card-header">
          <div>
            <h2 className="card-title">
              <ShieldAlert size={17} color="var(--warning)" />
              Independent Challenger Analysis
            </h2>
            <p className="card-subtitle">
              Evaluates contradictory evidence, timeline consistency, and unruled-out alternatives
            </p>
          </div>
          {latestChallenge && <StatusBadge status={latestChallenge.challenger_result} dot />}
        </div>
        <div className="card-body">
          {!latestChallenge ? (
            <div className="empty-state" style={{ padding: '24px 16px' }}>
              <div>Challenger findings will appear here after Agent 7 completes execution.</div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ fontSize: 13 }}>
                <strong>Target Hypothesis:</strong>{' '}
                <span className="mono">{latestChallenge.hypothesis_id}</span>
              </div>
              <p style={{ margin: 0, fontSize: 13.5 }}>{latestChallenge.findings}</p>
              <div className="two-col-even" style={{ marginBottom: 0 }}>
                <div>
                  <div className="section-label">Challenge Questions</div>
                  <ul style={{ margin: 0, paddingLeft: 18, fontSize: 12.5 }}>
                    {(latestChallenge.challenge_questions || []).map((q, i) => (
                      <li key={i}>{q}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <div className="section-label">Missing / Strengthening Evidence</div>
                  <ul style={{ margin: 0, paddingLeft: 18, fontSize: 12.5 }}>
                    {(latestChallenge.missing_evidence || []).map((m, i) => (
                      <li key={i}>{m}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Verdict Preview */}
      {verdict && <VerdictPanel verdict={verdict} />}

      {/* Forensic Reasoning Trace */}
      <div className="card" style={{ marginTop: 18 }}>
        <div className="card-header">
          <div>
            <h2 className="card-title">Forensic Reasoning Trace</h2>
            <p className="card-subtitle">
              Chronological record of actual agent executions, tool calls, examined evidence, and verdict gates
            </p>
          </div>
          {reasoningTrace.length > 0 && (
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() =>
                  downloadAuthenticatedFile(
                    exportReasoningTraceUrl(incidentId, 'json'),
                    `${incidentId}-reasoning-trace.json`
                  ).catch((err) => addToast(err.message || 'Export failed.', 'error'))
                }
              >
                Export JSON
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() =>
                  downloadAuthenticatedFile(
                    exportReasoningTraceUrl(incidentId, 'markdown'),
                    `${incidentId}-reasoning-trace.md`
                  ).catch((err) => addToast(err.message || 'Export failed.', 'error'))
                }
              >
                Export Markdown
              </button>
            </div>
          )}
        </div>
        <div className="card-body">
          {reasoningTrace.length === 0 ? (
            <div className="empty-state" style={{ padding: '20px 16px' }}>
              <div>Run an investigation to record the chronological forensic reasoning trace.</div>
            </div>
          ) : (
            <div className="timeline-list">
              {reasoningTrace.map((tr) => (
                <div className="timeline-item" key={tr.trace_id}>
                  <span className="timeline-dot" />
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 4, flexWrap: 'wrap' }}>
                    <span className="mono" style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--primary)' }}>
                      Step {tr.step_order}
                    </span>
                    <span style={{ fontWeight: 600, fontSize: 13 }}>{tr.agent_name}</span>
                    <span className="badge badge-neutral">{tr.stage_type}</span>
                    <StatusBadge status={tr.status} />
                  </div>
                  <div style={{ fontSize: 13 }}>{tr.summary}</div>
                  {tr.evidence_refs?.length > 0 && (
                    <div style={{ marginTop: 6, display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                      {tr.evidence_refs.map((eid) => (
                        <span key={eid} className="badge badge-info mono">{eid}</span>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={confirmReset}
        title="Reset Demo Environment?"
        message="This clears simulated incidents, investigations, and generated reports, then restores baseline INC-001 with six demo evidence records."
        confirmLabel="Reset Demo"
        danger
        onConfirm={handleResetDemo}
        onCancel={() => setConfirmReset(false)}
      />
    </div>
  );
}
