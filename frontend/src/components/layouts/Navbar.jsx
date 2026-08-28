import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import NotificationDropdown from '../common/NotificationDropdown';
import ThemeToggle from '../common/ThemeToggle';

const Navbar = ({ role = 'user' }) => {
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

  const displayName = profile?.name || user?.email?.split('@')[0] || (role === 'admin' ? 'Administrator' : 'User');
  const avatarChar = displayName.charAt(0).toUpperCase();

  return (
    <nav
      className="navbar navbar-expand-lg border-bottom px-4"
      style={{ height: 'var(--header-height)', backgroundColor: 'var(--card)', color: 'var(--text)' }}
    >
      <div className="container-fluid px-0">
        <button
          className="navbar-toggler border-0 d-md-none"
          type="button"
          data-bs-toggle="collapse"
          data-bs-target="#sidebarMenu"
          aria-controls="sidebarMenu"
          aria-expanded="false"
          aria-label="Toggle navigation"
          style={{ color: 'var(--text)' }}
        >
          <span className="navbar-toggler-icon"></span>
        </button>

        <div className="d-flex align-items-center ms-auto gap-3">
          <ThemeToggle />
          <NotificationDropdown />

          {/* User menu */}
          <div className="dropdown">
            <button
              className="btn d-flex align-items-center gap-2 px-3 py-1 dropdown-toggle rounded-pill"
              type="button"
              id="userMenuButton"
              data-bs-toggle="dropdown"
              aria-expanded="false"
              style={{
                backgroundColor: 'var(--bg-secondary)',
                border: '1px solid var(--border)',
                color: 'var(--text)',
              }}
            >
              <div
                className="rounded-circle d-flex align-items-center justify-content-center fw-bold"
                style={{
                  width: '28px',
                  height: '28px',
                  fontSize: '12px',
                  backgroundColor: 'var(--primary)',
                  color: '#fff',
                }}
              >
                {avatarChar}
              </div>
              <span className="d-none d-md-inline small fw-medium" style={{ color: 'var(--text)' }}>
                {displayName}
              </span>
            </button>
            <ul
              className="dropdown-menu dropdown-menu-end shadow-sm mt-2"
              aria-labelledby="userMenuButton"
              style={{
                backgroundColor: 'var(--card)',
                borderColor: 'var(--border)',
                color: 'var(--text)',
              }}
            >
              <li>
                <button
                  className="dropdown-item d-flex align-items-center gap-2"
                  onClick={() => navigate(role === 'admin' ? '/admin/profile' : '/profile')}
                  style={{ color: 'var(--text)' }}
                >
                  <i className="bi bi-person"></i> Profile
                </button>
              </li>
              <li><hr className="dropdown-divider" style={{ borderColor: 'var(--border)' }} /></li>
              <li>
                <button
                  className="dropdown-item d-flex align-items-center gap-2"
                  onClick={handleLogout}
                  style={{ color: 'var(--danger)' }}
                >
                  <i className="bi bi-box-arrow-right"></i> Logout
                </button>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
