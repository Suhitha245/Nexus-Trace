import api from './api';

export const fetchCopilotSuggestions = (incidentId) =>
  api
    .get('/api/copilot/suggestions', {
      params: incidentId ? { incident_id: incidentId } : {},
    })
    .then((r) => r.data);

export const sendCopilotMessage = (payload, signal) =>
  api.post('/api/copilot/chat', payload, { signal }).then((r) => r.data);

export const sendCopilotAttachment = (formData, signal) =>
  api
    .post('/api/copilot/chat/upload', formData, {
      signal,
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    .then((r) => r.data);

export const fetchConversations = (params = {}) =>
  api.get('/api/copilot/conversations', { params }).then((r) => r.data);

export const createConversation = (payload) =>
  api.post('/api/copilot/conversations', payload).then((r) => r.data);

export const fetchConversationDetail = (conversationId) =>
  api.get(`/api/copilot/conversations/${conversationId}`).then((r) => r.data);

export const updateConversation = (conversationId, payload) =>
  api.patch(`/api/copilot/conversations/${conversationId}`, payload).then((r) => r.data);

export const deleteConversation = (conversationId) =>
  api.delete(`/api/copilot/conversations/${conversationId}`).then((r) => r.data);

export const submitCopilotFeedback = (payload) =>
  api.post('/api/copilot/feedback', payload).then((r) => r.data);
