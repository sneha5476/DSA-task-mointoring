import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { NotificationProvider } from './context/NotificationContext';
import ProtectedRoute from './components/common/ProtectedRoute';
import { ThemeProvider } from './context/ThemeContext';

// Layouts
import UserLayout from './components/layouts/UserLayout';
import AdminLayout from './components/layouts/AdminLayout';

// Public Pages
import LandingPage from './pages/public/LandingPage';
import Login from './pages/public/Login';
import Register from './pages/public/Register';
import ForgotPassword from './pages/public/ForgotPassword';
import UpdatePassword from './pages/public/UpdatePassword';
import AuthCallback from './pages/public/AuthCallback';

// User Pages
import Dashboard from './pages/user/Dashboard';
import Problems from './pages/user/Problems';
import MyTasks from './pages/user/MyTasks';
import TaskDetails from './pages/user/TaskDetails';
import Uncompleted from './pages/user/Uncompleted';
import Ongoing from './pages/user/Ongoing';
import Completed from './pages/user/Completed';
import Profile from './pages/user/Profile';

// Admin Pages
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminProblems from './pages/admin/AdminProblems';
import CreateProblem from './pages/admin/CreateProblem';
import ProblemDetails from './pages/admin/ProblemDetails';
import AdminUsers from './pages/admin/AdminUsers';
import UserDetails from './pages/admin/UserDetails';
import AdminMonitoring from './pages/admin/AdminMonitoring';
import AdminProfile from './pages/admin/AdminProfile';

import AdminSubmissions from './pages/admin/AdminSubmissions';

import Leaderboard from './pages/common/Leaderboard';

import './App.css';

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <NotificationProvider>
          <BrowserRouter>
            <Routes>
            {/* Landing Page */}
            <Route path="/" element={<LandingPage />} />
            
            {/* Public Routes */}
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/update-password" element={<UpdatePassword />} />
            <Route path="/auth/callback" element={<AuthCallback />} />

            {/* User Routes */}
            <Route
              element={
                <ProtectedRoute requiredRole="USER">
                  <UserLayout />
                </ProtectedRoute>
              }
            >
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/problems" element={<Problems />} />
              <Route path="/my-tasks" element={<MyTasks />} />
              <Route path="/tasks/:id" element={<TaskDetails />} />
              <Route path="/uncompleted" element={<Uncompleted />} />
              <Route path="/ongoing" element={<Ongoing />} />
              <Route path="/completed" element={<Completed />} />
              <Route path="/leaderboard" element={<Leaderboard />} />
              <Route path="/profile" element={<Profile />} />
            </Route>

            {/* Admin Routes */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute requiredRole="ADMIN">
                  <AdminLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<Navigate to="/admin/dashboard" replace />} />
              <Route path="dashboard" element={<AdminDashboard />} />
              <Route path="submissions" element={<AdminSubmissions />} />
              <Route path="problems" element={<AdminProblems />} />
              <Route path="problems/create" element={<CreateProblem />} />
              <Route path="problems/:id" element={<ProblemDetails />} />
              <Route path="users" element={<AdminUsers />} />
              <Route path="users/:id" element={<UserDetails />} />
              <Route path="monitoring" element={<AdminMonitoring />} />
              <Route path="leaderboard" element={<Leaderboard />} />
              <Route path="profile" element={<AdminProfile />} />
            </Route>

            {/* 404 Catch-all */}
            <Route path="*" element={<Navigate to="/login" replace />} />
            </Routes>
          </BrowserRouter>
        </NotificationProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;

