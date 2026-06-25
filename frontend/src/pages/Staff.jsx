import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { staffApi, opdApi, rxApi, labApi, ipdApi } from '../api/services';
import { formatDate } from '../utils/helpers';
import { PageHeader, Badge, EmptyState, LoadingSpinner, StatCard } from '../components/UI';
import toast from 'react-hot-toast';

const ROLES  = ['Doctor','Nurse','Lab Technician','Pharmacist','Receptionist','Admin','Support Staff'];
const DEPTS  = ['General Medicine','Cardiology','Orthopedics','Pediatrics','Gynecology','Neurology','Pathology','Pharmacy','Radiology','Front Desk','ICU','Emergency','Administration'];

const ROLE_COLORS = { Doctor:'hsl(265,80%,65%)', Nurse:'hsl(210,90%,60%)', 'Lab Technician':'hsl(38,95%,58%)', Pharmacist:'hsl(182,90%,50%)', Receptionist:'hsl(142,70%,50%)', Admin:'hsl(350,85%,62%)' };

function avatar(name) { return name?.charAt(0)?.toUpperCase() || '?'; }
function roleColor(role) { return ROLE_COLORS[role] || 'hsl(220,20%,50%)'; }

export default function Staff() {
  const qc = useQueryClient();
  const [showForm, setShowForm]   = useState(false);
  const [editId, setEditId]       = useState(null);
  const [form, setForm]           = useState({});
  const [viewMode, setViewMode]   = useState('table');
  const [filterRole, setFRole]    = useState('');
  const [filterDept, setFDept]    = useState('');
  const [search, setSearch]       = useState('');
  const [viewProfile, setViewProfile] = useState(null);

  const { data: staffData, isLoading } = useQuery({ queryKey:['staff-all',search,filterRole,filterDept], queryFn:()=>staffApi.getAll({ search, role:filterRole, department:filterDept }).then(r=>r.data) });
  const staff = staffData?.data || [];

  const { data: profileStats } = useQuery({
    queryKey: ['staff-profile', viewProfile?._id],
    queryFn: async () => {
      if (!viewProfile || viewProfile.role !== 'Doctor') return null;
      const [opd, rx, lab, adm] = await Promise.all([
        opdApi.getAll({}).then(r=>r.data.data.filter(v=>v.doctor?._id===viewProfile._id).length),
        rxApi.getAll({}).then(r=>r.data.data.filter(v=>v.doctor?._id===viewProfile._id).length),
        labApi.getAll({}).then(r=>r.data.data.filter(v=>v.doctor?._id===viewProfile._id).length),
        ipdApi.getAll({}).then(r=>r.data.data.filter(v=>v.doctor?._id===viewProfile._id).length),
      ]);
      return { opd, rx, lab, adm };
    },
    enabled: !!viewProfile,
  });

  const createMut = useMutation({ mutationFn: staffApi.create, onSuccess:()=>{ toast.success('Staff added'); qc.invalidateQueries(['staff-all']); closeForm(); } });
  const updateMut = useMutation({ mutationFn:({id,data})=>staffApi.update(id,data), onSuccess:()=>{ toast.success('Staff updated'); qc.invalidateQueries(['staff-all']); closeForm(); } });
  const deleteMut = useMutation({ mutationFn: staffApi.remove, onSuccess:()=>{ toast.success('Removed'); qc.invalidateQueries(['staff-all']); } });
  const toggleMut = useMutation({ mutationFn:({id,status})=>staffApi.update(id,{status}), onSuccess:()=>{ toast.success('Status updated'); qc.invalidateQueries(['staff-all']); } });

  const openNew  = () => { setForm({ role:'Doctor', department:'General Medicine', status:'active' }); setEditId(null); setShowForm(true); };
  const openEdit = (s) => { setForm({...s}); setEditId(s._id); setShowForm(true); };
  const closeForm= () => { setShowForm(false); setEditId(null); setForm({}); };

  const handleSubmit = (e) => {
    e.preventDefault();
    editId ? updateMut.mutate({ id:editId, data:form }) : createMut.mutate(form);
  };

  const byRole = {};
  ROLES.forEach(r => byRole[r] = staff.filter(s=>s.role===r).length);

  const statCards = [
    { label:'Total Staff', value: staff.length, icon:'people',        color:'hsl(182,90%,50%)' },
    { label:'Doctors',     value: byRole['Doctor']||0, icon:'stethoscope', color:'hsl(265,80%,65%)' },
    { label:'Nurses',      value: byRole['Nurse']||0,  icon:'medical_services', color:'hsl(210,90%,60%)' },
    { label:'Support',     value: (byRole['Lab Technician']||0)+(byRole['Pharmacist']||0)+(byRole['Receptionist']||0), icon:'groups', color:'hsl(142,70%,50%)' },
  ];

  return (
    <div>
      <PageHeader title="Staff Management" subtitle="Doctors, nurses, technicians & all hospital staff">
        <button className="btn btn-primary" onClick={openNew}>
          <span className="material-symbols-rounded">person_add</span> Add Staff
        </button>
      </PageHeader>

      <div className="grid grid-4" style={{marginBottom:20}}>
        {statCards.map((s,i)=><StatCard key={s.label} {...s} delay={i*0.07} />)}
      </div>

      <div style={{display:'flex',gap:12,marginBottom:16,flexWrap:'wrap',alignItems:'center'}}>
        <div className="search-box">
          <span className="material-symbols-rounded">search</span>
          <input className="form-control" placeholder="Search name, ID…" value={search} onChange={e=>setSearch(e.target.value)} />
        </div>
        <select className="form-select" style={{maxWidth:160}} value={filterRole} onChange={e=>setFRole(e.target.value)}>
          <option value="">All Roles</option>
          {ROLES.map(r=><option key={r}>{r}</option>)}
        </select>
        <select className="form-select" style={{maxWidth:180}} value={filterDept} onChange={e=>setFDept(e.target.value)}>
          <option value="">All Departments</option>
          {DEPTS.map(d=><option key={d}>{d}</option>)}
        </select>
        <div style={{flex:1}} />
        <div style={{display:'flex',gap:4}}>
          <button className={`btn-icon ${viewMode==='table'?'active':''}`} onClick={()=>setViewMode('table')} title="Table"><span className="material-symbols-rounded">table_rows</span></button>
          <button className={`btn-icon ${viewMode==='cards'?'active':''}`} onClick={()=>setViewMode('cards')} title="Cards"><span className="material-symbols-rounded">grid_view</span></button>
        </div>
      </div>

      {/* Table View */}
      {viewMode === 'table' && (
        <div className="card p-0">
          <div className="table-wrapper">
            {isLoading ? <LoadingSpinner /> : staff.length===0 ? <EmptyState icon="people" title="No staff found" /> : (
              <table>
                <thead><tr><th>ID</th><th>Name</th><th>Role</th><th>Department</th><th>Phone</th><th>Status</th><th>Actions</th></tr></thead>
                <tbody>
                  {staff.map(s=>(
                    <tr key={s._id}>
                      <td className="td-muted">{s.staffId}</td>
                      <td>
                        <div style={{display:'flex',alignItems:'center',gap:10}}>
                          <div style={{width:36,height:36,borderRadius:'50%',background:`linear-gradient(135deg,${roleColor(s.role)},hsl(210,80%,50%))`,display:'flex',alignItems:'center',justifyContent:'center',fontWeight:700,fontSize:14,color:'#fff',flexShrink:0}}>{avatar(s.name)}</div>
                          <div><div style={{fontWeight:600,fontSize:13}}>{s.role==='Doctor'?'Dr. ':''}{s.name}</div><div style={{fontSize:11,color:'var(--text-muted)'}}>{s.qualification}</div></div>
                        </div>
                      </td>
                      <td><span className="badge badge-info">{s.role}</span></td>
                      <td>{s.department}</td>
                      <td>{s.phone}</td>
                      <td><Badge status={s.status||'active'} /></td>
                      <td>
                        <div className="td-actions">
                          <button className="btn-icon" onClick={()=>setViewProfile(s)} title="View"><span className="material-symbols-rounded">visibility</span></button>
                          <button className="btn-icon" onClick={()=>openEdit(s)} title="Edit"><span className="material-symbols-rounded">edit</span></button>
                          <button className="btn-icon" onClick={()=>toggleMut.mutate({id:s._id,status:s.status==='active'?'inactive':'active'})} title="Toggle" style={{color:s.status==='active'?'var(--accent-amber)':'var(--accent-green)'}}>
                            <span className="material-symbols-rounded">{s.status==='active'?'pause_circle':'play_circle'}</span>
                          </button>
                          <button className="btn-icon" onClick={()=>{if(window.confirm('Remove?'))deleteMut.mutate(s._id)}} style={{color:'var(--accent-rose)'}}>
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
      )}

      {/* Card View */}
      {viewMode === 'cards' && (
        <div className="grid grid-auto">
          {staff.map(s=>(
            <div key={s._id} className="card hover-lift" style={{padding:20,textAlign:'center',cursor:'pointer'}} onClick={()=>setViewProfile(s)}>
              <div style={{width:70,height:70,borderRadius:'50%',background:`linear-gradient(135deg,${roleColor(s.role)},hsl(210,80%,50%))`,display:'flex',alignItems:'center',justifyContent:'center',fontSize:26,fontWeight:800,color:'#fff',margin:'0 auto 14px',boxShadow:`0 4px 20px ${roleColor(s.role)}40`}}>{avatar(s.name)}</div>
              <div style={{fontWeight:700,fontSize:15,marginBottom:4}}>{s.role==='Doctor'?'Dr. ':''}{s.name}</div>
              <div style={{fontSize:12,color:'var(--text-muted)',marginBottom:8}}>{s.department}</div>
              <span className="badge badge-info" style={{marginBottom:8}}>{s.role}</span>
              <div style={{fontSize:11,color:'var(--text-muted)'}}>{s.qualification||''}</div>
              <div style={{display:'flex',justifyContent:'center',gap:6,marginTop:12,paddingTop:12,borderTop:'1px solid var(--border)'}} onClick={e=>e.stopPropagation()}>
                <button className="btn-icon" onClick={()=>openEdit(s)}><span className="material-symbols-rounded">edit</span></button>
                <button className="btn-icon" onClick={()=>{if(window.confirm('Remove?'))deleteMut.mutate(s._id)}} style={{color:'var(--accent-rose)'}}><span className="material-symbols-rounded">delete</span></button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Staff Form Modal */}
      {showForm && (
        <div className="modal-overlay" onClick={closeForm}>
          <div className="modal-box modal-lg" onClick={e=>e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">{editId?'Edit Staff':'Add Staff'}</div>
              <button className="btn-icon" onClick={closeForm}><span className="material-symbols-rounded">close</span></button>
            </div>
            <div className="modal-body">
              <form id="staff-form" onSubmit={handleSubmit}>
                <div className="form-row-2">
                  <div className="form-group"><label className="form-label">Full Name *</label><input className="form-control" required value={form.name||''} onChange={e=>setForm(f=>({...f,name:e.target.value}))} /></div>
                  <div className="form-group"><label className="form-label">Role *</label><select className="form-select" required value={form.role||'Doctor'} onChange={e=>setForm(f=>({...f,role:e.target.value}))}>{ROLES.map(r=><option key={r}>{r}</option>)}</select></div>
                </div>
                <div className="form-row-2">
                  <div className="form-group"><label className="form-label">Department *</label><select className="form-select" required value={form.department||''} onChange={e=>setForm(f=>({...f,department:e.target.value}))}>{DEPTS.map(d=><option key={d}>{d}</option>)}</select></div>
                  <div className="form-group"><label className="form-label">Specialization</label><input className="form-control" value={form.specialization||''} onChange={e=>setForm(f=>({...f,specialization:e.target.value}))} placeholder="e.g. Cardiologist" /></div>
                </div>
                <div className="form-row-2">
                  <div className="form-group"><label className="form-label">Qualification</label><input className="form-control" value={form.qualification||''} onChange={e=>setForm(f=>({...f,qualification:e.target.value}))} placeholder="MBBS, MD…" /></div>
                  <div className="form-group"><label className="form-label">Phone *</label><input className="form-control" required value={form.phone||''} onChange={e=>setForm(f=>({...f,phone:e.target.value}))} /></div>
                </div>
                <div className="form-row-2">
                  <div className="form-group"><label className="form-label">Email</label><input type="email" className="form-control" value={form.email||''} onChange={e=>setForm(f=>({...f,email:e.target.value}))} /></div>
                  <div className="form-group"><label className="form-label">Status</label><select className="form-select" value={form.status||'active'} onChange={e=>setForm(f=>({...f,status:e.target.value}))}><option value="active">Active</option><option value="inactive">Inactive</option></select></div>
                </div>
                {!editId && (
                  <div className="form-group">
                    <label className="form-label">Password (for login)</label>
                    <input type="password" className="form-control" value={form.password||''} onChange={e=>setForm(f=>({...f,password:e.target.value}))} placeholder="Leave blank to use phone number" />
                  </div>
                )}
              </form>
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={closeForm}>Cancel</button>
              <button className="btn btn-primary" form="staff-form" type="submit">
                <span className="material-symbols-rounded">save</span> {editId?'Update':'Add'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Profile Modal */}
      {viewProfile && (
        <div className="modal-overlay" onClick={()=>setViewProfile(null)}>
          <div className="modal-box" onClick={e=>e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">Staff Profile</div>
              <button className="btn-icon" onClick={()=>setViewProfile(null)}><span className="material-symbols-rounded">close</span></button>
            </div>
            <div className="modal-body">
              <div style={{textAlign:'center',marginBottom:20,paddingBottom:20,borderBottom:'1px solid var(--border)'}}>
                <div style={{width:80,height:80,borderRadius:'50%',background:`linear-gradient(135deg,${roleColor(viewProfile.role)},hsl(210,80%,50%))`,display:'flex',alignItems:'center',justifyContent:'center',fontSize:30,fontWeight:800,color:'#fff',margin:'0 auto 12px'}}>{avatar(viewProfile.name)}</div>
                <div style={{fontSize:20,fontWeight:700}}>{viewProfile.role==='Doctor'?'Dr. ':''}{viewProfile.name}</div>
                <div style={{color:'var(--text-muted)',fontSize:13,marginTop:4}}>{viewProfile.specialization||viewProfile.role} · {viewProfile.department}</div>
                <div style={{marginTop:8}}><Badge status={viewProfile.status||'active'} /></div>
              </div>
              <div className="info-grid" style={{marginBottom:16}}>
                {[['Staff ID',viewProfile.staffId],['Qualification',viewProfile.qualification||'—'],['Phone',viewProfile.phone],['Email',viewProfile.email||'—'],['Schedule',viewProfile.schedule||'—'],['Join Date',formatDate(viewProfile.joinDate)]].map(([l,v])=>(
                  <div key={l} className="info-item"><div className="info-label">{l}</div><div className="info-value">{v}</div></div>
                ))}
              </div>
              {viewProfile.role==='Doctor' && profileStats && (
                <div className="grid grid-4">
                  {[['OPD Visits',profileStats.opd,'medical_services','var(--accent-teal)'],['Prescriptions',profileStats.rx,'description','var(--accent-purple)'],['Lab Orders',profileStats.lab,'biotech','var(--accent-amber)'],['Admissions',profileStats.adm,'bed','var(--accent-rose)']].map(([l,v,icon,color])=>(
                    <div key={l} style={{background:'var(--bg-elevated)',borderRadius:'var(--radius-md)',padding:12,textAlign:'center'}}>
                      <span className="material-symbols-rounded" style={{color,fontSize:22}}>{icon}</span>
                      <div style={{fontSize:22,fontWeight:800,margin:'4px 0'}}>{v}</div>
                      <div style={{fontSize:11,color:'var(--text-muted)'}}>{l}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={()=>setViewProfile(null)}>Close</button>
              <button className="btn btn-primary" onClick={()=>{ setViewProfile(null); openEdit(viewProfile); }}>
                <span className="material-symbols-rounded">edit</span> Edit
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
