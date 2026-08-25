import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import StatusBadge from '../../components/ui/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { useAuth } from '../../hooks/useAuth';
import { supabase } from '../../services/supabaseClient';

const Completed = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [tasks, setTasks] = useState([]);
  const [linkedinInputs, setLinkedinInputs] = useState({});
  const [savingId, setSavingId] = useState(null);
  const [errors, setErrors] = useState({});

  const fetchCompletedTasks = async () => {
    if (!user) return;
    setLoading(true);

    try {
      const { data, error } = await supabase
        .from('task_assignments')
        .select(`
          id,
          status,
          progress,
          completed_at,
          linkedin_url,
          problem:problems (
            id,
            title,
            topic,
            difficulty
          )
        `)
        .eq('user_id', user.id)
        .eq('status', 'COMPLETED')
        .order('completed_at', { ascending: false });

      if (error) console.error('Error fetching completed tasks:', error.message);

      const taskList = data || [];
      setTasks(taskList);

      const inputs = {};
      taskList.forEach((t) => {
        inputs[t.id] = t.linkedin_url || '';
      });
      setLinkedinInputs(inputs);
    } catch (err) {
      console.error('Unexpected error loading completed tasks:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCompletedTasks();
  }, [user]);

  const validateLinkedinUrl = (url) => {
    const linkedinRegex = /^https:\/\/(www\.)?linkedin\.com\/.+/;
    return linkedinRegex.test(url);
  };

  const handleUrlChange = (id, newUrl) => {
    setLinkedinInputs((prev) => ({ ...prev, [id]: newUrl }));

    if (newUrl && !validateLinkedinUrl(newUrl)) {
      setErrors((prev) => ({
        ...prev,
        [id]: 'Invalid LinkedIn URL. Must start with https://www.linkedin.com/',
      }));
    } else {
      setErrors((prev) => ({ ...prev, [id]: null }));
    }
  };

  const handleSaveUrl = async (id) => {
    const url = linkedinInputs[id];
    if (!url || !validateLinkedinUrl(url)) {
      setErrors((prev) => ({
        ...prev,
        [id]: 'Please provide a valid LinkedIn post URL (https://www.linkedin.com/...)',
      }));
      return;
    }

    setSavingId(id);
    setErrors((prev) => ({ ...prev, [id]: null }));

    try {
      const { error } = await supabase
        .from('task_assignments')
        .update({ linkedin_url: url, updated_at: new Date().toISOString() })
        .eq('id', id);

      if (error) {
        alert('Failed to update LinkedIn URL: ' + error.message);
      } else {
        setTasks((prev) =>
          prev.map((t) => (t.id === id ? { ...t, linkedin_url: url } : t))
        );
        alert('LinkedIn URL updated successfully!');
      }
    } catch (err) {
      alert('Error updating LinkedIn URL: ' + err.message);
    } finally {
      setSavingId(null);
    }
  };

  const handleRemoveUrl = async (id) => {
    if (!window.confirm('Entered wrong URL? Removing the URL will move this task back to Ongoing tasks so you can resubmit the correct URL.')) {
      return;
    }

    setSavingId(id);
    try {
      const { error } = await supabase
        .from('task_assignments')
        .update({
          linkedin_url: null,
          status: 'ONGOING',
          progress: 0,
          completed_at: null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', id);

      if (error) {
        alert('Failed to remove URL: ' + error.message);
      } else {
        setTasks((prev) => prev.filter((t) => t.id !== id));
        alert('Wrong URL removed! Task moved back to Ongoing tasks.');
      }
    } catch (err) {
      alert('Error removing URL: ' + err.message);
    } finally {
      setSavingId(null);
    }
  };

  const diffColor = (d) => (d === 'HARD' ? 'danger' : d === 'MEDIUM' ? 'warning' : 'success');
  const diffLabel = (d) => (d ? d.charAt(0) + d.slice(1).toLowerCase() : '');

  if (loading) {
    return <LoadingSpinner message="Loading completed DSA tasks..." />;
  }

  return (
    <div>
      <div className="mb-4">
        <h3 className="fw-bold mb-1">Completed Tasks</h3>
        <p className="text-muted mb-0">History of your successfully finished DSA problems.</p>
      </div>

      <div className="card border-0 shadow-sm">
        <div className="card-body p-0">
          {tasks.length === 0 ? (
            <div className="text-center py-5">
              <i className="bi bi-check2-circle display-4 text-success"></i>
              <h5 className="fw-bold mt-3">No Completed Tasks Yet</h5>
              <p className="text-muted mb-4">Complete claimed DSA problems to see them listed here.</p>
              <Link to="/ongoing" className="btn btn-primary">View Ongoing Tasks</Link>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead className="table-light text-muted small">
                  <tr>
                    <th className="fw-medium ps-4 py-3 border-0">DSA Problem</th>
                    <th className="fw-medium py-3 border-0">Topic</th>
                    <th className="fw-medium py-3 border-0">Difficulty</th>
                    <th className="fw-medium py-3 border-0">Completed Date</th>
                    <th className="fw-medium py-3 border-0" style={{ minWidth: '340px' }}>LinkedIn URL</th>
                    <th className="fw-medium pe-4 py-3 border-0 text-end">Action</th>
                  </tr>
                </thead>
                <tbody className="border-top-0">
                  {tasks.map((task) => {
                    const diff = task.problem?.difficulty;
                    const errorMsg = errors[task.id];
                    const currentInput = linkedinInputs[task.id] ?? '';
                    const isValid = currentInput && validateLinkedinUrl(currentInput);
                    const isSaving = savingId === task.id;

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
                          <div className="small text-muted">
                            {task.completed_at ? new Date(task.completed_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '-'}
                          </div>
                        </td>
                        <td>
                          <div className="d-flex flex-column gap-1 py-1">
                            <div className="input-group input-group-sm">
                              <input
                                type="text"
                                className={`form-control ${errorMsg ? 'is-invalid' : isValid ? 'is-valid' : ''}`}
                                placeholder="Paste LinkedIn post URL"
                                value={currentInput}
                                onChange={(e) => handleUrlChange(task.id, e.target.value)}
                              />
                              <button
                                className="btn btn-outline-secondary"
                                type="button"
                                onClick={() => handleSaveUrl(task.id)}
                                disabled={isSaving}
                                title="Save / Update URL"
                              >
                                {isSaving ? '...' : 'Save'}
                              </button>
                              <button
                                className="btn btn-outline-danger"
                                type="button"
                                onClick={() => handleRemoveUrl(task.id)}
                                disabled={isSaving}
                                title="Remove wrong URL and move to Ongoing"
                              >
                                <i className="bi bi-trash"></i> Remove
                              </button>
                            </div>
                            {errorMsg && <div className="text-danger small" style={{ fontSize: '11px' }}>{errorMsg}</div>}
                          </div>
                        </td>

                        <td className="pe-4 text-end">
                          <Link to={`/tasks/${task.id}`} className="btn btn-sm btn-outline-secondary fw-medium px-3">
                            View Details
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

export default Completed;
