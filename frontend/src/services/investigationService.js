import api, { API_BASE_URL } from './api';

export const startInvestigation = (incidentId, payload = {}) =>
  api.post(`/api/incidents/${incidentId}/investigate`, payload).then((r) => r.data);

export const resumeInvestigation = (executionId) =>
  api.post(`/api/investigations/${executionId}/resume`).then((r) => r.data);

export const fetchInvestigation = (executionId) =>
  api.get(`/api/investigations/${executionId}`).then((r) => r.data);

export const fetchInvestigationAgents = (executionId) =>
  api.get(`/api/investigations/${executionId}/agents`).then((r) => r.data);

export const fetchIncidentInvestigations = (incidentId) =>
  api.get(`/api/incidents/${incidentId}/investigations`).then((r) => r.data);

export const fetchHypotheses = (incidentId) =>
  api.get(`/api/incidents/${incidentId}/hypotheses`).then((r) => r.data);

export const fetchChallenges = (incidentId) =>
  api.get(`/api/incidents/${incidentId}/challenges`).then((r) => r.data);

export const fetchVerdict = (incidentId) =>
  api.get(`/api/incidents/${incidentId}/verdict`).then((r) => r.data);

export const fetchReasoningTrace = (incidentId) =>
  api.get(`/api/incidents/${incidentId}/reasoning-trace`).then((r) => r.data);

export const exportReasoningTraceUrl = (incidentId, format = 'json') =>
  `${API_BASE_URL}/api/incidents/${incidentId}/reasoning-trace/export?format=${format}`;

export const generateReport = (incidentId) =>
  api.post(`/api/incidents/${incidentId}/reports`).then((r) => r.data);

export const fetchReports = () =>
  api.get('/api/reports').then((r) => r.data);

export const fetchReportDetail = (reportId) =>
  api.get(`/api/reports/${reportId}`).then((r) => r.data);

export const getReportDownloadUrl = (reportId) =>
  `${API_BASE_URL}/api/reports/${reportId}/download`;

export const getApprovalPackageDownloadUrl = (reportId) =>
  `${API_BASE_URL}/api/reports/${reportId}/approval-package`;

export const fetchBenchmarkCategories = () =>
  api.get('/api/benchmark/categories').then((r) => r.data);

export const runBenchmarkSuite = () =>
  api.post('/api/benchmark/run').then((r) => r.data);

export const fetchAuditLogs = (params = {}) =>
  api.get('/api/audit-logs', { params }).then((r) => r.data);

export const fetchSecurityStatus = () =>
  api.get('/api/security/status').then((r) => r.data);

export const fetchSimulatorScenarios = () =>
  api.get('/api/simulator/scenarios').then((r) => r.data);

export const triggerScenario = (scenarioKey) =>
  api.post(`/api/simulator/scenarios/${scenarioKey}/trigger`).then((r) => r.data);

export const resetDemoData = () =>
  api.post('/api/simulator/reset').then((r) => r.data);
