import React from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import Navbar from './Navbar';

const AdminLayout = () => {
  const sidebarItems = [
    { label: 'Dashboard', path: '/admin/dashboard', icon: 'speedometer2' },
    { label: 'Problems', path: '/admin/problems', icon: 'list-columns-reverse' },
    { label: 'Users', path: '/admin/users', icon: 'people' },
    { label: 'Monitoring', path: '/admin/monitoring', icon: 'activity' },
    { label: 'Submissions', path: '/admin/submissions', icon: 'send-check' },
    { label: 'Leaderboard', path: '/admin/leaderboard', icon: 'trophy' },
    { label: 'Profile', path: '/admin/profile', icon: 'person-gear' }
  ];

  return (
    <div className="d-flex vh-100 bg-light overflow-hidden">
      <div className="d-none d-md-block h-100">
        <Sidebar items={sidebarItems} title="Admin Panel" role="admin" />
      </div>
      
      <div className="d-flex flex-column flex-grow-1 h-100 overflow-hidden">
        <Navbar role="admin" />
        
        <main className="flex-grow-1 overflow-auto p-4 p-md-5 bg-white">
          <div className="container-fluid max-w-7xl mx-auto">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;
