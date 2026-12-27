import api from './api';

export const fetchAdminUsers = (params = {}) =>
  api.get('/api/admin/users', { params }).then((r) => r.data);

export const createAdminUser = (payload) =>
  api.post('/api/admin/users', payload).then((r) => r.data);

export const updateAdminUser = (userId, payload) =>
  api.patch(`/api/admin/users/${userId}`, payload).then((r) => r.data);

export const resetAdminUserPassword = (userId, payload) =>
  api.post(`/api/admin/users/${userId}/reset-password`, payload).then((r) => r.data);

export const fetchAdminUserActivity = (userId) =>
  api.get(`/api/admin/users/${userId}/activity`).then((r) => r.data);

export const fetchLoginAudits = (params = {}) =>
  api.get('/api/admin/login-audits', { params }).then((r) => r.data);

export const fetchAdminSettings = () =>
  api.get('/api/admin/settings').then((r) => r.data);
