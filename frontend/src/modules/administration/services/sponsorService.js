import apiClient from '@/services/http/httpClient';

export const sponsorService = {
  list: (params) => apiClient.get('/admin/sponsors', { params }),
  getById: (id) => apiClient.get(`/admin/sponsors/${id}`),
  create: (payload) => apiClient.post('/admin/sponsors', payload),
  update: (id, payload) => apiClient.put(`/admin/sponsors/${id}`, payload),
  updateStatus: (id, status) => apiClient.patch(`/admin/sponsors/${id}/status`, { partnershipStatus: status }),
  delete: (id) => apiClient.delete(`/admin/sponsors/${id}`),
  createCompetition: (payload) => apiClient.post('/admin/sponsors/competitions', payload),
  updateDisbursement: (id, receivedCash) => apiClient.patch(`/admin/sponsors/competitions/${id}/disbursement`, { receivedCash }),
  updateDeliverable: (id, payload) => apiClient.patch(`/admin/sponsors/deliverables/${id}`, payload),
  createContactLog: (id, payload) => apiClient.post(`/admin/sponsors/${id}/contact-logs`, payload),
  uploadLogo: (file) => { const fd = new FormData(); fd.append('file', file); return apiClient.post('/admin/sponsors/upload-logo', fd); },
  uploadDocument: (file) => { const fd = new FormData(); fd.append('file', file); return apiClient.post('/admin/sponsors/upload-document', fd); },
  exportList: () => apiClient.get('/admin/sponsors/export-excel', { responseType: 'blob' }),
  exportDetail: (id) => apiClient.get(`/admin/sponsors/${id}/export-excel`, { responseType: 'blob' }),
};
export default sponsorService;
