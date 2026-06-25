import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { pharmacyApi, patientsApi } from '../api/services';
import { formatCurrency, formatDate } from '../utils/helpers';
import { PageHeader, Badge, EmptyState, LoadingSpinner, StatCard } from '../components/UI';
import toast from 'react-hot-toast';

const CATEGORIES = ['Analgesic/Antipyretic','Antibiotic','Antihypertensive','Antidiabetic','Antacid/PPI','Antihistamine','Statin','IV Fluid','Cardiac','Neurological','Vitamin/Supplement','Topical','Other'];

export default function Pharmacy() {
  const qc = useQueryClient();
  const [activeTab, setActiveTab]   = useState('inventory');
  const [showDrugForm, setShowDrugForm] = useState(false);
  const [editDrug, setEditDrug]     = useState(null);
  const [drugForm, setDrugForm]     = useState({});
  const [search, setSearch]         = useState('');

  const { data: drugData, isLoading } = useQuery({ queryKey: ['drugs', search], queryFn: () => pharmacyApi.getAllDrugs({ search }).then(r => r.data) });
  const { data: dispData }            = useQuery({ queryKey: ['dispensing'], queryFn: () => pharmacyApi.getAllDispensing().then(r => r.data) });
  const drugs      = drugData?.data || [];
  const dispensing = dispData?.data || [];

  const createMut = useMutation({ mutationFn: pharmacyApi.createDrug, onSuccess: () => { toast.success('Drug added'); qc.invalidateQueries(['drugs']); closeDrugForm(); } });
  const updateMut = useMutation({ mutationFn: ({ id, data }) => pharmacyApi.updateDrug(id, data), onSuccess: () => { toast.success('Drug updated'); qc.invalidateQueries(['drugs']); closeDrugForm(); } });
  const deleteMut = useMutation({ mutationFn: pharmacyApi.deleteDrug, onSuccess: () => { toast.success('Deleted'); qc.invalidateQueries(['drugs']); } });
  const stockMut  = useMutation({ mutationFn: ({ id, data }) => pharmacyApi.adjustStock(id, data), onSuccess: () => { toast.success('Stock updated'); qc.invalidateQueries(['drugs']); } });

  const openNew  = () => { setDrugForm({ category: CATEGORIES[0], unit: 'Tablets', stock: 0, purchasePrice: 0, sellingPrice: 0, reorderLevel: 50 }); setEditDrug(null); setShowDrugForm(true); };
  const openEdit = (d) => { setDrugForm({ ...d }); setEditDrug(d._id); setShowDrugForm(true); };
  const closeDrugForm = () => { setShowDrugForm(false); setEditDrug(null); setDrugForm({}); };

  const handleDrugSubmit = (e) => {
    e.preventDefault();
    editDrug ? updateMut.mutate({ id: editDrug, data: drugForm }) : createMut.mutate(drugForm);
  };

  const totalValue = drugs.reduce((s, d) => s + d.stock * d.purchasePrice, 0);
  const lowStock   = drugs.filter(d => d.stock <= d.reorderLevel).length;
  const stats = [
    { label:'Total Drugs',   value: drugs.length,           icon:'medication',      color:'hsl(182,90%,50%)' },
    { label:'Stock Value',   value: formatCurrency(totalValue), icon:'account_balance', color:'hsl(142,70%,50%)' },
    { label:'Low Stock',     value: lowStock,               icon:'warning',         color:'hsl(38,95%,58%)' },
    { label:'Dispensed',     value: dispensing.length,      icon:'medication_liquid',color:'hsl(210,90%,60%)' },
  ];

  return (
    <div>
      <PageHeader title="Pharmacy" subtitle="Drug inventory, dispensing & stock management">
        <button className="btn btn-primary" onClick={openNew}>
          <span className="material-symbols-rounded">add</span> Add Drug
        </button>
      </PageHeader>

      <div className="grid grid-4" style={{ marginBottom: 20 }}>
        {stats.map((s, i) => <StatCard key={s.label} {...s} delay={i * 0.07} />)}
      </div>

      <div className="tabs">
        {[['inventory','Inventory','inventory_2'],['dispensing','Dispensing Log','medication_liquid'],['lowstock','Low Stock','warning']].map(([val,label,icon])=>(
          <button key={val} className={`tab-btn ${activeTab===val?'active':''}`} onClick={()=>setActiveTab(val)}>
            <span className="material-symbols-rounded">{icon}</span> {label}
          </button>
        ))}
      </div>

      {activeTab === 'inventory' && (
        <>
          <div style={{ marginBottom:16 }}>
            <div className="search-box">
              <span className="material-symbols-rounded">search</span>
              <input className="form-control" placeholder="Search drug name, batch…" value={search} onChange={e=>setSearch(e.target.value)} />
            </div>
          </div>
          <div className="card p-0">
            <div className="table-wrapper">
              {isLoading ? <LoadingSpinner /> : drugs.length === 0 ? <EmptyState icon="medication" title="No drugs found" /> : (
                <table>
                  <thead><tr><th>Drug ID</th><th>Name</th><th>Category</th><th>Batch/Expiry</th><th>Stock</th><th>Buy Price</th><th>Sell Price</th><th>Status</th><th>Actions</th></tr></thead>
                  <tbody>
                    {drugs.map(d => {
                      const isLow = d.stock <= d.reorderLevel;
                      const isOut = d.stock === 0;
                      const stockStatus = isOut ? 'out-of-stock' : isLow ? 'low-stock' : 'in-stock';
                      return (
                        <tr key={d._id}>
                          <td className="td-muted">{d.drugId}</td>
                          <td><div style={{fontWeight:600,fontSize:13}}>{d.name}</div><div style={{fontSize:11,color:'var(--text-muted)'}}>{d.manufacturer}</div></td>
                          <td><span className="badge badge-info">{d.category}</span></td>
                          <td><div style={{fontSize:12}}>{d.batchNo||'—'}</div><div style={{fontSize:11,color:isLow&&d.expiry?'var(--accent-rose)':'var(--text-muted)'}}>{d.expiry||'—'}</div></td>
                          <td><div style={{fontWeight:600,color:isOut?'var(--accent-rose)':isLow?'var(--accent-amber)':'inherit'}}>{d.stock} <span style={{fontSize:11,color:'var(--text-muted)'}}>{d.unit}</span></div></td>
                          <td>{formatCurrency(d.purchasePrice)}</td>
                          <td>{formatCurrency(d.sellingPrice)}</td>
                          <td><Badge status={stockStatus} /></td>
                          <td>
                            <div className="td-actions">
                              <button className="btn-icon" onClick={()=>openEdit(d)}><span className="material-symbols-rounded">edit</span></button>
                              <button className="btn-icon" onClick={()=>{ const qty=parseInt(prompt('Add quantity:','100'));if(qty>0)stockMut.mutate({id:d._id,data:{type:'add',qty}}); }} style={{color:'var(--accent-teal)'}} title="Add Stock">
                                <span className="material-symbols-rounded">add_circle</span>
                              </button>
                              <button className="btn-icon" onClick={()=>{if(window.confirm('Delete?'))deleteMut.mutate(d._id)}} style={{color:'var(--accent-rose)'}}>
                                <span className="material-symbols-rounded">delete</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </>
      )}

      {activeTab === 'dispensing' && (
        <div className="card p-0">
          <div className="table-wrapper">
            {dispensing.length === 0 ? <EmptyState icon="medication_liquid" title="No dispensing records" /> : (
              <table>
                <thead><tr><th>Disp. ID</th><th>Patient</th><th>Prescription</th><th>Items</th><th>Total</th><th>Date</th></tr></thead>
                <tbody>
                  {dispensing.map(r => (
                    <tr key={r._id}>
                      <td className="td-muted">{r.dispensingId}</td>
                      <td>{r.patient?.name || '—'}</td>
                      <td className="td-muted">{r.prescription?.rxId || '—'}</td>
                      <td><span className="badge badge-info">{r.items?.length} drug(s)</span></td>
                      <td style={{fontWeight:600,color:'var(--accent-teal)'}}>{formatCurrency(r.totalAmount)}</td>
                      <td className="td-muted">{formatDate(r.dispensedAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {activeTab === 'lowstock' && (
        <div className="card">
          {drugs.filter(d=>d.stock<=d.reorderLevel).length === 0 ? <EmptyState icon="check_circle" title="All stock healthy!" /> : (
            <div className="table-wrapper">
              <table>
                <thead><tr><th>Drug</th><th>Current Stock</th><th>Reorder Level</th><th>Deficit</th><th>Actions</th></tr></thead>
                <tbody>
                  {drugs.filter(d=>d.stock<=d.reorderLevel).map(d=>(
                    <tr key={d._id}>
                      <td><div style={{fontWeight:600}}>{d.name}</div></td>
                      <td style={{color:d.stock===0?'var(--accent-rose)':'var(--accent-amber)'}}><strong>{d.stock}</strong> {d.unit}</td>
                      <td className="td-muted">{d.reorderLevel} {d.unit}</td>
                      <td style={{color:'var(--accent-rose)'}}>{Math.max(0,d.reorderLevel-d.stock)} short</td>
                      <td><button className="btn btn-sm btn-warning" onClick={()=>{ const qty=parseInt(prompt('Restock quantity:','100'));if(qty>0)stockMut.mutate({id:d._id,data:{type:'add',qty}}); }}>Restock</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {showDrugForm && (
        <div className="modal-overlay" onClick={closeDrugForm}>
          <div className="modal-box modal-lg" onClick={e=>e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">{editDrug ? 'Edit Drug' : 'Add Drug'}</div>
              <button className="btn-icon" onClick={closeDrugForm}><span className="material-symbols-rounded">close</span></button>
            </div>
            <div className="modal-body">
              <form id="drug-form" onSubmit={handleDrugSubmit}>
                <div className="form-row-2">
                  <div className="form-group"><label className="form-label">Drug Name *</label><input className="form-control" required value={drugForm.name||''} onChange={e=>setDrugForm(f=>({...f,name:e.target.value}))} /></div>
                  <div className="form-group"><label className="form-label">Category</label><select className="form-select" value={drugForm.category||''} onChange={e=>setDrugForm(f=>({...f,category:e.target.value}))}>{CATEGORIES.map(c=><option key={c}>{c}</option>)}</select></div>
                </div>
                <div className="form-row-3">
                  <div className="form-group"><label className="form-label">Manufacturer</label><input className="form-control" value={drugForm.manufacturer||''} onChange={e=>setDrugForm(f=>({...f,manufacturer:e.target.value}))} /></div>
                  <div className="form-group"><label className="form-label">Batch No.</label><input className="form-control" value={drugForm.batchNo||''} onChange={e=>setDrugForm(f=>({...f,batchNo:e.target.value}))} /></div>
                  <div className="form-group"><label className="form-label">Expiry (YYYY-MM)</label><input type="month" className="form-control" value={drugForm.expiry||''} onChange={e=>setDrugForm(f=>({...f,expiry:e.target.value}))} /></div>
                </div>
                <div style={{display:'grid',gridTemplateColumns:'repeat(5,1fr)',gap:12}}>
                  <div className="form-group"><label className="form-label">Stock</label><input type="number" className="form-control" value={drugForm.stock??0} onChange={e=>setDrugForm(f=>({...f,stock:parseInt(e.target.value)}))} /></div>
                  <div className="form-group"><label className="form-label">Unit</label><select className="form-select" value={drugForm.unit||'Tablets'} onChange={e=>setDrugForm(f=>({...f,unit:e.target.value}))}>{['Tablets','Capsules','Vials','Bottles','Syrup (ml)'].map(u=><option key={u}>{u}</option>)}</select></div>
                  <div className="form-group"><label className="form-label">Buy Price</label><input type="number" className="form-control" value={drugForm.purchasePrice??0} onChange={e=>setDrugForm(f=>({...f,purchasePrice:parseFloat(e.target.value)}))} /></div>
                  <div className="form-group"><label className="form-label">Sell Price</label><input type="number" className="form-control" value={drugForm.sellingPrice??0} onChange={e=>setDrugForm(f=>({...f,sellingPrice:parseFloat(e.target.value)}))} /></div>
                  <div className="form-group"><label className="form-label">Reorder At</label><input type="number" className="form-control" value={drugForm.reorderLevel??50} onChange={e=>setDrugForm(f=>({...f,reorderLevel:parseInt(e.target.value)}))} /></div>
                </div>
              </form>
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={closeDrugForm}>Cancel</button>
              <button className="btn btn-primary" form="drug-form" type="submit">
                <span className="material-symbols-rounded">save</span> {editDrug ? 'Update' : 'Add'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
