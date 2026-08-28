import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import StatCard from '../../components/ui/StatCard';
import StatusBadge from '../../components/ui/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { useAuth } from '../../hooks/useAuth';
import { supabase } from '../../services/supabaseClient';

const Dashboard = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalAvailableProblems: 0,
    myTasks: 0,
    uncompleted: 0,
    ongoing: 0,
    completed: 0,
  });
  const [recentTasks, setRecentTasks] = useState([]);

  useEffect(() => {
    const fetchDashboardData = async () => {
      if (!user) return;
      setLoading(true);

      try {
        // Fetch count of published problems
        const { count: availCount } = await supabase
          .from('problems')
          .select('id', { count: 'exact', head: true })
          .eq('status', 'PUBLISHED');

        // Fetch user's task assignments
        const { data: assignments, error } = await supabase
          .from('task_assignments')
          .select(`
            id,
            status,
            progress,
            created_at,
            problem:problems (
              id,
              title,
              topic,
              difficulty,
              due_date
            )
          `)
          .eq('user_id', user.id)
          .order('created_at', { ascending: false });

        if (error) {
          console.error('Error fetching user assignments:', error.message);
        }

        const taskList = assignments || [];
        const myTasks = taskList.length;
        const uncompleted = taskList.filter((t) => t.status === 'UNCOMPLETED').length;
        const ongoing = taskList.filter((t) => t.status === 'ONGOING').length;
        const completed = taskList.filter((t) => t.status === 'COMPLETED').length;

        setStats({
          totalAvailableProblems: availCount || 0,
          myTasks,
          uncompleted,
          ongoing,
          completed,
        });

        setRecentTasks(taskList);
      } catch (err) {
        console.error('Unexpected error loading user dashboard:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, [user]);

  if (loading) {
    return <LoadingSpinner message="Loading your DSA dashboard..." />;
  }

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h3 className="fw-bold mb-1">Welcome back!</h3>
          <p className="text-muted mb-0">Track your DSA problem-solving performance.</p>
        </div>
        <Link to="/problems" className="btn btn-primary d-none d-md-flex align-items-center gap-2">
          <i className="bi bi-search"></i> Browse Problems
        </Link>
      </div>

      {/* Stat Cards */}
      <div className="row g-4 mb-4">
        <div className="col-6 col-sm-4 col-xl">
          <StatCard title="Available Problems" value={stats.totalAvailableProblems} icon="code-square" color="info" to="/problems" />
        </div>
        <div className="col-6 col-sm-4 col-xl">
          <StatCard title="My Tasks" value={stats.myTasks} icon="list-task" color="primary" to="/my-tasks" />
        </div>
        <div className="col-6 col-sm-4 col-xl">
          <StatCard title="Uncompleted" value={stats.uncompleted} icon="clock-history" color="secondary" to="/uncompleted" />
        </div>
        <div className="col-6 col-sm-4 col-xl">
          <StatCard title="Ongoing" value={stats.ongoing} icon="play-circle" color="warning" to="/my-tasks?status=ONGOING" />
        </div>
        <div className="col-6 col-sm-4 col-xl">
          <StatCard title="Completed" value={stats.completed} icon="check2-circle" color="success" to="/my-tasks?status=COMPLETED" />
        </div>
      </div>

      <div className="row g-4">
        {/* Recent Tasks Table */}
        <div className="col-lg-8">
          <div className="card border-0 shadow-sm h-100">
            <div className="card-header border-bottom-0 pt-4 pb-0 d-flex justify-content-between align-items-center">
              <h5 className="fw-bold mb-0" style={{ color: 'var(--text)' }}>Recent Tasks</h5>
              <Link to="/my-tasks" className="btn btn-sm btn-link text-decoration-none">View All</Link>
            </div>
            <div className="card-body">
              {recentTasks.length === 0 ? (
                <div className="text-center py-5">
                  <i className="bi bi-list-task display-6 text-muted"></i>
                  <p className="text-muted small mt-3 mb-3">You haven't claimed any DSA problems yet.</p>
                  <Link to="/problems" className="btn btn-sm btn-primary">Browse Available Problems</Link>
                </div>
              ) : (
                <div className="table-responsive">
                  <table className="table table-hover align-middle mb-0">
                    <thead className="table-light text-muted small">
                      <tr>
                        <th className="fw-medium border-0">Problem</th>
                        <th className="fw-medium border-0">Topic</th>
                        <th className="fw-medium border-0">Status</th>
                        <th className="fw-medium border-0 text-end">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {recentTasks.slice(0, 5).map((task) => (
                        <tr key={task.id}>
                          <td>
                            <div className="fw-medium" style={{ color: 'var(--text)' }}>{task.problem?.title}</div>
                          </td>
                          <td>
                            <span className="badge bg-secondary bg-opacity-10 text-secondary border">{task.problem?.topic}</span>
                          </td>
                          <td>
                            <StatusBadge status={task.status === 'UNCOMPLETED' ? 'Not Started' : task.status === 'ONGOING' ? 'Ongoing' : 'Completed'} />
                          </td>
                          <td className="text-end">
                            <Link to={`/tasks/${task.id}`} className="btn btn-sm btn-light">
                              <i className="bi bi-chevron-right"></i>
                            </Link>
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

        {/* Upcoming Deadlines */}
        <div className="col-lg-4">
          <div className="card border-0 shadow-sm h-100">
            <div className="card-header border-bottom-0 pt-4 pb-0">
              <h5 className="fw-bold mb-0" style={{ color: 'var(--text)' }}>Upcoming Deadlines</h5>
            </div>
            <div className="card-body">
              {recentTasks.filter((t) => t.status !== 'COMPLETED' && t.problem?.due_date).length === 0 ? (
                <div className="text-center py-5">
                  <i className="bi bi-calendar-check display-6 text-muted"></i>
                  <p className="text-muted small mt-3 mb-0">No upcoming deadlines.</p>
                </div>
              ) : (
                <ul className="list-group list-group-flush">
                  {recentTasks
                    .filter((t) => t.status !== 'COMPLETED' && t.problem?.due_date)
                    .slice(0, 4)
                    .map((task) => {
                      const due = new Date(task.problem.due_date);
                      const daysLeft = Math.ceil((due - new Date()) / (1000 * 60 * 60 * 24));
                      const urgencyColor = daysLeft <= 3 ? 'danger' : daysLeft <= 7 ? 'warning' : 'info';
                      return (
                        <li className="list-group-item px-0 py-3 d-flex align-items-start gap-3 border-bottom" key={task.id}>
                          <div className={`bg-${urgencyColor} bg-opacity-10 text-${urgencyColor} rounded px-2 py-1 text-center`} style={{ minWidth: '45px' }}>
                            <div className="small fw-bold lh-1">{due.getDate()}</div>
                            <div className="small" style={{ fontSize: '10px' }}>{due.toLocaleString('en', { month: 'short' }).toUpperCase()}</div>
                          </div>
                          <div>
                            <h6 className="mb-1 fw-medium small">{task.problem.title}</h6>
                            <p className="text-muted small mb-0">Due in {daysLeft} day{daysLeft !== 1 ? 's' : ''}</p>
                          </div>
                        </li>
                      );
                    })}
                </ul>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
