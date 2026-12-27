import api from './api';

export const fetchEvidenceList = (params = {}) =>
  api.get('/api/evidence', { params }).then((r) => r.data);

export const fetchEvidenceDetail = (evidenceId) =>
  api.get(`/api/evidence/${evidenceId}`).then((r) => r.data);

export const fetchEvidenceRaw = (evidenceId) =>
  api.get(`/api/evidence/${evidenceId}/raw`).then((r) => r.data);

export const verifyEvidenceIntegrity = (evidenceId) =>
  api.post(`/api/evidence/${evidenceId}/verify`).then((r) => r.data);

export const fetchIntegrityHistory = (params = {}) =>
  api.get('/api/integrity/history', { params }).then((r) => r.data);

export const fetchEvidenceCustody = (evidenceId) =>
  api.get(`/api/evidence/${evidenceId}/custody`).then((r) => r.data);
