import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import StatCard from '../../components/ui/StatCard';
import StatusBadge from '../../components/ui/StatusBadge';
import ProgressBar from '../../components/ui/ProgressBar';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { supabase } from '../../services/supabaseClient';

const AdminDashboard = () => {
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalProblems: 0,
    assignedTasks: 0,
    unassignedProblems: 0,
    notStarted: 0,
    ongoing: 0,
    completed: 0,
    overallProgress: 0,
  });
  const [recentAssignments, setRecentAssignments] = useState([]);

  useEffect(() => {
    const fetchAdminStats = async () => {
      setLoading(true);
      setErrorMsg('');

      try {
        // 1. Total users
        const { count: usersCount, error: uErr } = await supabase
          .from('profiles')
          .select('id', { count: 'exact', head: true })
          .eq('role', 'USER');

        if (uErr) console.error('Error fetching users count:', uErr.message);

        // 2. Total DSA problems
        const { count: problemsCount, error: pErr } = await supabase
          .from('problems')
          .select('id', { count: 'exact', head: true });

        if (pErr) console.error('Error fetching problems count:', pErr.message);

        // 3. Task assignments
        const { data: assignments, error: aErr } = await supabase
          .from('task_assignments')
          .select(`
            id,
            status,
            progress,
            created_at,
            user:profiles (id, name, email),
            problem:problems (id, title, topic, difficulty)
          `)
          .order('created_at', { ascending: false });

        if (aErr) console.error('Error fetching task assignments:', aErr.message);

        const taskList = assignments || [];
        const assignedTasks = taskList.length;
        const notStarted = taskList.filter((t) => t.status === 'UNCOMPLETED').length;
        const ongoing = taskList.filter((t) => t.status === 'ONGOING').length;
        const completed = taskList.filter((t) => t.status === 'COMPLETED').length;

        const totalProgSum = taskList.reduce((acc, t) => acc + (t.progress || 0), 0);
        const overallProgress = assignedTasks > 0 ? Math.round(totalProgSum / assignedTasks) : 0;

        // 4. Calculate unassigned problems
        const assignedProblemIds = new Set(taskList.map((t) => t.problem?.id).filter(Boolean));
        const { data: allProbs } = await supabase.from('problems').select('id');
        const unassignedProblems = (allProbs || []).filter((p) => !assignedProblemIds.has(p.id)).length;

        setStats({
          totalUsers: usersCount || 0,
          totalProblems: problemsCount || 0,
          assignedTasks,
          unassignedProblems,
          notStarted,
          ongoing,
          completed,
          overallProgress,
        });

        setRecentAssignments(taskList);
      } catch (err) {
        console.error('Unexpected error loading admin dashboard:', err);
        setErrorMsg(err.message || 'Failed to load admin stats');
      } finally {
        setLoading(false);
      }
    };

    fetchAdminStats();
  }, []);

  if (loading) {
    return <LoadingSpinner message="Loading Admin DSA Metrics..." />;
  }

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h3 className="fw-bold mb-1">Admin Dashboard</h3>
          <p className="text-muted mb-0">DSA Platform Overview & Student Monitoring Metrics</p>
        </div>
        <div className="d-flex gap-2">
          <Link to="/admin/submissions" className="btn btn-outline-primary">
            <i className="bi bi-send-check me-2"></i>Submissions
          </Link>
          <Link to="/admin/problems/create" className="btn btn-primary">
            <i className="bi bi-plus-lg me-2"></i>Create DSA Problem
          </Link>
          <Link to="/admin/monitoring" className="btn btn-outline-secondary">
            <i className="bi bi-display me-2"></i>Monitor All
          </Link>
        </div>
      </div>

      {errorMsg && (
        <div className="alert alert-danger py-2 px-3 small rounded-3 mb-4">
          <i className="bi bi-exclamation-triangle-fill me-2"></i>
          {errorMsg}
        </div>
      )}

      {/* Primary Stat Cards */}
      <div className="row g-4 mb-4">
        <div className="col-6 col-md-3">
          <StatCard title="Total Students" value={stats.totalUsers} icon="people" color="primary" />
        </div>
        <div className="col-6 col-md-3">
          <StatCard title="Total DSA Problems" value={stats.totalProblems} icon="code-square" color="info" />
        </div>
        <div className="col-6 col-md-3">
          <StatCard title="Assigned Tasks" value={stats.assignedTasks} icon="person-workspace" color="warning" />
        </div>
        <div className="col-6 col-md-3">
          <StatCard title="Unassigned Problems" value={stats.unassignedProblems} icon="folder2-open" color="secondary" />
        </div>
      </div>

      {/* Status Stat Cards */}
      <div className="row g-4 mb-4">
        <div className="col-md-4">
          <StatCard title="Not Started" value={stats.notStarted} icon="clock-history" color="secondary" />
        </div>
        <div className="col-md-4">
          <StatCard title="Ongoing Tasks" value={stats.ongoing} icon="play-circle" color="warning" />
        </div>
        <div className="col-md-4">
          <StatCard title="Completed Tasks" value={stats.completed} icon="check2-circle" color="success" />
        </div>
      </div>

      {/* Recent Activity Table */}
      <div className="card border-0 shadow-sm">
        <div className="card-header border-bottom-0 pt-4 pb-0 d-flex justify-content-between align-items-center">
          <h5 className="fw-bold mb-0" style={{ color: 'var(--text)' }}>Recent Task Assignments</h5>
          <Link to="/admin/monitoring" className="btn btn-sm btn-link text-decoration-none">View All Assignments</Link>
        </div>
        <div className="card-body">
          {recentAssignments.length === 0 ? (
            <div className="text-center py-5">
              <i className="bi bi-inbox display-6 text-muted"></i>
              <p className="text-muted small mt-3 mb-0">No active task assignments found in the platform.</p>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead className="table-light text-muted small">
                  <tr>
                    <th className="fw-medium border-0 ps-3">Student</th>
                    <th className="fw-medium border-0">DSA Problem</th>
                    <th className="fw-medium border-0">Topic</th>
                    <th className="fw-medium border-0">Status</th>
                    <th className="fw-medium border-0 text-end pe-3">Assigned Date</th>
                  </tr>
                </thead>
                <tbody>
                  {recentAssignments.slice(0, 6).map((task) => (
                    <tr key={task.id}>
                      <td className="ps-3 py-3">
                        <div className="fw-medium" style={{ color: 'var(--text)' }}>{task.user?.name || task.user?.email || 'Unknown User'}</div>
                        <div className="small" style={{ color: 'var(--text-muted)' }}>{task.user?.email}</div>
                      </td>
                      <td>
                        <div className="fw-medium" style={{ color: 'var(--text)' }}>{task.problem?.title || 'Unknown Problem'}</div>
                      </td>
                      <td>
                        <span className="badge bg-secondary bg-opacity-10 text-secondary border">{task.problem?.topic || 'N/A'}</span>
                      </td>
                      <td>
                        <StatusBadge status={task.status === 'UNCOMPLETED' ? 'Not Started' : task.status === 'ONGOING' ? 'Ongoing' : 'Completed'} />
                      </td>
                      <td className="pe-3 text-end text-muted small">
                        {task.created_at ? new Date(task.created_at).toLocaleDateString() : '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
