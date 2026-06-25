import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { billingApi, patientsApi } from '../api/services';
import { formatCurrency, formatDate } from '../utils/helpers';
import { PageHeader, PatientCell, Badge, EmptyState, LoadingSpinner, StatCard } from '../components/UI';
import toast from 'react-hot-toast';

const SERVICE_CATALOG = [
  { name:'OPD Consultation', rate:500, cat:'Consultation' },
  { name:'IPD Consultation', rate:800, cat:'Consultation' },
  { name:'General Ward (per day)', rate:800, cat:'Room' },
  { name:'Private Room (per day)', rate:2500, cat:'Room' },
  { name:'ICU (per day)', rate:5000, cat:'Room' },
  { name:'Nursing (per day)', rate:300, cat:'Nursing' },
  { name:'CBC Test', rate:300, cat:'Lab' },
  { name:'Lipid Profile', rate:450, cat:'Lab' },
  { name:'LFT', rate:600, cat:'Lab' },
  { name:'X-Ray', rate:400, cat:'Radiology' },
  { name:'ECG', rate:250, cat:'Cardiology' },
  { name:'Dressing / Minor Procedure', rate:500, cat:'Procedures' },
  { name:'IV Cannulation', rate:150, cat:'Procedures' },
  { name:'Ambulance', rate:1500, cat:'Transport' },
];

