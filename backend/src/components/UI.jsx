import { statusBadgeClass } from '../utils/helpers';

export function Badge({ status, label }) {
  return <span className={`badge ${statusBadgeClass(status)}`}>{label || status}</span>;
}

export function PatientAvatar({ name, gender }) {
  return (
    <div className={`patient-avatar ${gender === 'Female' ? 'female' : 'male'}`}>
      {name?.charAt(0) || '?'}
    </div>
  );
}

export function PatientCell({ patient }) {
  if (!patient) return <td>—</td>;
  return (
    <td>
      <div className="patient-card">
        <PatientAvatar name={patient.name} gender={patient.gender} />
        <div>
          <div className="patient-name">{patient.name}</div>
          <div className="patient-id">{patient.patientId}</div>
        </div>
      </div>
    </td>
  );
}

export function EmptyState({ icon = 'inbox', title = 'No data found', subtitle = '' }) {
  return (
    <div className="empty-state">
      <span className="material-symbols-rounded">{icon}</span>
      <h3>{title}</h3>
      {subtitle && <p>{subtitle}</p>}
    </div>
  );
}

export function LoadingSpinner({ text = 'Loading…' }) {
  return (
    <div className="empty-state">
      <span className="material-symbols-rounded" style={{ animation: 'spin 1s linear infinite' }}>autorenew</span>
      <p>{text}</p>
    </div>
  );
}

export function StatCard({ label, value, icon, color, delay = 0 }) {
  return (
    <div className="stat-card" style={{ '--stat-color': color, animationDelay: `${delay}s` }}>
      <div className="stat-icon" style={{ background: `${color}1a` }}>
        <span className="material-symbols-rounded">{icon}</span>
      </div>
      <div>
        <div className="stat-value">{value}</div>
        <div className="stat-label">{label}</div>
      </div>
    </div>
  );
}

export function PageHeader({ title, subtitle, children }) {
  return (
    <div className="page-header">
      <div>
        <div className="page-title">{title}</div>
        {subtitle && <div className="page-subtitle">{subtitle}</div>}
      </div>
      {children && <div className="page-actions">{children}</div>}
    </div>
  );
}
