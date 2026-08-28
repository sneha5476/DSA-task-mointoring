import React from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import Navbar from './Navbar';

const UserLayout = () => {
  const sidebarItems = [
    { label: 'Dashboard', path: '/dashboard', icon: 'grid' },
    { label: 'Available Problems', path: '/problems', icon: 'list-task' },
    { label: 'My Tasks', path: '/my-tasks', icon: 'person-workspace' },
    { label: 'Uncompleted', path: '/uncompleted', icon: 'clock-history' },
    { label: 'Ongoing', path: '/ongoing', icon: 'play-circle' },
    { label: 'Completed', path: '/completed', icon: 'check2-circle' },
    { label: 'Leaderboard', path: '/leaderboard', icon: 'trophy' },
    { label: 'Profile', path: '/profile', icon: 'person' }
  ];

  return (
    <div className="d-flex vh-100 bg-light overflow-hidden">
      <div className="d-none d-md-block h-100">
        <Sidebar items={sidebarItems} title="Task Monitor" role="user" />
      </div>
      
      <div className="d-flex flex-column flex-grow-1 h-100 overflow-hidden">
        <Navbar role="user" />
        
        <main className="flex-grow-1 overflow-auto p-4 p-md-5">
          <div className="container-fluid max-w-7xl mx-auto">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};

export default UserLayout;
