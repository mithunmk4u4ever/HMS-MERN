import { useQuery } from '@tanstack/react-query';
import { dashboardApi } from '../api/services';
import { formatCurrency } from '../utils/helpers';
import { StatCard, LoadingSpinner } from '../components/UI';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';

export default function Dashboard() {
  const { data, isLoading } = useQuery({
    queryKey: ['dashboard-stats'],
    queryFn: () => dashboardApi.stats().then(r => r.data.data),
    refetchInterval: 60000,
  });

  if (isLoading) return <LoadingSpinner text="Loading dashboard…" />;
  const s = data || {};

  const stats = [
    { label: 'Total Patients', value: s.totalPatients ?? 0,               icon: 'people',            color: 'hsl(182,90%,50%)' },
    { label: "Today's Appointments", value: s.todayAppts ?? 0,            icon: 'calendar_month',    color: 'hsl(265,80%,65%)' },
    { label: 'OPD Visits Today', value: s.opdToday ?? 0,                  icon: 'medical_services',  color: 'hsl(210,90%,60%)' },
    { label: 'Current Admissions', value: s.currentAdmissions ?? 0,       icon: 'bed',               color: 'hsl(350,85%,62%)' },
    { label: "Today's Revenue", value: formatCurrency(s.todayRevenue ?? 0),icon: 'trending_up',       color: 'hsl(142,70%,50%)' },
    { label: 'Available Beds', value: s.availableBeds ?? 0,               icon: 'hotel',             color: 'hsl(38,95%,58%)' },
    { label: 'Pending Lab Orders', value: s.pendingLabs ?? 0,             icon: 'biotech',           color: 'hsl(182,90%,50%)' },
    { label: 'Low Stock Drugs', value: s.lowStockDrugs ?? 0,              icon: 'warning',           color: 'hsl(350,85%,62%)' },
  ];

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload?.length) return (
      <div className="card" style={{ padding: '10px 14px', fontSize: 13 }}>
        <div style={{ fontWeight: 700 }}>{label}</div>
        <div style={{ color: 'var(--accent-teal)' }}>{payload[0].value} appointments</div>
      </div>
    );
    return null;
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">Dashboard</div>
          <div className="page-subtitle">Real-time overview of hospital operations</div>
        </div>
      </div>

      <div className="grid grid-4" style={{ marginBottom: 24 }}>
        {stats.map((s, i) => <StatCard key={s.label} {...s} delay={i * 0.06} />)}
      </div>

      <div className="grid grid-2" style={{ marginBottom: 24 }}>
        {/* Weekly Chart */}
        <div className="card">
          <div className="card-header">
            <div className="card-title"><span className="material-symbols-rounded">bar_chart</span> Weekly Appointments</div>
          </div>
          <div style={{ height: 200 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={s.weekly || []} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="day" tick={{ fontSize: 12, fill: 'var(--text-muted)' }} />
                <YAxis tick={{ fontSize: 12, fill: 'var(--text-muted)' }} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="count" fill="hsl(182,90%,50%)" radius={[6,6,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Bed Occupancy */}
        <div className="card">
          <div className="card-header">
            <div className="card-title"><span className="material-symbols-rounded">bed</span> Bed Occupancy by Ward</div>
            <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>{data?.occupiedBeds}/{data?.totalBeds} occupied</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {(s.bedOccupancy || []).map(ward => (
              <div key={ward.ward}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 4 }}>
                  <span>{ward.ward}</span>
                  <span style={{ color: 'var(--text-muted)' }}>{ward.occupied}/{ward.total} ({ward.pct}%)</span>
                </div>
                <div className="progress">
                  <div className="progress-bar" style={{ width: `${ward.pct}%`, background: ward.pct > 80 ? 'var(--accent-rose)' : ward.pct > 50 ? 'var(--accent-amber)' : '' }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
