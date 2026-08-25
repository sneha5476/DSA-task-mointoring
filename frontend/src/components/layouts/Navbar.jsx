import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import NotificationDropdown from '../common/NotificationDropdown';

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
    <nav className="navbar navbar-expand-lg navbar-light bg-white border-bottom px-4" style={{ height: 'var(--header-height)' }}>
      <div className="container-fluid px-0">
        <button className="navbar-toggler border-0 d-md-none" type="button" data-bs-toggle="collapse" data-bs-target="#sidebarMenu" aria-controls="sidebarMenu" aria-expanded="false" aria-label="Toggle navigation">
          <span className="navbar-toggler-icon"></span>
        </button>

        <div className="d-flex align-items-center ms-auto gap-3">
          <NotificationDropdown />

          <div className="dropdown">
            <button className="btn btn-light rounded-pill d-flex align-items-center gap-2 px-3 py-1 dropdown-toggle" type="button" id="userMenuButton" data-bs-toggle="dropdown" aria-expanded="false">
              <div className="bg-primary text-white rounded-circle d-flex align-items-center justify-content-center fw-bold" style={{ width: '28px', height: '28px', fontSize: '12px' }}>
                {avatarChar}
              </div>
              <span className="d-none d-md-inline small fw-medium">{displayName}</span>
            </button>
            <ul className="dropdown-menu dropdown-menu-end shadow-sm border-0 mt-2" aria-labelledby="userMenuButton">
              <li><button className="dropdown-item d-flex align-items-center gap-2" onClick={() => navigate(role === 'admin' ? '/admin/profile' : '/profile')}><i className="bi bi-person"></i> Profile</button></li>
              <li><hr className="dropdown-divider" /></li>
              <li><button className="dropdown-item d-flex align-items-center gap-2 text-danger" onClick={handleLogout}><i className="bi bi-box-arrow-right"></i> Logout</button></li>
            </ul>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;

