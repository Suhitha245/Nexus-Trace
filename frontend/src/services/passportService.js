import api, { API_BASE_URL } from './api';

export const fetchPassports = (incidentId) =>
  api.get('/api/passports', { params: incidentId ? { incident_id: incidentId } : {} }).then((r) => r.data);

export const generatePassport = (incidentId) =>
  api.post(`/api/incidents/${incidentId}/passports`).then((r) => r.data);

export const fetchPassportDetail = (passportId) =>
  api.get(`/api/passports/${passportId}`).then((r) => r.data);

export const verifyPassport = (payload) =>
  api.post('/api/passports/verify', payload).then((r) => r.data);

export const getPassportDownloadUrl = (passportId, format = 'json') =>
  `${API_BASE_URL}/api/passports/${passportId}/download?format=${format}`;
