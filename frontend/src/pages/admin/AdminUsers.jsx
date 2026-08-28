import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { supabase } from '../../services/supabaseClient';
import { useAuth } from '../../hooks/useAuth';
import { useNotifications } from '../../hooks/useNotifications';

const AdminUsers = () => {
  const { user: adminUser } = useAuth();
  const { addNotification } = useNotifications();
  const [loading, setLoading] = useState(true);
  const [users, setUsers] = useState([]);
  const [taskStats, setTaskStats] = useState({});
  const [deletingId, setDeletingId] = useState(null); // tracks which row is being deleted
  const [confirmTarget, setConfirmTarget] = useState(null); // { id, name, email }

  // Filters
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');

  const fetchUsersAndStats = async () => {
    setLoading(true);
    try {
      // 1. Fetch profiles
      const { data: profiles, error: pErr } = await supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false });

      if (pErr) console.error('Error fetching profiles:', pErr.message);
      setUsers(profiles || []);

      // 2. Fetch assignments to compute per-user task metrics
      const { data: assignments, error: aErr } = await supabase
        .from('task_assignments')
        .select('user_id, status');

      if (aErr) console.error('Error fetching assignments:', aErr.message);

      const statsMap = {};
      (assignments || []).forEach((a) => {
        if (!statsMap[a.user_id]) {
          statsMap[a.user_id] = { total: 0, uncompleted: 0, ongoing: 0, completed: 0 };
        }
        statsMap[a.user_id].total += 1;
        if (a.status === 'UNCOMPLETED') statsMap[a.user_id].uncompleted += 1;
        if (a.status === 'ONGOING') statsMap[a.user_id].ongoing += 1;
        if (a.status === 'COMPLETED') statsMap[a.user_id].completed += 1;
      });

      setTaskStats(statsMap);
    } catch (err) {
      console.error('Unexpected error loading admin users:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsersAndStats();
  }, []);

  const handleDeleteUser = async () => {
    if (!confirmTarget) return;
    const { id: userId, name, email } = confirmTarget;
    setConfirmTarget(null);
    setDeletingId(userId);
    try {
      // 1. Send notification to user that their account was removed
      await addNotification({
        recipient_role: 'USER',
        user_id: userId,
        title: 'Account Removed by Admin',
        message: `Your account (${name || email}) has been removed by the administrator.`,
        type: 'USER_REMOVED',
        link: '/login'
      });

      // 2. Delete profile directly from profiles table
      await supabase.from('profiles').delete().eq('id', userId);

      // 3. Optional: Get current session token for JWT auth on edge function if deployed
      try {
        const { data: sessionData } = await supabase.auth.getSession();
        const token = sessionData?.session?.access_token;

        const res = await fetch(
          `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/delete-user`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ userId, userEmail: email, userName: name }),
          }
        );
        const result = await res.json();
        if (!res.ok || result.error) {
          console.warn('Edge function delete-user warning:', result.error);
        }
      } catch (e) {
        console.warn('Edge function execution bypassed/failed:', e);
      }

      setUsers((prev) => prev.filter((u) => u.id !== userId));
      alert(`User ${name || email} has been removed and notified.`);
    } catch (err) {
      alert('Error deleting user: ' + err.message);
    } finally {
      setDeletingId(null);
    }
  };


  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      const nameMatch = u.name?.toLowerCase().includes(search.toLowerCase());
      const emailMatch = u.email?.toLowerCase().includes(search.toLowerCase());
      const matchesSearch = !search || nameMatch || emailMatch;
      const matchesRole = !roleFilter || u.role === roleFilter;
      return matchesSearch && matchesRole;
    });
  }, [users, search, roleFilter]);

  if (loading) {
    return <LoadingSpinner message="Loading user profiles..." />;
  }

  return (
    <>
    {/* ── Confirmation Modal ─────────────────────────────── */}
    {confirmTarget && (
      <div
        style={{
          position: 'fixed', inset: 0, zIndex: 9999,
          background: 'rgba(0,0,0,0.45)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}
      >
        <div className="card border-0 shadow-lg" style={{ maxWidth: '420px', width: '90%', borderRadius: '16px' }}>
          <div className="card-body p-4">
            <div className="d-flex align-items-center gap-3 mb-3">
              <div className="bg-danger bg-opacity-10 text-danger rounded-circle d-flex align-items-center justify-content-center" style={{ width: '48px', height: '48px', flexShrink: 0 }}>
                <i className="bi bi-person-x fs-4"></i>
              </div>
              <div>
                <h5 className="fw-bold mb-0">Delete User Account</h5>
                <p className="text-muted small mb-0">This action cannot be undone.</p>
              </div>
            </div>

            <div className="rounded-3 p-3 mb-3" style={{ backgroundColor: 'var(--bg-secondary)', border: '1px solid var(--border)' }}>
              <div className="fw-medium" style={{ color: 'var(--text)' }}>{confirmTarget.name}</div>
              <div className="small" style={{ color: 'var(--text-muted)' }}>{confirmTarget.email}</div>
            </div>

            <div className="alert alert-warning py-2 px-3 small mb-4 rounded-3">
              <i className="bi bi-envelope me-1"></i>
              A notification email will be sent to the user informing them their account has been removed.
            </div>

            <div className="d-flex gap-2 justify-content-end">
              <button
                className="btn btn-outline-secondary"
                onClick={() => setConfirmTarget(null)}
              >
                Cancel
              </button>
              <button
                className="btn btn-danger"
                onClick={handleDeleteUser}
              >
                <i className="bi bi-trash me-1"></i> Yes, Delete & Notify
              </button>
            </div>
          </div>
        </div>
      </div>
    )}

    <div>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h3 className="fw-bold mb-1">User Management</h3>
          <p className="text-muted mb-0">View registered students and manage their DSA progress.</p>
        </div>
      </div>

      <div className="card border-0 shadow-sm mb-4">
        <div className="card-body p-3">
          <div className="row g-3">
            <div className="col-md-4">
              <input
                type="text"
                className="form-control"
                placeholder="Search by name or email..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <div className="col-md-3">
              <select
                className="form-select"
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
              >
                <option value="">All Roles</option>
                <option value="USER">USER</option>
                <option value="ADMIN">ADMIN</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      <div className="card border-0 shadow-sm">
        <div className="card-body p-0">
          {filteredUsers.length === 0 ? (
            <div className="text-center py-5">
              <i className="bi bi-people display-4 text-muted"></i>
              <h5 className="fw-bold mt-3">No Users Found</h5>
              <p className="text-muted">No registered profiles match your search criteria.</p>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead className="table-light text-muted small">
                  <tr>
                    <th className="fw-medium ps-4 py-3 border-0">User Info</th>
                    <th className="fw-medium py-3 border-0">Role</th>
                    <th className="fw-medium py-3 border-0">Joined Date</th>
                    <th className="fw-medium py-3 border-0">Total Tasks</th>
                    <th className="fw-medium py-3 border-0">Task Breakdown (NS / OG / CP)</th>
                    <th className="fw-medium pe-4 py-3 border-0 text-end">Actions</th>
                  </tr>
                </thead>
                <tbody className="border-top-0">
                  {filteredUsers.map((u) => {
                    const stats = taskStats[u.id] || { total: 0, uncompleted: 0, ongoing: 0, completed: 0 };
                    const initial = (u.name || u.email || 'U').charAt(0).toUpperCase();

                    return (
                      <tr key={u.id}>
                        <td className="ps-4 py-3">
                          <div className="d-flex align-items-center gap-3">
                            <div className="bg-primary text-white rounded-circle d-flex align-items-center justify-content-center fw-bold" style={{ width: '40px', height: '40px' }}>
                              {initial}
                            </div>
                            <div>
                              <Link to={`/admin/users/${u.id}`} className="fw-medium text-decoration-none hover-primary" style={{ color: 'var(--text)' }}>
                                {u.name || 'Unnamed User'}
                              </Link>
                              <div className="small text-muted">{u.email}</div>
                            </div>
                          </div>
                        </td>
                        <td>
                          <span className={`badge ${u.role === 'ADMIN' ? 'bg-danger' : 'bg-primary'} bg-opacity-10 ${u.role === 'ADMIN' ? 'text-danger' : 'text-primary'} border-0`}>
                            {u.role || 'USER'}
                          </span>
                        </td>
                        <td>
                          <div className="small text-muted">
                            {u.created_at ? new Date(u.created_at).toLocaleDateString() : '-'}
                          </div>
                        </td>
                        <td><div className="fw-medium">{stats.total}</div></td>
                        <td>
                          <div className="d-flex gap-1">
                            <span className="badge bg-secondary bg-opacity-10 text-secondary border" title="Not Started">{stats.uncompleted}</span>
                            <span className="badge bg-warning bg-opacity-10 text-warning border" title="Ongoing">{stats.ongoing}</span>
                            <span className="badge bg-success bg-opacity-10 text-success border" title="Completed">{stats.completed}</span>
                          </div>
                        </td>
                        <td className="pe-4 text-end">
                          <div className="btn-group">
                            <Link to={`/admin/users/${u.id}`} className="btn btn-sm btn-outline-primary" title="View User Details">
                              <i className="bi bi-eye"></i>
                            </Link>
                            <button
                              className="btn btn-sm btn-outline-danger"
                              title="Delete User & Send Email"
                              disabled={deletingId === u.id}
                              onClick={() => setConfirmTarget({ id: u.id, name: u.name || 'User', email: u.email })}
                            >
                              {deletingId === u.id
                                ? <span className="spinner-border spinner-border-sm" role="status" />
                                : <i className="bi bi-trash"></i>
                              }
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
    </>  
  );
};

export default AdminUsers;
