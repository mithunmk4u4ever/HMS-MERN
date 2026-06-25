import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ipdApi, bedsApi, patientsApi, staffApi } from '../api/services';
import { formatDate, daysBetween } from '../utils/helpers';
import { PageHeader, PatientCell, Badge, EmptyState, LoadingSpinner, StatCard } from '../components/UI';
import toast from 'react-hot-toast';

export default function IPD() {
  const qc = useQueryClient();
  const [activeTab, setActiveTab]         = useState('beds');
  const [selectedWard, setSelectedWard]   = useState('');
  const [showAdmitForm, setShowAdmitForm] = useState(false);
  const [admitForm, setAdmitForm]         = useState({});
  const [prefillBed, setPrefillBed]       = useState('');
  const [showDischarge, setShowDischarge] = useState(null);
  const [dischargeForm, setDischargeForm] = useState({});

  const { data: bData } = useQuery({ queryKey: ['beds'], queryFn: () => bedsApi.getAll({}).then(r => r.data) });
  const { data: admData, isLoading } = useQuery({ queryKey: ['admissions'], queryFn: () => ipdApi.getAll({}).then(r => r.data) });
  const { data: pData } = useQuery({ queryKey: ['patients'], queryFn: () => patientsApi.getAll({}).then(r => r.data) });
  const { data: sData } = useQuery({ queryKey: ['staff-doctors'], queryFn: () => staffApi.getAll({ role: 'Doctor' }).then(r => r.data) });

  const beds      = bData?.data || [];
  const admissions= admData?.data || [];
  const patients  = pData?.data || [];
  const doctors   = sData?.data || [];

  const admitMut = useMutation({ mutationFn: ipdApi.admit, onSuccess: () => { toast.success('Patient admitted'); qc.invalidateQueries(['admissions']); qc.invalidateQueries(['beds']); setShowAdmitForm(false); } });
  const dischMut = useMutation({ mutationFn: ({ id, data }) => ipdApi.discharge(id, data), onSuccess: () => { toast.success('Patient discharged'); qc.invalidateQueries(['admissions']); qc.invalidateQueries(['beds']); setShowDischarge(null); } });
  const bedUpd   = useMutation({ mutationFn: ({ id, data }) => bedsApi.update(id, data), onSuccess: () => { toast.success('Bed updated'); qc.invalidateQueries(['beds']); } });

  const wards = [...new Set(beds.map(b => b.ward))];
  const stats = [
    { label: 'Total Beds',    value: beds.length, icon: 'hotel', color: 'hsl(182,90%,50%)' },
    { label: 'Occupied',      value: beds.filter(b => b.status === 'occupied').length,     icon: 'bed',           color: 'hsl(350,85%,62%)' },
    { label: 'Available',     value: beds.filter(b => b.status === 'available').length,    icon: 'check_circle',  color: 'hsl(142,70%,50%)' },
    { label: 'Maintenance',   value: beds.filter(b => b.status === 'maintenance').length,  icon: 'build',         color: 'hsl(38,95%,58%)' },
  ];

  const openAdmit = (bedId = '') => { setPrefillBed(bedId); setAdmitForm({}); setShowAdmitForm(true); };

  return (
    <div>
      <PageHeader title="Inpatient Department" subtitle="Bed management, admissions & discharges">
        <button className="btn btn-primary" onClick={() => openAdmit()}>
          <span className="material-symbols-rounded">person_add</span> Admit Patient
        </button>
      </PageHeader>

      <div className="grid grid-4" style={{ marginBottom: 24 }}>
        {stats.map((s, i) => <StatCard key={s.label} {...s} delay={i * 0.07} />)}
      </div>

      <div className="tabs">
        {[['beds','Bed Map','grid_view'],['admitted','Admissions','list'],['discharged','Discharged','exit_to_app']].map(([val, label, icon]) => (
          <button key={val} className={`tab-btn ${activeTab === val ? 'active' : ''}`} onClick={() => setActiveTab(val)}>
            <span className="material-symbols-rounded">{icon}</span> {label}
          </button>
        ))}
      </div>

      {/* BED MAP */}
      {activeTab === 'beds' && (
        <div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', margin: '16px 0' }}>
            <button className={`chip ${!selectedWard ? 'active' : ''}`} onClick={() => setSelectedWard('')}>All Wards</button>
            {wards.map(w => <button key={w} className={`chip ${selectedWard === w ? 'active' : ''}`} onClick={() => setSelectedWard(w)}>{w}</button>)}
          </div>
          {(selectedWard ? [selectedWard] : wards).map(ward => {
            const wb  = beds.filter(b => b.ward === ward);
            const occ = wb.filter(b => b.status === 'occupied').length;
            return (
              <div key={ward} className="card" style={{ marginBottom: 20 }}>
                <div className="card-header">
                  <div className="card-title"><span className="material-symbols-rounded">bed</span> {ward} Ward</div>
                  <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>{occ}/{wb.length} occupied</span>
                </div>
                <div className="bed-grid">
                  {wb.map(bed => (
                    <div key={bed._id} className={`bed-cell ${bed.status}`}
                      onClick={() => {
                        if (bed.status === 'available') openAdmit(bed._id);
                        else if (bed.status === 'maintenance') bedUpd.mutate({ id: bed._id, data: { status: 'available' } });
                        else {
                          const adm = admissions.find(a => a.bed?._id === bed._id && a.status === 'admitted');
                          if (adm) setShowDischarge(adm);
                        }
                      }}
                      title={bed.status}
                    >
                      <span className="material-symbols-rounded">{bed.status === 'occupied' ? 'bed' : bed.status === 'maintenance' ? 'build' : 'hotel'}</span>
                      <div className="bed-number">{bed.number}</div>
                      {bed.status === 'occupied' && bed.patient && <div className="bed-patient">{bed.patient.name}</div>}
                    </div>
                  ))}
                </div>
                <div style={{ display: 'flex', gap: 16, marginTop: 14, fontSize: 11, color: 'var(--text-muted)' }}>
                  <span style={{ color: 'hsl(142,70%,55%)' }}>■ Available</span>
                  <span style={{ color: 'hsl(350,85%,67%)' }}>■ Occupied</span>
                  <span style={{ color: 'hsl(38,95%,63%)' }}>■ Maintenance</span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ADMISSIONS LIST */}
      {(activeTab === 'admitted' || activeTab === 'discharged') && (
        <div className="card p-0">
          <div className="table-wrapper">
            {isLoading ? <LoadingSpinner /> : (
              <table>
                <thead><tr><th>IPD ID</th><th>Patient</th><th>Doctor</th><th>Ward/Bed</th><th>Admit Date</th><th>{activeTab === 'discharged' ? 'Discharge Date' : 'Duration'}</th><th>Status</th><th>Actions</th></tr></thead>
                <tbody>
                  {admissions.filter(a => activeTab === 'discharged' ? a.status === 'discharged' : a.status === 'admitted').map(a => (
                    <tr key={a._id}>
                      <td className="td-muted">{a.admissionId}</td>
                      <PatientCell patient={a.patient} />
                      <td>{a.doctor?.name || '—'}</td>
                      <td><span className="badge badge-info">{a.ward}</span> {a.bed?.number}</td>
                      <td className="td-muted">{formatDate(a.admitDate)}</td>
                      <td>{activeTab === 'discharged' ? formatDate(a.dischargeDate) : `${daysBetween(a.admitDate, null)} day(s)`}</td>
                      <td><Badge status={a.status} /></td>
                      <td>
                        <div className="td-actions">
                          {a.status === 'admitted' && (
                            <button className="btn btn-sm btn-danger" onClick={() => { setShowDischarge(a); setDischargeForm({}); }}>Discharge</button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* Admit Modal */}
      {showAdmitForm && (
        <div className="modal-overlay" onClick={() => setShowAdmitForm(false)}>
          <div className="modal-box modal-lg" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">Admit Patient (IPD)</div>
              <button className="btn-icon" onClick={() => setShowAdmitForm(false)}><span className="material-symbols-rounded">close</span></button>
            </div>
            <div className="modal-body">
              <form id="admit-form" onSubmit={e => { e.preventDefault(); admitMut.mutate(admitForm); }}>
                <div className="form-row-2">
                  <div className="form-group">
                    <label className="form-label">Patient *</label>
                    <select className="form-select" required value={admitForm.patient || ''} onChange={e => setAdmitForm(f => ({ ...f, patient: e.target.value }))}>
                      <option value="">Select patient…</option>
                      {patients.map(p => <option key={p._id} value={p._id}>{p.name} ({p.patientId})</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Admitting Doctor *</label>
                    <select className="form-select" required value={admitForm.doctor || ''} onChange={e => setAdmitForm(f => ({ ...f, doctor: e.target.value }))}>
                      <option value="">Select doctor…</option>
                      {doctors.map(d => <option key={d._id} value={d._id}>{d.name}</option>)}
                    </select>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Bed *</label>
                  <select className="form-select" required value={admitForm.bed || prefillBed} onChange={e => setAdmitForm(f => ({ ...f, bed: e.target.value }))}>
                    <option value="">Select available bed…</option>
                    {beds.filter(b => b.status === 'available').map(b => <option key={b._id} value={b._id}>{b.ward} — {b.number} ({b.type})</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Reason for Admission *</label>
                  <textarea className="form-control" rows={3} required value={admitForm.reason || ''} onChange={e => setAdmitForm(f => ({ ...f, reason: e.target.value }))} placeholder="Chief complaint…" />
                </div>
              </form>
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setShowAdmitForm(false)}>Cancel</button>
              <button className="btn btn-primary" form="admit-form" type="submit" disabled={admitMut.isPending}>
                <span className="material-symbols-rounded">person_add</span> Admit
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Discharge Modal */}
      {showDischarge && (
        <div className="modal-overlay" onClick={() => setShowDischarge(null)}>
          <div className="modal-box" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">Discharge — {showDischarge.patient?.name}</div>
              <button className="btn-icon" onClick={() => setShowDischarge(null)}><span className="material-symbols-rounded">close</span></button>
            </div>
            <div className="modal-body">
              <form id="disch-form" onSubmit={e => { e.preventDefault(); dischMut.mutate({ id: showDischarge._id, data: dischargeForm }); }}>
                <div className="form-group">
                  <label className="form-label">Discharge Condition</label>
                  <select className="form-select" value={dischargeForm.dischargeCondition || 'Improved'} onChange={e => setDischargeForm(f => ({ ...f, dischargeCondition: e.target.value }))}>
                    {['Improved','Stable','Recovered','Referred','LAMA'].map(c => <option key={c}>{c}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Discharge Summary</label>
                  <textarea className="form-control" rows={4} value={dischargeForm.dischargeNotes || ''} onChange={e => setDischargeForm(f => ({ ...f, dischargeNotes: e.target.value }))} placeholder="Discharge notes…" />
                </div>
              </form>
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setShowDischarge(null)}>Cancel</button>
              <button className="btn btn-success" form="disch-form" type="submit" disabled={dischMut.isPending}>
                <span className="material-symbols-rounded">exit_to_app</span> Discharge
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
