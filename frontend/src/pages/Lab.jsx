import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { labApi, patientsApi, staffApi } from '../api/services';
import { formatDate, formatDateTime } from '../utils/helpers';
import { PageHeader, PatientCell, Badge, EmptyState, LoadingSpinner, StatCard } from '../components/UI';
import toast from 'react-hot-toast';

const TEST_CATALOG = {
  Hematology:   ['Complete Blood Count (CBC)', 'ESR', 'Peripheral Smear'],
  Biochemistry: ['Blood Sugar - Fasting', 'Blood Sugar - Post Prandial', 'HbA1c', 'Lipid Profile', 'LFT', 'KFT', 'Thyroid Profile (TSH/T3/T4)', 'Serum Creatinine', 'Troponin I', 'CK-MB', 'Serum Electrolytes'],
  Serology:     ['Widal Test', 'Dengue NS1 Antigen', 'Malaria Antigen', 'HIV 1&2', 'HBsAg'],
  Microbiology: ['Urine Routine', 'Urine Culture', 'Blood Culture'],
  Coagulation:  ['PT/INR', 'D-Dimer'],
  Radiology:    ['X-Ray Chest', 'Ultrasound Abdomen', 'ECG'],
};

export default function Lab() {
  const qc = useQueryClient();
  const [showOrderForm, setShowOrderForm] = useState(false);
  const [showResults, setShowResults]     = useState(null);
  const [orderForm, setOrderForm]         = useState({});
  const [selectedTests, setSelectedTests] = useState([]);
  const [resultsData, setResultsData]     = useState({});
  const [filterStatus, setFilterStatus]   = useState('');

  const { data: labData, isLoading } = useQuery({ queryKey: ['lab-orders', filterStatus], queryFn: () => labApi.getAll(filterStatus ? { status: filterStatus } : {}).then(r => r.data) });
  const { data: pData } = useQuery({ queryKey: ['patients'], queryFn: () => patientsApi.getAll({}).then(r => r.data) });
  const { data: sData } = useQuery({ queryKey: ['staff-doctors'], queryFn: () => staffApi.getAll({ role: 'Doctor' }).then(r => r.data) });

  const orders   = labData?.data || [];
  const patients = pData?.data || [];
  const doctors  = sData?.data || [];

  const createMut  = useMutation({ mutationFn: labApi.create, onSuccess: () => { toast.success('Lab order placed'); qc.invalidateQueries(['lab-orders']); setShowOrderForm(false); } });
  const resultsMut = useMutation({ mutationFn: ({ id, data }) => labApi.updateResults(id, data), onSuccess: () => { toast.success('Results saved'); qc.invalidateQueries(['lab-orders']); setShowResults(null); } });
  const advanceMut = useMutation({ mutationFn: labApi.advance, onSuccess: () => { toast.success('Status advanced'); qc.invalidateQueries(['lab-orders']); } });
  const deleteMut  = useMutation({ mutationFn: labApi.remove, onSuccess: () => { toast.success('Deleted'); qc.invalidateQueries(['lab-orders']); } });

  const st    = { ordered: 0, 'sample-collected': 0, processing: 0, completed: 0 };
  orders.forEach(o => { if (st[o.status] !== undefined) st[o.status]++; });
  const stats = [
    { label:'Total Orders',  value: orders.length,         icon:'receipt',     color:'hsl(182,90%,50%)' },
    { label:'Ordered',       value: st.ordered,             icon:'pending',     color:'hsl(210,90%,60%)' },
    { label:'Processing',    value: st['sample-collected']+st.processing, icon:'autorenew', color:'hsl(38,95%,58%)' },
    { label:'Completed',     value: st.completed,           icon:'check_circle',color:'hsl(142,70%,50%)' },
  ];

  const toggleTest = (test) => setSelectedTests(ts => ts.includes(test) ? ts.filter(t=>t!==test) : [...ts, test]);

  const handleOrder = (e) => {
    e.preventDefault();
    if (!selectedTests.length) { toast.error('Select at least one test'); return; }
    createMut.mutate({ ...orderForm, tests: selectedTests });
  };

  const handleResults = (e) => {
    e.preventDefault();
    if (!showResults) return;
    const results = showResults.tests.map(test => ({ testName: test, ...resultsData[test] })).filter(r => r.value);
    resultsMut.mutate({ id: showResults._id, data: { results, status: 'completed' } });
  };

  return (
    <div>
      <PageHeader title="Laboratory" subtitle="Lab orders, results & reports">
        <button className="btn btn-primary" onClick={() => { setShowOrderForm(true); setSelectedTests([]); setOrderForm({}); }}>
          <span className="material-symbols-rounded">science</span> New Order
        </button>
      </PageHeader>

      <div className="grid grid-4" style={{ marginBottom: 20 }}>
        {stats.map((s, i) => <StatCard key={s.label} {...s} delay={i*0.07} />)}
      </div>

      <div style={{ display:'flex', gap:8, marginBottom:16, flexWrap:'wrap' }}>
        {[['All',''],['Ordered','ordered'],['Sample Collected','sample-collected'],['Processing','processing'],['Completed','completed']].map(([l,v])=>(
          <button key={v} className={`chip ${filterStatus===v?'active':''}`} onClick={()=>setFilterStatus(v)}>{l}</button>
        ))}
      </div>

      <div className="card p-0">
        <div className="table-wrapper">
          {isLoading ? <LoadingSpinner /> : orders.length === 0 ? <EmptyState icon="biotech" title="No lab orders" /> : (
            <table>
              <thead><tr><th>Order ID</th><th>Patient</th><th>Doctor</th><th>Tests</th><th>Ordered</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>
                {orders.map(o => (
                  <tr key={o._id}>
                    <td className="td-muted">{o.orderId}</td>
                    <PatientCell patient={o.patient} />
                    <td>{o.doctor?.name||'—'}</td>
                    <td><span className="badge badge-info">{o.tests?.length} test(s)</span></td>
                    <td className="td-muted">{formatDateTime(o.createdAt)}</td>
                    <td><Badge status={o.status} /></td>
                    <td>
                      <div className="td-actions">
                        {o.status !== 'completed' && <button className="btn btn-sm btn-primary" onClick={()=>{ setShowResults(o); setResultsData({}); }}>Enter Results</button>}
                        <button className="btn-icon" onClick={()=>advanceMut.mutate(o._id)} title="Advance Status" style={{color:'var(--accent-teal)'}}>
                          <span className="material-symbols-rounded">arrow_forward</span>
                        </button>
                        <button className="btn-icon" onClick={()=>{if(window.confirm('Delete?'))deleteMut.mutate(o._id)}} style={{color:'var(--accent-rose)'}}>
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

      {/* Order Modal */}
      {showOrderForm && (
        <div className="modal-overlay" onClick={()=>setShowOrderForm(false)}>
          <div className="modal-box modal-lg" onClick={e=>e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">New Lab Order</div>
              <button className="btn-icon" onClick={()=>setShowOrderForm(false)}><span className="material-symbols-rounded">close</span></button>
            </div>
            <div className="modal-body">
              <form id="lab-form" onSubmit={handleOrder}>
                <div className="form-row-2" style={{ marginBottom:16 }}>
                  <div className="form-group">
                    <label className="form-label">Patient *</label>
                    <select className="form-select" required value={orderForm.patient||''} onChange={e=>setOrderForm(f=>({...f,patient:e.target.value}))}>
                      <option value="">Select patient…</option>
                      {patients.map(p=><option key={p._id} value={p._id}>{p.name} ({p.patientId})</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Doctor *</label>
                    <select className="form-select" required value={orderForm.doctor||''} onChange={e=>setOrderForm(f=>({...f,doctor:e.target.value}))}>
                      <option value="">Select doctor…</option>
                      {doctors.map(d=><option key={d._id} value={d._id}>{d.name}</option>)}
                    </select>
                  </div>
                </div>
                <div className="section-title" style={{marginBottom:10}}>Select Tests</div>
                {selectedTests.length > 0 && <div style={{display:'flex',flexWrap:'wrap',gap:6,marginBottom:10}}>{selectedTests.map(t=><span key={t} className="badge badge-primary">{t}</span>)}</div>}
                {Object.entries(TEST_CATALOG).map(([dept, tests]) => (
                  <div key={dept} style={{ marginBottom:14 }}>
                    <div style={{ fontSize:11, fontWeight:700, textTransform:'uppercase', color:'var(--text-muted)', marginBottom:6 }}>{dept}</div>
                    <div style={{ display:'flex', flexWrap:'wrap', gap:6 }}>
                      {tests.map(t => (
                        <button key={t} type="button" className={`chip ${selectedTests.includes(t)?'active':''}`} onClick={()=>toggleTest(t)}>{t}</button>
                      ))}
                    </div>
                  </div>
                ))}
              </form>
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={()=>setShowOrderForm(false)}>Cancel</button>
              <button className="btn btn-primary" form="lab-form" type="submit" disabled={createMut.isPending}>
                <span className="material-symbols-rounded">science</span> Place Order
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Results Modal */}
      {showResults && (
        <div className="modal-overlay" onClick={()=>setShowResults(null)}>
          <div className="modal-box modal-lg" onClick={e=>e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">Enter Results — {showResults.orderId}</div>
              <button className="btn-icon" onClick={()=>setShowResults(null)}><span className="material-symbols-rounded">close</span></button>
            </div>
            <div className="modal-body">
              <form id="results-form" onSubmit={handleResults}>
                <div style={{display:'flex',flexDirection:'column',gap:12}}>
                  {showResults.tests.map(test => (
                    <div key={test} style={{border:'1px solid var(--border)',borderRadius:'var(--radius-md)',padding:14}}>
                      <div style={{fontWeight:600,marginBottom:10}}>{test}</div>
                      <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:10}}>
                        <div className="form-group" style={{marginBottom:0}}>
                          <label className="form-label">Result</label>
                          <input className="form-control" value={resultsData[test]?.value||''} onChange={e=>setResultsData(d=>({...d,[test]:{...d[test],value:e.target.value}}))} placeholder="Result value…" />
                        </div>
                        <div className="form-group" style={{marginBottom:0}}>
                          <label className="form-label">Reference Range</label>
                          <input className="form-control" value={resultsData[test]?.reference||''} onChange={e=>setResultsData(d=>({...d,[test]:{...d[test],reference:e.target.value}}))} placeholder="Normal range" />
                        </div>
                        <div className="form-group" style={{marginBottom:0}}>
                          <label className="form-label">Flag</label>
                          <select className="form-select" value={resultsData[test]?.flag||'normal'} onChange={e=>setResultsData(d=>({...d,[test]:{...d[test],flag:e.target.value}}))}>
                            {['normal','high','low','borderline','critical'].map(f=><option key={f}>{f}</option>)}
                          </select>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </form>
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={()=>setShowResults(null)}>Cancel</button>
              <button className="btn btn-success" form="results-form" type="submit" disabled={resultsMut.isPending}>
                <span className="material-symbols-rounded">done_all</span> Save & Complete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