export default function Billing() {
  const qc = useQueryClient();
  const [filterStatus, setFilterStatus] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [showPayForm, setShowPayForm] = useState(null);
  const [items, setItems]       = useState([]);
  const [form, setForm]         = useState({ discount: 0, paid: 0, paymentMode: 'Cash', visitType: 'OPD' });

  const { data: billData, isLoading } = useQuery({ queryKey:['invoices', filterStatus], queryFn:()=>billingApi.getAll(filterStatus?{status:filterStatus}:{}).then(r=>r.data) });
  const { data: statsData } = useQuery({ queryKey:['billing-stats'], queryFn:()=>billingApi.stats().then(r=>r.data.data) });
  const { data: pData }     = useQuery({ queryKey:['patients'], queryFn:()=>patientsApi.getAll({}).then(r=>r.data) });

  const invoices = billData?.data || [];
  const patients = pData?.data || [];
  const s = statsData || {};

  const createMut  = useMutation({ mutationFn: billingApi.create, onSuccess: () => { toast.success('Invoice created'); qc.invalidateQueries(['invoices']); qc.invalidateQueries(['billing-stats']); setShowForm(false); } });
  const payMut     = useMutation({ mutationFn: ({ id, data }) => billingApi.recordPayment(id, data), onSuccess: () => { toast.success('Payment recorded'); qc.invalidateQueries(['invoices']); qc.invalidateQueries(['billing-stats']); setShowPayForm(null); } });
  const deleteMut  = useMutation({ mutationFn: billingApi.remove, onSuccess: () => { toast.success('Deleted'); qc.invalidateQueries(['invoices']); } });

  const addItem = (name, rate) => setItems(it => [...it, { description: name, quantity: 1, rate, amount: rate }]);
  const removeItem = (i) => setItems(it => it.filter((_, j) => j !== i));
  const updateItem = (i, field, val) => setItems(it => it.map((item, j) => j !== i ? item : { ...item, [field]: val, amount: field === 'quantity' ? val * item.rate : field === 'rate' ? item.quantity * val : item.amount }));

  const subtotal = items.reduce((s, i) => s + i.amount, 0);
  const total    = Math.max(0, subtotal - (parseFloat(form.discount) || 0));
  const balance  = Math.max(0, total - (parseFloat(form.paid) || 0));

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!items.length) { toast.error('Add at least one item'); return; }
    createMut.mutate({ ...form, items, subtotal, total, balance, status: balance === 0 ? 'paid' : parseFloat(form.paid) > 0 ? 'partial' : 'unpaid' });
  };

  const statCards = [
    { label:'Total Revenue',   value: formatCurrency(s.totalRevenue||0), icon:'trending_up',     color:'hsl(142,70%,50%)' },
    { label:"Today's Revenue", value: formatCurrency(s.todayRevenue||0), icon:'today',           color:'hsl(182,90%,50%)' },
    { label:'Outstanding',     value: formatCurrency(s.outstanding||0),  icon:'account_balance', color:'hsl(350,85%,62%)' },
    { label:'Collection Rate', value: `${s.collectionRate||0}%`,         icon:'percent',         color:'hsl(38,95%,58%)' },
  ];

  return (
    <div>
      <PageHeader title="Billing" subtitle="Invoices, payments & revenue">
        <button className="btn btn-primary" onClick={()=>{ setItems([]); setForm({ discount:0, paid:0, paymentMode:'Cash', visitType:'OPD' }); setShowForm(true); }}>
          <span className="material-symbols-rounded">add</span> New Invoice
        </button>
      </PageHeader>

      <div className="grid grid-4" style={{ marginBottom:20 }}>
        {statCards.map((s,i)=><StatCard key={s.label} {...s} delay={i*0.07} />)}
      </div>

      <div style={{ display:'flex', gap:8, marginBottom:16, flexWrap:'wrap' }}>
        {[['All',''],['Paid','paid'],['Partial','partial'],['Unpaid','unpaid']].map(([l,v])=>(
          <button key={v} className={`chip ${filterStatus===v?'active':''}`} onClick={()=>setFilterStatus(v)}>{l}</button>
        ))}
      </div>

      <div className="card p-0">
        <div className="table-wrapper">
          {isLoading ? <LoadingSpinner /> : invoices.length===0 ? <EmptyState icon="receipt_long" title="No invoices" /> : (
            <table>
              <thead><tr><th>Invoice ID</th><th>Patient</th><th>Visit</th><th>Date</th><th>Total</th><th>Paid</th><th>Balance</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>
                {invoices.map(inv=>(
                  <tr key={inv._id}>
                    <td className="td-muted">{inv.invoiceId}</td>
                    <PatientCell patient={inv.patient} />
                    <td><span className="badge badge-info">{inv.visitType}</span></td>
                    <td className="td-muted">{formatDate(inv.date)}</td>
                    <td style={{fontWeight:600}}>{formatCurrency(inv.total)}</td>
                    <td style={{color:'var(--accent-green)'}}>{formatCurrency(inv.paid)}</td>
                    <td style={{color:inv.balance>0?'var(--accent-rose)':'var(--text-muted)',fontWeight:inv.balance>0?600:400}}>{formatCurrency(inv.balance)}</td>
                    <td><Badge status={inv.status} /></td>
                    <td>
                      <div className="td-actions">
                        {inv.status!=='paid'&&<button className="btn btn-sm btn-success" onClick={()=>setShowPayForm(inv)}>Pay</button>}
                        <button className="btn-icon" onClick={()=>{if(window.confirm('Delete?'))deleteMut.mutate(inv._id)}} style={{color:'var(--accent-rose)'}}>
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

      {/* Invoice Form */}
      {showForm && (
        <div className="modal-overlay" onClick={()=>setShowForm(false)}>
          <div className="modal-box modal-xl" onClick={e=>e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">Generate Invoice</div>
              <button className="btn-icon" onClick={()=>setShowForm(false)}><span className="material-symbols-rounded">close</span></button>
            </div>
            <div className="modal-body">
              <form id="inv-form" onSubmit={handleSubmit}>
                <div className="form-row-3" style={{marginBottom:16}}>
                  <div className="form-group">
                    <label className="form-label">Patient *</label>
                    <select className="form-select" required value={form.patient||''} onChange={e=>setForm(f=>({...f,patient:e.target.value}))}>
                      <option value="">Select patient…</option>
                      {patients.map(p=><option key={p._id} value={p._id}>{p.name} ({p.patientId})</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Visit Type</label>
                    <select className="form-select" value={form.visitType} onChange={e=>setForm(f=>({...f,visitType:e.target.value}))}>
                      {['OPD','IPD','Emergency','Diagnostic'].map(v=><option key={v}>{v}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Payment Mode</label>
                    <select className="form-select" value={form.paymentMode} onChange={e=>setForm(f=>({...f,paymentMode:e.target.value}))}>
                      {['Cash','Card','UPI','Insurance','Cheque'].map(m=><option key={m}>{m}</option>)}
                    </select>
                  </div>
                </div>

                <div style={{background:'var(--bg-elevated)',borderRadius:'var(--radius-md)',padding:14,marginBottom:14}}>
                  <div style={{fontSize:12,fontWeight:700,textTransform:'uppercase',color:'var(--text-muted)',marginBottom:10}}>Quick Add Services</div>
                  {[...new Set(SERVICE_CATALOG.map(s=>s.cat))].map(cat=>(
                    <div key={cat} style={{marginBottom:8}}>
                      <div style={{fontSize:10,color:'var(--text-muted)',marginBottom:5,textTransform:'uppercase'}}>{cat}</div>
                      <div style={{display:'flex',flexWrap:'wrap',gap:4}}>
                        {SERVICE_CATALOG.filter(s=>s.cat===cat).map(s=>(
                          <button key={s.name} type="button" className="chip" onClick={()=>addItem(s.name,s.rate)}>
                            {s.name} <span style={{color:'var(--accent-teal)'}}>₹{s.rate}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>

                {items.length > 0 && (
                  <div className="table-wrapper" style={{marginBottom:14}}>
                    <table>
                      <thead><tr><th>Description</th><th style={{width:70}}>Qty</th><th style={{width:100}}>Rate</th><th style={{width:110}}>Amount</th><th></th></tr></thead>
                      <tbody>
                        {items.map((item,i)=>(
                          <tr key={i}>
                            <td><input className="form-control" style={{fontSize:13}} value={item.description} onChange={e=>updateItem(i,'description',e.target.value)} /></td>
                            <td><input type="number" className="form-control" style={{fontSize:13}} value={item.quantity} min={1} onChange={e=>updateItem(i,'quantity',parseInt(e.target.value)||1)} /></td>
                            <td><input type="number" className="form-control" style={{fontSize:13}} value={item.rate} onChange={e=>updateItem(i,'rate',parseFloat(e.target.value)||0)} /></td>
                            <td><input type="number" className="form-control" style={{fontSize:13,color:'var(--text-muted)'}} value={item.amount} readOnly /></td>
                            <td><button type="button" className="btn-icon" onClick={()=>removeItem(i)} style={{color:'var(--accent-rose)'}}><span className="material-symbols-rounded">delete</span></button></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
                <button type="button" className="btn btn-sm btn-secondary" onClick={()=>addItem('',0)}>
                  <span className="material-symbols-rounded">add</span> Custom Item
                </button>

                <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:12,marginTop:14,padding:14,background:'var(--bg-elevated)',borderRadius:'var(--radius-md)'}}>
                  <div className="form-group" style={{marginBottom:0}}>
                    <label className="form-label">Discount (₹)</label>
                    <input type="number" className="form-control" value={form.discount} onChange={e=>setForm(f=>({...f,discount:parseFloat(e.target.value)||0}))} />
                  </div>
                  <div className="form-group" style={{marginBottom:0}}>
                    <label className="form-label">Amount Paid (₹)</label>
                    <input type="number" className="form-control" value={form.paid} onChange={e=>setForm(f=>({...f,paid:parseFloat(e.target.value)||0}))} />
                  </div>
                  <div style={{textAlign:'right'}}>
                    <div style={{fontSize:12,color:'var(--text-muted)'}}>Total</div>
                    <div style={{fontSize:26,fontWeight:800,color:'var(--accent-teal)'}}>{formatCurrency(total)}</div>
                    <div style={{fontSize:12,color:'var(--accent-rose)'}}>Balance: {formatCurrency(balance)}</div>
                  </div>
                </div>
              </form>
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={()=>setShowForm(false)}>Cancel</button>
              <button className="btn btn-primary" form="inv-form" type="submit" disabled={createMut.isPending}>
                <span className="material-symbols-rounded">receipt_long</span> Generate
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Payment Modal */}
      {showPayForm && (
        <div className="modal-overlay" onClick={()=>setShowPayForm(null)}>
          <div className="modal-box" style={{maxWidth:400}} onClick={e=>e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">Record Payment</div>
              <button className="btn-icon" onClick={()=>setShowPayForm(null)}><span className="material-symbols-rounded">close</span></button>
            </div>
            <div className="modal-body">
              <div style={{textAlign:'center',background:'var(--bg-elevated)',borderRadius:'var(--radius-md)',padding:14,marginBottom:16}}>
                <div style={{fontSize:12,color:'var(--text-muted)'}}>Outstanding Balance</div>
                <div style={{fontSize:36,fontWeight:800,color:'var(--accent-rose)'}}>{formatCurrency(showPayForm.balance)}</div>
              </div>
              <form id="pay-form" onSubmit={e=>{ e.preventDefault(); const fd=new FormData(e.target); payMut.mutate({id:showPayForm._id,data:{amount:parseFloat(fd.get('amount')),paymentMode:fd.get('paymentMode')}}); }}>
                <div className="form-group"><label className="form-label">Amount *</label><input type="number" className="form-control" name="amount" defaultValue={showPayForm.balance} max={showPayForm.balance} required /></div>
                <div className="form-group"><label className="form-label">Payment Mode</label><select className="form-select" name="paymentMode">{['Cash','Card','UPI','Insurance','Cheque'].map(m=><option key={m}>{m}</option>)}</select></div>
              </form>
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={()=>setShowPayForm(null)}>Cancel</button>
              <button className="btn btn-success" form="pay-form" type="submit" disabled={payMut.isPending}>
                <span className="material-symbols-rounded">payments</span> Record
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
