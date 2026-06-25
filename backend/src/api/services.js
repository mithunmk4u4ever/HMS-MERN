import api from './axios';

export const authApi = {
  login: (data) => api.post('/auth/login', data),
  me:    ()     => api.get('/auth/me'),
};

export const patientsApi = {
  getAll:  (params) => api.get('/patients', { params }),
  getOne:  (id)     => api.get(`/patients/${id}`),
  create:  (data)   => api.post('/patients', data),
  update:  (id, d)  => api.put(`/patients/${id}`, d),
  remove:  (id)     => api.delete(`/patients/${id}`),
};

export const appointmentsApi = {
  getAll:  (params) => api.get('/appointments', { params }),
  getOne:  (id)     => api.get(`/appointments/${id}`),
  create:  (data)   => api.post('/appointments', data),
  update:  (id, d)  => api.put(`/appointments/${id}`, d),
  remove:  (id)     => api.delete(`/appointments/${id}`),
};

export const opdApi = {
  getAll:  (params) => api.get('/opd', { params }),
  getOne:  (id)     => api.get(`/opd/${id}`),
  create:  (data)   => api.post('/opd', data),
  update:  (id, d)  => api.put(`/opd/${id}`, d),
  remove:  (id)     => api.delete(`/opd/${id}`),
};

export const ipdApi = {
  getAll:   (params) => api.get('/ipd', { params }),
  getOne:   (id)     => api.get(`/ipd/${id}`),
  admit:    (data)   => api.post('/ipd', data),
  discharge:(id, d)  => api.put(`/ipd/${id}/discharge`, d),
};

export const bedsApi = {
  getAll:  (params) => api.get('/beds', { params }),
  update:  (id, d)  => api.put(`/beds/${id}`, d),
};

export const rxApi = {
  getAll:  (params) => api.get('/prescriptions', { params }),
  getOne:  (id)     => api.get(`/prescriptions/${id}`),
  create:  (data)   => api.post('/prescriptions', data),
  update:  (id, d)  => api.put(`/prescriptions/${id}`, d),
  remove:  (id)     => api.delete(`/prescriptions/${id}`),
};

export const labApi = {
  getAll:        (params) => api.get('/lab', { params }),
  getOne:        (id)     => api.get(`/lab/${id}`),
  create:        (data)   => api.post('/lab', data),
  updateResults: (id, d)  => api.put(`/lab/${id}/results`, d),
  advance:       (id)     => api.put(`/lab/${id}/advance`),
  remove:        (id)     => api.delete(`/lab/${id}`),
};

export const pharmacyApi = {
  getAllDrugs:     (params) => api.get('/pharmacy/drugs', { params }),
  getDrug:         (id)     => api.get(`/pharmacy/drugs/${id}`),
  createDrug:      (data)   => api.post('/pharmacy/drugs', data),
  updateDrug:      (id, d)  => api.put(`/pharmacy/drugs/${id}`, d),
  deleteDrug:      (id)     => api.delete(`/pharmacy/drugs/${id}`),
  adjustStock:     (id, d)  => api.put(`/pharmacy/drugs/${id}/stock`, d),
  getAllDispensing: ()       => api.get('/pharmacy/dispense'),
  dispense:        (data)   => api.post('/pharmacy/dispense', data),
};

export const billingApi = {
  getAll:        (params) => api.get('/billing', { params }),
  getOne:        (id)     => api.get(`/billing/${id}`),
  create:        (data)   => api.post('/billing', data),
  recordPayment: (id, d)  => api.put(`/billing/${id}/payment`, d),
  remove:        (id)     => api.delete(`/billing/${id}`),
  stats:         ()       => api.get('/billing/stats'),
};

export const staffApi = {
  getAll:  (params) => api.get('/staff', { params }),
  getOne:  (id)     => api.get(`/staff/${id}`),
  create:  (data)   => api.post('/staff', data),
  update:  (id, d)  => api.put(`/staff/${id}`, d),
  remove:  (id)     => api.delete(`/staff/${id}`),
};

export const dashboardApi = {
  stats: () => api.get('/dashboard/stats'),
};
