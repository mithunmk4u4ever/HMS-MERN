import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { patientsApi } from '../api/services';
import { formatDate, today } from '../utils/helpers';
import { PageHeader, PatientCell, Badge, EmptyState, LoadingSpinner, StatCard } from '../components/UI';
import toast from 'react-hot-toast';

const BLOOD_GROUPS = ['A+','A-','B+','B-','AB+','AB-','O+','O-','Unknown'];

export default function Reception() {
  const qc = useQueryClient();
  const [search, setSearch]     = useState('');
  const [tab, setTab]           = useState('patients');
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId]     = useState(null);
  const [form, setForm]         = useState({});

  const { data: patientsData, isLoading } = useQuery({
    queryKey: ['patients', search],
    queryFn: () => patientsApi.getAll({ search }).then(r => r.data),
    keepPreviousData: true,
  });
  const patients = patientsData?.data || [];

  const createMut = useMutation({ mutationFn: patientsApi.create, onSuccess: () => { toast.success('Patient registered'); qc.invalidateQueries(['patients']); closeForm(); } });
  const updateMut = useMutation({ mutationFn: ({ id, data }) => patientsApi.update(id, data), onSuccess: () => { toast.success('Patient updated'); qc.invalidateQueries(['patients']); closeForm(); } });
  const deleteMut = useMutation({ mutationFn: patientsApi.remove, onSuccess: () => { toast.success('Patient deleted'); qc.invalidateQueries(['patients']); } });

  const openNew = () => { setForm({ gender: 'Male', bloodGroup: 'Unknown' }); setEditId(null); setShowForm(true); };
  const openEdit = (p) => { setForm({ ...p }); setEditId(p._id); setShowForm(true); };
  const closeForm = () => { setShowForm(false); setEditId(null); setForm({}); };

  const handleSubmit = (e) => {
    e.preventDefault();
    editId ? updateMut.mutate({ id: editId, data: form }) : createMut.mutate(form);
  };

  const stats = [
    { label: 'Total Patients',  value: patientsData?.count || 0, icon: 'people',          color: 'hsl(182,90%,50%)' },
    { label: 'Active',          value: patients.filter(p => p.status === 'active').length, icon: 'check_circle', color: 'hsl(142,70%,50%)' },
    { label: 'Registered Today',value: patients.filter(p => p.createdAt?.startsWith(today())).length, icon: 'person_add', color: 'hsl(265,80%,65%)' },
  ];

  return (
    <div>
      <PageHeader title="Reception" subtitle="Patient registration & appointment management">
        <button className="btn btn-primary" onClick={openNew}>
          <span className="material-symbols-rounded">person_add</span> Register Patient
        </button>
      </PageHeader>

      <div className="grid grid-3" style={{ marginBottom: 20 }}>
        {stats.map((s, i) => <StatCard key={s.label} {...s} delay={i * 0.07} />)}
      </div>

      <div style={{ display: 'flex', gap: 12, marginBottom: 20, alignItems: 'center' }}>
        <div className="search-box">
          <span className="material-symbols-rounded">search</span>
          <input className="form-control" placeholder="Search name, ID, phone…" value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>{patientsData?.count || 0} patients</span>
      </div>

      <div className="card p-0">
        <div className="table-wrapper">
          {isLoading ? <LoadingSpinner /> : patients.length === 0 ? <EmptyState icon="people" title="No patients found" /> : (
            <table>
              <thead><tr>
                <th>Patient ID</th><th>Name</th><th>Age/Gender</th><th>Blood</th><th>Phone</th><th>Registered</th><th>Status</th><th>Actions</th>
              </tr></thead>
              <tbody>
                {patients.map(p => (
                  <tr key={p._id}>
                    <td className="td-muted">{p.patientId}</td>
                    <PatientCell patient={p} />
                    <td>{p.age} yrs / {p.gender}</td>
                    <td><span className="badge badge-info">{p.bloodGroup}</span></td>
                    <td>{p.phone}</td>
                    <td className="td-muted">{formatDate(p.createdAt)}</td>
                    <td><Badge status={p.status} /></td>
                    <td>
                      <div className="td-actions">
                        <button className="btn-icon" onClick={() => openEdit(p)} title="Edit"><span className="material-symbols-rounded">edit</span></button>
                        <button className="btn-icon" onClick={() => { if (window.confirm('Delete patient?')) deleteMut.mutate(p._id); }} title="Delete" style={{ color: 'var(--accent-rose)' }}>
                          <span className="material-symbols-rounded">delete</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Patient Form Slide Panel */}
      {showForm && (
        <div className="modal-overlay" onClick={closeForm}>
          <div className="modal-box modal-lg" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">{editId ? 'Edit Patient' : 'Register New Patient'}</div>
              <button className="btn-icon" onClick={closeForm}><span className="material-symbols-rounded">close</span></button>
            </div>
            <div className="modal-body">
              <form id="patient-form" onSubmit={handleSubmit}>
                <div className="form-row-2">
                  <div className="form-group">
                    <label className="form-label">Full Name *</label>
                    <input className="form-control" value={form.name || ''} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required placeholder="Full name" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Phone *</label>
                    <input className="form-control" value={form.phone || ''} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} required placeholder="10-digit phone" />
                  </div>
                </div>
                <div className="form-row-3">
                  <div className="form-group">
                    <label className="form-label">Age</label>
                    <input type="number" className="form-control" value={form.age || ''} onChange={e => setForm(f => ({ ...f, age: e.target.value }))} placeholder="Age" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Gender</label>
                    <select className="form-select" value={form.gender || 'Male'} onChange={e => setForm(f => ({ ...f, gender: e.target.value }))}>
                      {['Male','Female','Other'].map(g => <option key={g}>{g}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Blood Group</label>
                    <select className="form-select" value={form.bloodGroup || 'Unknown'} onChange={e => setForm(f => ({ ...f, bloodGroup: e.target.value }))}>
                      {BLOOD_GROUPS.map(bg => <option key={bg}>{bg}</option>)}
                    </select>
                  </div>
                </div>
                <div className="form-row-2">
                  <div className="form-group">
                    <label className="form-label">Email</label>
                    <input type="email" className="form-control" value={form.email || ''} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} placeholder="patient@email.com" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Emergency Contact</label>
                    <input className="form-control" value={form.emergencyContact || ''} onChange={e => setForm(f => ({ ...f, emergencyContact: e.target.value }))} placeholder="Emergency phone" />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Address</label>
                  <textarea className="form-control" rows={2} value={form.address || ''} onChange={e => setForm(f => ({ ...f, address: e.target.value }))} placeholder="Home address" />
                </div>
              </form>
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={closeForm}>Cancel</button>
              <button className="btn btn-primary" form="patient-form" type="submit" disabled={createMut.isPending || updateMut.isPending}>
                <span className="material-symbols-rounded">save</span> {editId ? 'Update' : 'Register'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
