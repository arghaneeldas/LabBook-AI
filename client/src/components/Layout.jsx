import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { initials } from '../utils/format.js';

export function Logo({ size = 32 }) {
  return (
    <span className="brand-mark" style={{ width: size, height: size }}>
      <svg width={size * 0.6} height={size * 0.6} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 19.5V5a2 2 0 0 1 2-2h12v16H6.5A2.5 2.5 0 0 0 4 21.5" />
        <path d="M9 8l-2 2 2 2" />
        <path d="M13 8l2 2-2 2" />
      </svg>
    </span>
  );
}

// Page with the left sidebar (dashboards and class pages)
export default function Layout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="shell">
      <nav className="sidebar" aria-label="Main">
        <div className="brand">
          <Logo />
          LabBook AI
        </div>
        <NavLink to="/" end className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
          {user.role === 'teacher' ? 'My classes' : 'Dashboard'}
        </NavLink>
        <div className="sidebar-user">
          <span className="avatar">{initials(user.name)}</span>
          <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
            <span style={{ fontSize: 14, fontWeight: 600 }}>{user.name}</span>
            <span className="small muted">
              {user.role === 'student' ? `${user.rollNo} · Student` : 'Teacher'}
            </span>
          </div>
        </div>
        <button
          type="button"
          className="btn btn-sm"
          onClick={() => {
            logout();
            navigate('/login');
          }}
        >
          Log out
        </button>
      </nav>
      <main className="main">{children}</main>
    </div>
  );
}
