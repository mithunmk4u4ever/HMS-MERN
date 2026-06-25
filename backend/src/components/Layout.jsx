import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';

const NAV = [
  { to: '/',              icon: 'dashboard',          label: 'Dashboard'    },
  { to: '/reception',     icon: 'sensor_door',        label: 'Reception'    },
  { to: '/opd',           icon: 'medical_services',   label: 'OPD'          },
  { to: '/ipd',           icon: 'bed',                label: 'IPD'          },
  { to: '/prescription',  icon: 'description',        label: 'Prescription' },
  { to: '/lab',           icon: 'biotech',            label: 'Laboratory'   },
  { to: '/pharmacy',      icon: 'medication',         label: 'Pharmacy'     },
  { to: '/billing',       icon: 'receipt_long',       label: 'Billing'      },
  { to: '/staff',         icon: 'badge',              label: 'Staff'        },
];

export default function Layout({ children }) {
  const [collapsed, setCollapsed] = useState(false);
  const { user, logout } = useApp();
  const navigate = useNavigate();

  return (
    <div className={`app-layout ${collapsed ? 'sidebar-collapsed' : ''}`}>
      {/* Sidebar */}
      <aside className="sidebar">
        <div className="sidebar-brand">
          <div className="brand-logo">
            <span className="material-symbols-rounded">local_hospital</span>
          </div>
          {!collapsed && (
            <div className="brand-text">
              <div className="brand-name">MediCare</div>
              <div className="brand-tagline">HMS Pro</div>
            </div>
          )}
          <button className="sidebar-toggle" onClick={() => setCollapsed(c => !c)}>
            <span className="material-symbols-rounded">{collapsed ? 'chevron_right' : 'chevron_left'}</span>
          </button>
        </div>

        <nav className="sidebar-nav">
          {NAV.map(item => (
            <NavLink key={item.to} to={item.to} end={item.to === '/'} className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <span className="material-symbols-rounded nav-icon">{item.icon}</span>
              {!collapsed && <span className="nav-label">{item.label}</span>}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          {!collapsed && user && (
            <div className="sidebar-user">
              <div className="user-avatar">{user.name?.charAt(0)}</div>
              <div className="user-info">
                <div className="user-name">{user.name}</div>
                <div className="user-role">{user.role}</div>
              </div>
            </div>
          )}
          <button className="btn-icon" onClick={() => { logout(); navigate('/login'); }} title="Logout">
            <span className="material-symbols-rounded">logout</span>
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main className="main-content">
        <div className="content-wrapper">
          {children}
        </div>
      </main>
    </div>
  );
}
