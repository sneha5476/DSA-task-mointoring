import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import StatusBadge from '../../components/ui/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { useAuth } from '../../hooks/useAuth';
import { supabase } from '../../services/supabaseClient';

const Ongoing = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [tasks, setTasks] = useState([]);

  useEffect(() => {
    const fetchOngoingTasks = async () => {
      if (!user) return;
      setLoading(true);

      try {
        const { data, error } = await supabase
          .from('task_assignments')
          .select(`
            id,
            status,
            progress,
            started_at,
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
          .eq('status', 'ONGOING')
          .order('created_at', { ascending: false });

        if (error) console.error('Error fetching ongoing tasks:', error.message);
        setTasks(data || []);
      } catch (err) {
        console.error('Unexpected error loading ongoing tasks:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchOngoingTasks();
  }, [user]);

  if (loading) {
    return <LoadingSpinner message="Loading ongoing DSA tasks..." />;
  }

  return (
    <div>
      <div className="mb-4">
        <h3 className="fw-bold mb-1">Ongoing Tasks</h3>
        <p className="text-muted mb-0">DSA problems you are currently solving.</p>
      </div>

      <div className="card border-0 shadow-sm">
        <div className="card-body p-0">
          {tasks.length === 0 ? (
            <div className="text-center py-5">
              <i className="bi bi-play-circle display-4 text-muted"></i>
              <h5 className="fw-bold mt-3">No Ongoing Tasks</h5>
              <p className="text-muted mb-4">Start solving a claimed problem to see it here.</p>
              <Link to="/uncompleted" className="btn btn-primary">View Uncompleted Tasks</Link>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead className="table-light text-muted small">
                  <tr>
                    <th className="fw-medium ps-4 py-3 border-0">DSA Problem</th>
                    <th className="fw-medium py-3 border-0">Topic</th>
                    <th className="fw-medium py-3 border-0">Difficulty</th>
                    <th className="fw-medium py-3 border-0">Dates</th>
                    <th className="fw-medium py-3 border-0">Status</th>
                    <th className="fw-medium pe-4 py-3 border-0 text-end">Action</th>
                  </tr>
                </thead>
                <tbody className="border-top-0">
                  {tasks.map((task) => {
                    const diff = task.problem?.difficulty;
                    const diffColor = diff === 'HARD' ? 'danger' : diff === 'MEDIUM' ? 'warning' : 'success';
                    const diffLabel = diff ? diff.charAt(0) + diff.slice(1).toLowerCase() : '';
                    return (
                      <tr key={task.id}>
                        <td className="ps-4 py-3">
                          <div className="fw-medium">{task.problem?.title}</div>
                        </td>
                        <td>
                          <span className="badge bg-secondary bg-opacity-10 text-secondary border">{task.problem?.topic}</span>
                        </td>
                        <td>
                          <span className={`badge bg-${diffColor} bg-opacity-10 text-${diffColor} border-0 text-capitalize`}>
                            {diffLabel}
                          </span>
                        </td>
                        <td>
                          <div className="small"><span className="text-muted">Started:</span> {task.started_at ? new Date(task.started_at).toLocaleDateString() : '-'}</div>
                          <div className="small text-danger"><span className="text-muted">Due:</span> {task.problem?.due_date ? new Date(task.problem.due_date).toLocaleDateString() : '-'}</div>
                        </td>
                        <td><StatusBadge status="Ongoing" /></td>
                        <td className="pe-4 text-end">
                          <Link to={`/tasks/${task.id}`} className="btn btn-sm btn-outline-primary fw-medium px-3">View Task</Link>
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
  );
};

export default Ongoing;
