import axios from 'axios';

const API = axios.create({ baseURL: '/api' });

API.interceptors.request.use(config => {
  const token = localStorage.getItem('access_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

API.interceptors.response.use(
  res => res,
  async err => {
    const original = err.config;
    if (err.response?.status === 401 && !original._retry) {
      original._retry = true;
      try {
        const refresh = localStorage.getItem('refresh_token');
        const { data } = await axios.post('/api/auth/token/refresh/', { refresh });
        localStorage.setItem('access_token', data.access);
        original.headers.Authorization = 'Bearer ' + data.access;
        return API(original);
      } catch {
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        window.location.href = '/login';
      }
    }
    return Promise.reject(err);
  }
);

export const authAPI = {
  register:   data => API.post('/auth/register/', data),
  login:      data => API.post('/auth/login/', data),
  profile:    ()   => API.get('/auth/profile/'),
  adminStats: ()   => API.get('/auth/admin/stats/'),
};

export const documentsAPI = {
  upload:    formData => API.post('/documents/upload/', formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
  list:      ()       => API.get('/documents/'),
  detail:    id       => API.get('/documents/' + id + '/'),
  delete:    id       => API.delete('/documents/' + id + '/'),
  adminList: ()       => API.get('/documents/admin/all/'),
};

export const notarizationAPI = {
  notarize:           documentId => API.post('/notarization/notarize/', { document_id: documentId }),
  verify:             formData   => API.post('/notarization/verify/', formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
  history:            ()         => API.get('/notarization/history/'),
  adminLogs:          ()         => API.get('/notarization/admin/logs/'),
  adminDashboard:     ()         => API.get('/notarization/admin/dashboard/'),
  verificationDetail: (id)       => API.get(`/notarization/verification/${id}/`),
};

export default API;