import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import StatusBadge from '../../components/ui/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { useAuth } from '../../hooks/useAuth';
import { supabase } from '../../services/supabaseClient';

const Uncompleted = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [tasks, setTasks] = useState([]);

  useEffect(() => {
    const fetchUncompletedTasks = async () => {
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
              due_date
            )
          `)
          .eq('user_id', user.id)
          .eq('status', 'UNCOMPLETED')
          .order('created_at', { ascending: false });

        if (error) console.error('Error fetching uncompleted tasks:', error.message);
        setTasks(data || []);
      } catch (err) {
        console.error('Unexpected error loading uncompleted tasks:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchUncompletedTasks();
  }, [user]);

  const diffColor = (d) => (d === 'HARD' ? 'danger' : d === 'MEDIUM' ? 'warning' : 'success');
  const diffLabel = (d) => (d ? d.charAt(0) + d.slice(1).toLowerCase() : '');

  if (loading) {
    return <LoadingSpinner message="Loading uncompleted tasks..." />;
  }

  return (
    <div>
      <div className="mb-4">
        <h3 className="fw-bold mb-1">Uncompleted Tasks</h3>
        <p className="text-muted mb-0">DSA problems you have claimed but not yet started.</p>
      </div>

      <div className="card border-0 shadow-sm">
        <div className="card-body p-0">
          {tasks.length === 0 ? (
            <div className="text-center py-5">
              <i className="bi bi-clock-history display-4 text-muted"></i>
              <h5 className="fw-bold mt-3">No Uncompleted Tasks</h5>
              <p className="text-muted mb-4">All your claimed tasks are either ongoing or completed.</p>
              <Link to="/problems" className="btn btn-primary">Browse Available Problems</Link>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead className="table-light text-muted small">
                  <tr>
                    <th className="fw-medium ps-4 py-3 border-0">DSA Problem</th>
                    <th className="fw-medium py-3 border-0">Topic</th>
                    <th className="fw-medium py-3 border-0">Difficulty</th>
                    <th className="fw-medium py-3 border-0">Status</th>
                    <th className="fw-medium pe-4 py-3 border-0 text-end">Action</th>
                  </tr>
                </thead>
                <tbody className="border-top-0">
                  {tasks.map((task) => {
                    const diff = task.problem?.difficulty;
                    return (
                      <tr key={task.id}>
                        <td className="ps-4 py-3">
                          <div className="fw-medium">{task.problem?.title}</div>
                        </td>
                        <td>
                          <span className="badge bg-secondary bg-opacity-10 text-secondary border">{task.problem?.topic}</span>
                        </td>
                        <td>
                          <span className={`badge bg-${diffColor(diff)} bg-opacity-10 text-${diffColor(diff)} border-0 text-capitalize`}>
                            {diffLabel(diff)}
                          </span>
                        </td>
                        <td>
                          <StatusBadge status="Not Started" />
                        </td>
                        <td className="pe-4 text-end">
                          <Link to={`/tasks/${task.id}`} className="btn btn-sm btn-outline-primary fw-medium px-3">
                            Start / View Problem
                          </Link>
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

export default Uncompleted;
