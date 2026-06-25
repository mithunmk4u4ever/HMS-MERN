import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { opdApi, patientsApi, staffApi } from '../api/services';
import { formatDate, formatDateTime } from '../utils/helpers';
import { PageHeader, PatientCell, Badge, EmptyState, LoadingSpinner } from '../components/UI';
import toast from 'react-hot-toast';

export default function OPD() {
  const qc = useQueryClient();
  const [filterStatus, setFilterStatus] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId]     = useState(null);
  const [form, setForm]         = useState({});

  const { data: visitsData, isLoading } = useQuery({
    queryKey: ['opd-visits', filterStatus],
    queryFn: () => opdApi.getAll(filterStatus ? { status: filterStatus } : {}).then(r => r.data),
  });
  const { data: pData } = useQuery({ queryKey: ['patients'], queryFn: () => patientsApi.getAll({}).then(r => r.data) });
  const { data: sData } = useQuery({ queryKey: ['staff'], queryFn: () => staffApi.getAll({ role: 'Doctor' }).then(r => r.data) });

  const visits   = visitsData?.data || [];
  const patients = pData?.data || [];
  const doctors  = sData?.data || [];

  const createMut = useMutation({ mutationFn: opdApi.create, onSuccess: () => { toast.success('OPD visit created'); qc.invalidateQueries(['opd-visits']); closeForm(); } });
  const updateMut = useMutation({ mutationFn: ({ id, data }) => opdApi.update(id, data), onSuccess: () => { toast.success('Visit updated'); qc.invalidateQueries(['opd-visits']); closeForm(); } });
  const deleteMut = useMutation({ mutationFn: opdApi.remove, onSuccess: () => { toast.success('Visit deleted'); qc.invalidateQueries(['opd-visits']); } });

  const openNew  = () => { setForm({ status: 'waiting' }); setEditId(null); setShowForm(true); };
  const openEdit = (v) => { setForm({ ...v, patient: v.patient?._id, doctor: v.doctor?._id }); setEditId(v._id); setShowForm(true); };
  const closeForm= () => { setShowForm(false); setEditId(null); setForm({}); };

  const handleSubmit = (e) => {
    e.preventDefault();
    editId ? updateMut.mutate({ id: editId, data: form }) : createMut.mutate(form);
  };

  const STATUS_TABS = ['','waiting','in-progress','completed'];

  return (
    <div>
      <PageHeader title="OPD" subtitle="Outpatient visits, vitals & consultations">
        <button className="btn btn-primary" onClick={openNew}>
          <span className="material-symbols-rounded">add</span> New Visit
        </button>
      </PageHeader>

      <div className="tabs" style={{ marginBottom: 20 }}>
        {[['All',''],['Waiting','waiting'],['In Progress','in-progress'],['Completed','completed']].map(([label, val]) => (
          <button key={val} className={`tab-btn ${filterStatus === val ? 'active' : ''}`} onClick={() => setFilterStatus(val)}>{label}</button>
        ))}
      </div>

      <div className="card p-0">
        <div className="table-wrapper">
          {isLoading ? <LoadingSpinner /> : visits.length === 0 ? <EmptyState icon="medical_services" title="No OPD visits found" /> : (
            <table>
              <thead><tr>
                <th>Visit ID</th><th>Patient</th><th>Doctor</th><th>Chief Complaint</th><th>Diagnosis</th><th>Date</th><th>Status</th><th>Actions</th>
              </tr></thead>
              <tbody>
                {visits.map(v => (
                  <tr key={v._id}>
                    <td className="td-muted">{v.visitId}</td>
                    <PatientCell patient={v.patient} />
                    <td>{v.doctor?.name || '—'}</td>
                    <td className="truncate" style={{ maxWidth: 180 }}>{v.chiefComplaint || '—'}</td>
                    <td className="truncate" style={{ maxWidth: 160 }}>{v.diagnosis || <em style={{ color: 'var(--text-muted)' }}>Pending</em>}</td>
                    <td className="td-muted">{formatDate(v.date)}</td>
                    <td><Badge status={v.status} /></td>
                    <td>
                      <div className="td-actions">
                        <button className="btn-icon" onClick={() => openEdit(v)} title="Edit"><span className="material-symbols-rounded">edit</span></button>
                        <button className="btn-icon" onClick={() => updateMut.mutate({ id: v._id, data: { status: 'completed' } })} title="Complete" style={{ color: 'var(--accent-green)' }}>
                          <span className="material-symbols-rounded">check_circle</span>
                        </button>
                        <button className="btn-icon" onClick={() => { if (window.confirm('Delete?')) deleteMut.mutate(v._id); }} style={{ color: 'var(--accent-rose)' }}>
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

      {showForm && (
        <div className="modal-overlay" onClick={closeForm}>
          <div className="modal-box modal-lg" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">{editId ? 'Edit OPD Visit' : 'New OPD Visit'}</div>
              <button className="btn-icon" onClick={closeForm}><span className="material-symbols-rounded">close</span></button>
            </div>
            <div className="modal-body">
              <form id="opd-form" onSubmit={handleSubmit}>
                <div className="form-row-2">
                  <div className="form-group">
                    <label className="form-label">Patient *</label>
                    <select className="form-select" value={form.patient || ''} onChange={e => setForm(f => ({ ...f, patient: e.target.value }))} required>
                      <option value="">Select patient…</option>
                      {patients.map(p => <option key={p._id} value={p._id}>{p.name} ({p.patientId})</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Doctor *</label>
                    <select className="form-select" value={form.doctor || ''} onChange={e => setForm(f => ({ ...f, doctor: e.target.value }))} required>
                      <option value="">Select doctor…</option>
                      {doctors.map(d => <option key={d._id} value={d._id}>{d.name}</option>)}
                    </select>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Chief Complaint</label>
                  <input className="form-control" value={form.chiefComplaint || ''} onChange={e => setForm(f => ({ ...f, chiefComplaint: e.target.value }))} placeholder="Primary complaint…" />
                </div>
                <div className="section-title" style={{ marginBottom: 10 }}>Vitals</div>
                <div className="form-row" style={{ gridTemplateColumns: 'repeat(3,1fr)' }}>
                  {[['bp','Blood Pressure','120/80 mmHg'],['pulse','Pulse','72 bpm'],['temp','Temperature','98.6°F'],['spo2','SpO2','98%'],['weight','Weight (kg)','70'],['height','Height (cm)','170']].map(([field, label, placeholder]) => (
                    <div className="form-group" key={field}>
                      <label className="form-label">{label}</label>
                      <input className="form-control" value={form.vitals?.[field] || ''} onChange={e => setForm(f => ({ ...f, vitals: { ...f.vitals, [field]: e.target.value } }))} placeholder={placeholder} />
                    </div>
                  ))}
                </div>
                <div className="form-group">
                  <label className="form-label">Diagnosis</label>
                  <input className="form-control" value={form.diagnosis || ''} onChange={e => setForm(f => ({ ...f, diagnosis: e.target.value }))} placeholder="Clinical diagnosis…" />
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea className="form-control" rows={3} value={form.notes || ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} placeholder="Clinical notes…" />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={form.status || 'waiting'} onChange={e => setForm(f => ({ ...f, status: e.target.value }))}>
                    <option value="waiting">Waiting</option>
                    <option value="in-progress">In Progress</option>
                    <option value="completed">Completed</option>
                  </select>
                </div>
              </form>
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={closeForm}>Cancel</button>
              <button className="btn btn-primary" form="opd-form" type="submit">
                <span className="material-symbols-rounded">save</span> Save
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
