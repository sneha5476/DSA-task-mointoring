import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import StatusBadge from '../../components/ui/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { useAuth } from '../../hooks/useAuth';
import { supabase } from '../../services/supabaseClient';

const MyTasks = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [tasks, setTasks] = useState([]);

  useEffect(() => {
    const fetchMyTasks = async () => {
      if (!user) return;
      setLoading(true);

      try {
        const { data, error } = await supabase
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
              description,
              due_date
            )
          `)
          .eq('user_id', user.id)
          .order('created_at', { ascending: false });

        if (error) console.error('Error fetching my tasks:', error.message);
        setTasks(data || []);
      } catch (err) {
        console.error('Unexpected error loading tasks:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchMyTasks();
  }, [user]);

  const diffColor = (d) => (d === 'HARD' ? 'danger' : d === 'MEDIUM' ? 'warning' : 'success');
  const diffLabel = (d) => (d ? d.charAt(0) + d.slice(1).toLowerCase() : '');

  if (loading) {
    return <LoadingSpinner message="Loading your claimed tasks..." />;
  }

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h3 className="fw-bold mb-1">My Tasks</h3>
          <p className="text-muted mb-0">Manage all your claimed DSA problems.</p>
        </div>
        <Link to="/problems" className="btn btn-primary">
          <i className="bi bi-plus-lg me-2"></i>Claim a Problem
        </Link>
      </div>

      {tasks.length === 0 ? (
        <div className="card border-0 shadow-sm">
          <div className="card-body text-center py-5">
            <i className="bi bi-person-workspace display-4 text-muted"></i>
            <h5 className="fw-bold mt-3">No Tasks Yet</h5>
            <p className="text-muted mb-4">You haven't claimed any DSA problems yet. Browse available problems and start solving!</p>
            <Link to="/problems" className="btn btn-primary">Browse Available Problems</Link>
          </div>
        </div>
      ) : (
        <div className="row g-4">
          {tasks.map((task) => (
            <div className="col-md-6 col-xl-4" key={task.id}>
              <div className="card border-0 shadow-sm h-100">
                <div className="card-body d-flex flex-column">
                  <div className="d-flex justify-content-between align-items-start mb-3">
                    <StatusBadge status={task.status === 'UNCOMPLETED' ? 'Not Started' : task.status === 'ONGOING' ? 'Ongoing' : 'Completed'} />
                    <span className={`badge bg-${diffColor(task.problem?.difficulty)} bg-opacity-10 text-${diffColor(task.problem?.difficulty)} border-0`}>
                      {diffLabel(task.problem?.difficulty)}
                    </span>
                  </div>

                  <h5 className="card-title fw-bold">{task.problem?.title}</h5>
                  <p className="card-text text-muted small flex-grow-1" style={{ overflow: 'hidden', textOverflow: 'ellipsis', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>
                    {task.problem?.description}
                  </p>

                  <div className="mb-1 mt-auto">
                    <span className="badge bg-secondary bg-opacity-10 text-secondary border mb-2">{task.problem?.topic}</span>
                  </div>

                  <div className="d-flex justify-content-between align-items-center mt-3 pt-3 border-top">
                    <div className="text-muted small" style={{ fontSize: '11px' }}>
                      <i className="bi bi-calendar-x me-1"></i>
                      Due: {task.problem?.due_date ? new Date(task.problem.due_date).toLocaleDateString() : '-'}
                    </div>
                    <Link to={`/tasks/${task.id}`} className="btn btn-sm btn-primary">View Task</Link>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default MyTasks;
