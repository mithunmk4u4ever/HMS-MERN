import { format, formatDistanceToNow, differenceInDays } from 'date-fns';

export const formatDate = (date) => {
  if (!date) return '—';
  try { return format(new Date(date), 'dd MMM yyyy'); } catch { return '—'; }
};

export const formatDateTime = (date) => {
  if (!date) return '—';
  try { return format(new Date(date), 'dd MMM yyyy, hh:mm a'); } catch { return '—'; }
};

export const formatTime = (date) => {
  if (!date) return '—';
  try { return format(new Date(date), 'hh:mm a'); } catch { return '—'; }
};

export const timeAgo = (date) => {
  if (!date) return '—';
  try { return formatDistanceToNow(new Date(date), { addSuffix: true }); } catch { return '—'; }
};

export const daysBetween = (start, end) => {
  if (!start) return 0;
  return Math.max(0, differenceInDays(end ? new Date(end) : new Date(), new Date(start)));
};

export const today = () => format(new Date(), 'yyyy-MM-dd');

export const formatCurrency = (amount) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 0 }).format(amount || 0);

export const getInitials = (name) => name?.charAt(0)?.toUpperCase() || '?';

export const avatarGender = (gender) => gender === 'Female' ? 'female' : 'male';

export const statusBadgeClass = (status) => {
  const map = {
    active: 'badge-success', inactive: 'badge-danger',
    admitted: 'badge-primary', discharged: 'badge-info',
    scheduled: 'badge-warning', confirmed: 'badge-success', completed: 'badge-info', cancelled: 'badge-danger',
    waiting: 'badge-warning', 'in-progress': 'badge-primary',
    ordered: 'badge-warning', 'sample-collected': 'badge-primary', processing: 'badge-purple',
    paid: 'badge-success', unpaid: 'badge-danger', partial: 'badge-warning',
    'in-stock': 'badge-success', 'low-stock': 'badge-warning', 'out-of-stock': 'badge-danger',
    dispensed: 'badge-info', available: 'badge-success', occupied: 'badge-danger', maintenance: 'badge-warning',
    normal: 'badge-success', high: 'badge-danger', low: 'badge-warning', critical: 'badge-danger', borderline: 'badge-warning',
  };
  return map[status] || 'badge-info';
};
