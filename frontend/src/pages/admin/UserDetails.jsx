import React, { useState, useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import StatCard from '../../components/ui/StatCard';
import StatusBadge from '../../components/ui/StatusBadge';
import ProgressBar from '../../components/ui/ProgressBar';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { supabase } from '../../services/supabaseClient';

const UserDetails = () => {
  const { id } = useParams();
  const [loading, setLoading] = useState(true);
  const [userProfile, setUserProfile] = useState(null);
  const [userTasks, setUserTasks] = useState([]);
  const [stats, setStats] = useState({ total: 0, uncompleted: 0, ongoing: 0, completed: 0 });

  useEffect(() => {
    const fetchUserDetails = async () => {
      if (!id) return;
      setLoading(true);

      try {
        // 1. Fetch user profile
        const { data: profData, error: pErr } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', id)
          .single();

        if (pErr) console.error('Error fetching user profile:', pErr.message);
        setUserProfile(profData);

        // 2. Fetch user task assignments
        const { data: taskData, error: tErr } = await supabase
          .from('task_assignments')
          .select(`
            *,
            problem:problems (*)
          `)
          .eq('user_id', id)
          .order('created_at', { ascending: false });

        if (tErr) console.error('Error fetching user tasks:', tErr.message);

        const list = taskData || [];
        setUserTasks(list);

        setStats({
          total: list.length,
          uncompleted: list.filter((t) => t.status === 'UNCOMPLETED').length,
          ongoing: list.filter((t) => t.status === 'ONGOING').length,
          completed: list.filter((t) => t.status === 'COMPLETED').length,
        });
      } catch (err) {
        console.error('Unexpected error loading user details:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchUserDetails();
  }, [id]);

  if (loading) {
    return <LoadingSpinner message="Loading user profile & task details..." />;
  }

  if (!userProfile) {
    return (
      <div className="card border-0 shadow-sm text-center py-5">
        <div className="card-body">
          <i className="bi bi-person-x display-4 text-muted"></i>
          <h5 className="fw-bold mt-3">User Profile Not Found</h5>
          <p className="text-muted">The requested user profile does not exist.</p>
          <Link to="/admin/users" className="btn btn-primary">Back to Users</Link>
        </div>
      </div>
    );
  }

  const initial = (userProfile.name || userProfile.email || 'U').charAt(0).toUpperCase();

  return (
    <div>
      <div className="mb-4">
        <Link to="/admin/users" className="text-decoration-none text-muted small d-inline-flex align-items-center mb-2">
          <i className="bi bi-arrow-left me-1"></i> Back to Users
        </Link>
        <h3 className="fw-bold mb-1">User Details: {userProfile.name || 'User'}</h3>
      </div>

      <div className="row g-4 mb-4">
        <div className="col-lg-4">
          <div className="card border-0 shadow-sm h-100">
            <div className="card-body p-4 text-center">
              <div className="bg-primary text-white rounded-circle d-flex align-items-center justify-content-center fw-bold fs-1 mx-auto mb-3" style={{ width: '80px', height: '80px' }}>
                {initial}
              </div>
              <h5 className="fw-bold mb-1">{userProfile.name || 'Unnamed User'}</h5>
              <p className="text-muted small mb-2">{userProfile.email}</p>
              <span className={`badge ${userProfile.role === 'ADMIN' ? 'bg-danger' : 'bg-primary'} bg-opacity-10 ${userProfile.role === 'ADMIN' ? 'text-danger' : 'text-primary'} border-0 mb-3`}>
                {userProfile.role || 'USER'} ROLE
              </span>
              <div className="small text-muted border-top pt-3 mt-2">
                Joined: {userProfile.created_at ? new Date(userProfile.created_at).toLocaleDateString() : '-'}
              </div>
            </div>
          </div>
        </div>
        
        <div className="col-lg-8">
          <div className="row g-3 h-100">
            <div className="col-sm-6"><StatCard title="Total Tasks" value={stats.total} icon="list-task" color="primary" /></div>
            <div className="col-sm-6"><StatCard title="Not Started" value={stats.uncompleted} icon="clock-history" color="secondary" /></div>
            <div className="col-sm-6"><StatCard title="Ongoing" value={stats.ongoing} icon="play-circle" color="warning" /></div>
            <div className="col-sm-6"><StatCard title="Completed" value={stats.completed} icon="check2-circle" color="success" /></div>
          </div>
        </div>
      </div>

      <div className="card border-0 shadow-sm">
        <div className="card-header bg-white border-bottom-0 pt-4 pb-0">
          <h5 className="fw-bold mb-0">Assigned DSA Tasks</h5>
        </div>
        <div className="card-body p-0 mt-3">
          {userTasks.length === 0 ? (
            <div className="text-center py-5">
              <i className="bi bi-inbox display-6 text-muted"></i>
              <p className="text-muted small mt-3 mb-0">This student has not claimed any DSA tasks yet.</p>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead className="table-light text-muted small">
                  <tr>
                    <th className="fw-medium ps-4 py-3 border-0">Problem</th>
                    <th className="fw-medium py-3 border-0">Topic</th>
                    <th className="fw-medium py-3 border-0">Status</th>
                    <th className="fw-medium py-3 border-0" style={{ width: '20%' }}>Progress</th>
                    <th className="fw-medium py-3 border-0">Dates (Assigned / Started / Completed)</th>
                    <th className="fw-medium pe-4 py-3 border-0 text-end">LinkedIn</th>
                  </tr>
                </thead>
                <tbody className="border-top-0">
                  {userTasks.map((t) => (
                    <tr key={t.id}>
                      <td className="ps-4 py-3">
                        <div className="fw-medium">{t.problem?.title || 'Unknown Problem'}</div>
                        <div className="small text-muted">{t.problem?.difficulty}</div>
                      </td>
                      <td>
                        <span className="badge bg-secondary bg-opacity-10 text-secondary border">{t.problem?.topic}</span>
                      </td>
                      <td><StatusBadge status={t.status === 'UNCOMPLETED' ? 'Not Started' : t.status === 'ONGOING' ? 'Ongoing' : 'Completed'} /></td>
                      <td><ProgressBar progress={t.progress || 0} size="sm" /></td>
                      <td>
                        <div className="small text-muted" style={{ fontSize: '11px' }}>
                          <div>A: {t.created_at ? new Date(t.created_at).toLocaleDateString() : '-'}</div>
                          <div>S: {t.started_at ? new Date(t.started_at).toLocaleDateString() : '-'}</div>
                          {t.completed_at && <div>C: {new Date(t.completed_at).toLocaleDateString()}</div>}
                        </div>
                      </td>
                      <td className="pe-4 text-end">
                        {t.linkedin_url && t.linkedin_url.startsWith('http') ? (
                          <a href={t.linkedin_url} target="_blank" rel="noreferrer" className="btn btn-sm btn-light text-primary rounded-circle" title="View LinkedIn Submission">
                            <i className="bi bi-linkedin"></i>
                          </a>
                        ) : (
                          <span className="text-muted small">-</span>
                        )}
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

export default UserDetails;
