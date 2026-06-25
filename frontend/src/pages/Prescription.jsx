import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { rxApi, patientsApi, staffApi, pharmacyApi } from '../api/services';
import { formatDate } from '../utils/helpers';
import { PageHeader, PatientCell, Badge, EmptyState, LoadingSpinner } from '../components/UI';
import toast from 'react-hot-toast';

const FREQUENCIES = ['OD (Once Daily)','BD (Twice Daily)','TDS (Thrice Daily)','QID (Four times)','SOS (As Needed)','HS (Bedtime)','STAT (Immediately)'];
const DURATIONS   = ['1 day','3 days','5 days','7 days','10 days','14 days','30 days','Ongoing'];

export default function Prescription() {
  const qc = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm]         = useState({});
  const [meds, setMeds]         = useState([]);
  const [newMed, setNewMed]     = useState({ name:'', dose:'', frequency: FREQUENCIES[0], duration: DURATIONS[2], instructions: '' });

  const { data: rxData, isLoading } = useQuery({ queryKey: ['prescriptions'], queryFn: () => rxApi.getAll({}).then(r => r.data) });
  const { data: pData } = useQuery({ queryKey: ['patients'], queryFn: () => patientsApi.getAll({}).then(r => r.data) });
  const { data: sData } = useQuery({ queryKey: ['staff-doctors'], queryFn: () => staffApi.getAll({ role: 'Doctor' }).then(r => r.data) });
  const { data: dData } = useQuery({ queryKey: ['drugs'], queryFn: () => pharmacyApi.getAllDrugs({}).then(r => r.data) });

  const prescriptions = rxData?.data || [];
  const patients      = pData?.data || [];
  const doctors       = sData?.data || [];
  const drugs         = dData?.data || [];

  const createMut = useMutation({ mutationFn: rxApi.create, onSuccess: () => { toast.success('Prescription saved'); qc.invalidateQueries(['prescriptions']); closeForm(); } });
  const deleteMut = useMutation({ mutationFn: rxApi.remove, onSuccess: () => { toast.success('Deleted'); qc.invalidateQueries(['prescriptions']); } });

  const openNew  = () => { setForm({}); setMeds([]); setShowForm(true); };
  const closeForm= () => { setShowForm(false); setForm({}); setMeds([]); };

  const addMed = () => {
    if (!newMed.name) { toast.error('Enter drug name'); return; }
    setMeds(m => [...m, { ...newMed }]);
    setNewMed({ name:'', dose:'', frequency: FREQUENCIES[0], duration: DURATIONS[2], instructions:'' });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!meds.length) { toast.error('Add at least one medication'); return; }
    createMut.mutate({ ...form, medications: meds });
  };

  return (
    <div>
      <PageHeader title="Prescription" subtitle="Write and manage medication orders">
        <button className="btn btn-primary" onClick={openNew}>
          <span className="material-symbols-rounded">add</span> New Prescription
        </button>
      </PageHeader>

      <div className="card p-0">
        <div className="table-wrapper">
          {isLoading ? <LoadingSpinner /> : prescriptions.length === 0 ? <EmptyState icon="description" title="No prescriptions" /> : (
            <table>
              <thead><tr><th>Rx ID</th><th>Patient</th><th>Doctor</th><th>Diagnosis</th><th>Drugs</th><th>Date</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>
                {prescriptions.map(r => (
                  <tr key={r._id}>
                    <td className="td-muted">{r.rxId}</td>
                    <PatientCell patient={r.patient} />
                    <td>{r.doctor?.name || '—'}</td>
                    <td className="truncate" style={{ maxWidth: 160 }}>{r.diagnosis}</td>
                    <td><span className="badge badge-info">{r.medications?.length || 0} drug(s)</span></td>
                    <td className="td-muted">{formatDate(r.date)}</td>
                    <td><Badge status={r.status} /></td>
                    <td>
                      <div className="td-actions">
                        <button className="btn-icon" onClick={() => { if (window.confirm('Delete prescription?')) deleteMut.mutate(r._id); }} style={{ color: 'var(--accent-rose)' }}>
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
          <div className="modal-box modal-xl" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">Write Prescription</div>
              <button className="btn-icon" onClick={closeForm}><span className="material-symbols-rounded">close</span></button>
            </div>
            <div className="modal-body">
              <form id="rx-form" onSubmit={handleSubmit}>
                <div className="form-row-3">
                  <div className="form-group">
                    <label className="form-label">Patient *</label>
                    <select className="form-select" required value={form.patient||''} onChange={e => setForm(f=>({...f, patient:e.target.value}))}>
                      <option value="">Select patient…</option>
                      {patients.map(p=><option key={p._id} value={p._id}>{p.name} ({p.patientId})</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Doctor *</label>
                    <select className="form-select" required value={form.doctor||''} onChange={e => setForm(f=>({...f, doctor:e.target.value}))}>
                      <option value="">Select doctor…</option>
                      {doctors.map(d=><option key={d._id} value={d._id}>{d.name}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Diagnosis *</label>
                    <input className="form-control" required value={form.diagnosis||''} onChange={e=>setForm(f=>({...f,diagnosis:e.target.value}))} placeholder="Clinical diagnosis…" />
                  </div>
                </div>

                <div className="section-title" style={{marginBottom:10}}><span className="material-symbols-rounded">medication</span> Add Medications</div>
                <div style={{ display:'flex', gap:8, flexWrap:'wrap', alignItems:'flex-end', marginBottom:12 }}>
                  <div className="form-group" style={{ flex:'2',minWidth:150, marginBottom:0 }}>
                    <label className="form-label">Drug Name</label>
                    <input className="form-control" value={newMed.name} onChange={e=>setNewMed(m=>({...m,name:e.target.value}))} placeholder="Drug name…" list="drug-list" />
                    <datalist id="drug-list">{drugs.map(d=><option key={d._id} value={d.name} />)}</datalist>
                  </div>
                  <div className="form-group" style={{ flex:1, minWidth:90, marginBottom:0 }}>
                    <label className="form-label">Dose</label>
                    <input className="form-control" value={newMed.dose} onChange={e=>setNewMed(m=>({...m,dose:e.target.value}))} placeholder="500mg" />
                  </div>
                  <div className="form-group" style={{ flex:'1.5', minWidth:130, marginBottom:0 }}>
                    <label className="form-label">Frequency</label>
                    <select className="form-select" value={newMed.frequency} onChange={e=>setNewMed(m=>({...m,frequency:e.target.value}))}>
                      {FREQUENCIES.map(f=><option key={f}>{f}</option>)}
                    </select>
                  </div>
                  <div className="form-group" style={{ flex:1, minWidth:100, marginBottom:0 }}>
                    <label className="form-label">Duration</label>
                    <select className="form-select" value={newMed.duration} onChange={e=>setNewMed(m=>({...m,duration:e.target.value}))}>
                      {DURATIONS.map(d=><option key={d}>{d}</option>)}
                    </select>
                  </div>
                  <button type="button" className="btn btn-secondary" onClick={addMed}>
                    <span className="material-symbols-rounded">add</span>
                  </button>
                </div>

                {meds.length > 0 && (
                  <div style={{ border:'1px solid var(--border)', borderRadius:'var(--radius-md)', overflow:'hidden', marginBottom:16 }}>
                    {meds.map((m,i) => (
                      <div key={i} style={{ display:'flex', alignItems:'center', gap:12, padding:'10px 14px', borderBottom: i<meds.length-1?'1px solid var(--border)':'none' }}>
                        <div style={{ minWidth:20, fontWeight:700, color:'var(--accent-teal)' }}>{i+1}.</div>
                        <div style={{ flex:1 }}>
                          <div style={{ fontWeight:600, fontSize:13 }}>{m.name} {m.dose && `— ${m.dose}`}</div>
                          <div style={{ fontSize:11, color:'var(--text-muted)' }}>{m.frequency} × {m.duration}</div>
                        </div>
                        <button type="button" className="btn-icon" onClick={()=>setMeds(ms=>ms.filter((_,j)=>j!==i))} style={{color:'var(--accent-rose)'}}>
                          <span className="material-symbols-rounded">delete</span>
                        </button>
                      </div>
                    ))}
                  </div>
                )}
                <div className="form-group">
                  <label className="form-label">Advice</label>
                  <textarea className="form-control" rows={2} value={form.advice||''} onChange={e=>setForm(f=>({...f,advice:e.target.value}))} placeholder="Diet, lifestyle advice…" />
                </div>
              </form>
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={closeForm}>Cancel</button>
              <button className="btn btn-primary" form="rx-form" type="submit" disabled={createMut.isPending}>
                <span className="material-symbols-rounded">save</span> Save Prescription
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
