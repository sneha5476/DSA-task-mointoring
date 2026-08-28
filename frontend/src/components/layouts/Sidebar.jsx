import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';

const Sidebar = ({ items, title, role = 'user' }) => {
  const navigate = useNavigate();
  const { profile, user, signOut } = useAuth();

  const handleLogout = async () => {
    try {
      await signOut();
    } catch (err) {
      console.error('Logout error:', err);
    } finally {
      navigate('/login');
    }
  };

  const displayName = profile?.name || user?.email?.split('@')[0] || (role === 'admin' ? 'Admin' : 'User');
  const avatarChar = displayName.charAt(0).toUpperCase();

  return (
    <div
      className="d-flex flex-column flex-shrink-0 p-3 h-100"
      style={{ width: 'var(--sidebar-width)', backgroundColor: 'var(--sidebar-bg)', color: 'var(--text)' }}
    >
      {/* Brand */}
      <a
        href="/"
        className="d-flex align-items-center mb-3 mb-md-0 me-md-auto text-decoration-none"
        style={{ color: 'var(--sidebar-brand-text)' }}
      >
        <i className="bi bi-kanban fs-4 me-2" style={{ color: 'var(--primary)' }}></i>
        <span className="fs-5 fw-bold" style={{ color: 'var(--sidebar-brand-text)' }}>{title}</span>
      </a>

      <hr style={{ borderColor: 'var(--sidebar-border)' }} />

      {/* Nav items */}
      <ul className="nav nav-pills flex-column mb-auto gap-1">
        {items.map((item, index) => (
          <li className="nav-item" key={index}>
            <NavLink
              to={item.path}
              className={({ isActive }) =>
                `nav-link d-flex align-items-center gap-2 ${isActive ? 'active' : ''}`
              }
              style={({ isActive }) => ({
                backgroundColor: isActive ? 'var(--primary)' : 'transparent',
                color: isActive ? '#fff' : 'var(--sidebar-text)',
                borderRadius: 'var(--radius-md)',
                transition: 'var(--transition)',
                fontWeight: isActive ? 600 : 500,
              })}
              onMouseEnter={(e) => {
                if (!e.currentTarget.classList.contains('active')) {
                  e.currentTarget.style.backgroundColor = 'var(--sidebar-hover)';
                  e.currentTarget.style.color = 'var(--sidebar-hover-text)';
                }
              }}
              onMouseLeave={(e) => {
                if (!e.currentTarget.classList.contains('active')) {
                  e.currentTarget.style.backgroundColor = 'transparent';
                  e.currentTarget.style.color = 'var(--sidebar-text)';
                }
              }}
            >
              <i className={`bi bi-${item.icon}`}></i>
              {item.label}
            </NavLink>
          </li>
        ))}
      </ul>

      <hr style={{ borderColor: 'var(--sidebar-border)' }} />

      {/* User footer */}
      <div className="dropdown">
        <a
          href="#"
          className="d-flex align-items-center text-decoration-none dropdown-toggle"
          style={{ color: 'var(--sidebar-brand-text)' }}
          id="dropdownUser1"
          data-bs-toggle="dropdown"
          aria-expanded="false"
        >
          <div
            className="rounded-circle d-flex align-items-center justify-content-center fw-bold me-2"
            style={{
              width: '32px',
              height: '32px',
              backgroundColor: 'var(--primary)',
              color: '#fff',
              fontSize: '13px',
            }}
          >
            {avatarChar}
          </div>
          <strong className="text-truncate" style={{ maxWidth: '120px', color: 'var(--sidebar-brand-text)' }}>
            {displayName}
          </strong>
        </a>
        <ul
          className="dropdown-menu shadow"
          aria-labelledby="dropdownUser1"
          style={{
            backgroundColor: 'var(--card)',
            borderColor: 'var(--border)',
            color: 'var(--text)',
          }}
        >
          <li>
            <button
              className="dropdown-item"
              onClick={() => navigate(role === 'admin' ? '/admin/profile' : '/profile')}
              style={{ color: 'var(--text)' }}
            >
              Profile
            </button>
          </li>
          <li><hr className="dropdown-divider" style={{ borderColor: 'var(--border)' }} /></li>
          <li>
            <button
              className="dropdown-item"
              onClick={handleLogout}
              style={{ color: 'var(--danger)' }}
            >
              Sign out
            </button>
          </li>
        </ul>
      </div>
    </div>
  );
};

export default Sidebar;
