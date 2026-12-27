import api from './api';

export const fetchDashboardOverview = () =>
  api.get('/api/dashboard/overview').then((r) => r.data);

export const fetchServices = () =>
  api.get('/api/services').then((r) => r.data);

export const fetchIncidents = (params = {}) =>
  api.get('/api/incidents', { params }).then((r) => r.data);

export const fetchIncidentDetail = (incidentId) =>
  api.get(`/api/incidents/${incidentId}`).then((r) => r.data);

export const fetchTimeline = (incidentId, params = {}) =>
  api.get(`/api/incidents/${incidentId}/timeline`, { params }).then((r) => r.data);

export const fetchGraph = (incidentId) =>
  api.get(`/api/incidents/${incidentId}/graph`).then((r) => r.data);

export const fetchIncidentReplay = (incidentId) =>
  api.get(`/api/incidents/${incidentId}/replay`).then((r) => r.data);

export const fetchBlastRadius = (incidentId, targetService) =>
  api
    .get(`/api/incidents/${incidentId}/blast-radius`, {
      params: targetService ? { target_service: targetService } : {},
    })
    .then((r) => r.data);
