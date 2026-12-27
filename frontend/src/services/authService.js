import api, { setAuthTokens } from './api';

export const fetchAuthConfig = () =>
  api.get('/api/auth/config').then((r) => r.data);

export const loginUser = async (payload) => {
  const data = await api.post('/api/auth/login', payload).then((r) => r.data);
  setAuthTokens({ csrf: data.csrf_token, access: data.access_token });
  return data;
};

export const registerUser = (payload) =>
  api.post('/api/auth/register', payload).then((r) => r.data);

export const logoutUser = async () => {
  try {
    await api.post('/api/auth/logout');
  } finally {
    setAuthTokens({ csrf: null, access: null });
  }
};

export const fetchCurrentUser = () =>
  api.get('/api/auth/me').then((r) => r.data);

export const changePassword = (payload) =>
  api.post('/api/auth/change-password', payload).then((r) => r.data);

export const requestPasswordReset = (payload) =>
  api.post('/api/auth/forgot-password', payload).then((r) => r.data);
