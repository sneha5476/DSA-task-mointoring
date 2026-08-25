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
    <div className="d-flex flex-column flex-shrink-0 p-3 text-white h-100" style={{ width: 'var(--sidebar-width)', backgroundColor: 'var(--sidebar-bg)' }}>
      <a href="/" className="d-flex align-items-center mb-3 mb-md-0 me-md-auto text-white text-decoration-none">
        <i className="bi bi-kanban fs-4 me-2 text-primary"></i>
        <span className="fs-5 fw-bold">{title}</span>
      </a>
      <hr style={{ borderColor: 'var(--sidebar-border)' }} />
      <ul className="nav nav-pills flex-column mb-auto gap-1">
        {items.map((item, index) => (
          <li className="nav-item" key={index}>
            <NavLink 
              to={item.path} 
              className={({ isActive }) => `nav-link text-white d-flex align-items-center ${isActive ? 'active' : ''}`}
              style={({ isActive }) => ({
                backgroundColor: isActive ? 'var(--sidebar-active)' : 'transparent',
                borderRadius: 'var(--radius-md)',
                transition: 'var(--transition)'
              })}
            >
              <i className={`bi bi-${item.icon} me-3`}></i>
              {item.label}
            </NavLink>
          </li>
        ))}
      </ul>
      <hr style={{ borderColor: 'var(--sidebar-border)' }} />
      <div className="dropdown">
        <a href="#" className="d-flex align-items-center text-white text-decoration-none dropdown-toggle" id="dropdownUser1" data-bs-toggle="dropdown" aria-expanded="false">
          <div className="bg-primary rounded-circle d-flex align-items-center justify-content-center fw-bold me-2" style={{ width: '32px', height: '32px' }}>
            {avatarChar}
          </div>
          <strong className="text-truncate" style={{ maxWidth: '120px' }}>{displayName}</strong>
        </a>
        <ul className="dropdown-menu dropdown-menu-dark text-small shadow" aria-labelledby="dropdownUser1">
          <li><button className="dropdown-item" onClick={() => navigate(role === 'admin' ? '/admin/profile' : '/profile')}>Profile</button></li>
          <li><hr className="dropdown-divider" /></li>
          <li><button className="dropdown-item text-danger" onClick={handleLogout}>Sign out</button></li>
        </ul>
      </div>
    </div>
  );
};

export default Sidebar;
