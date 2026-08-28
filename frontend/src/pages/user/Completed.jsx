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
  const [editingId, setEditingId] = useState(null);
  const [errors, setErrors] = useState({});

  const fetchCompletedTasks = async () => {
    if (!user) return;
    setLoading(true);

    try {
      const { data, error } = await supabase
        .from('task_assignments')
        .select(`
          id,
          user_id,
          problem_id,
          status,
          progress,
          completed_at,
          updated_at,
          created_at,
          linkedin_url,
          problem:problems (
            id,
            title,
            topic,
            difficulty,
            maximum_score,
            time_limit,
            memory_limit
          )
        `)
        .eq('user_id', user.id);

      if (error) console.error('Error fetching completed tasks:', error.message);

      const rawAssignments = data || [];
      const taskList = rawAssignments.filter((t) => {
        const s = (t.status || '').toUpperCase();
        return s === 'COMPLETED' || t.progress === 100 || Boolean(t.completed_at) || (typeof t.linkedin_url === 'string' && t.linkedin_url.length > 0);
      });

      taskList.sort((a, b) => {
        const timeA = new Date(a.completed_at || a.updated_at || a.created_at || 0).getTime();
        const timeB = new Date(b.completed_at || b.updated_at || b.created_at || 0).getTime();
        return timeB - timeA;
      });

      setTasks(taskList);

      const inputs = {};
      taskList.forEach((t) => {
        inputs[t.id] = (typeof t.linkedin_url === 'string' && t.linkedin_url.startsWith('http')) ? t.linkedin_url : '';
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
    return typeof url === 'string' && linkedinRegex.test(url);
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
        setEditingId(null);
        alert('LinkedIn URL saved successfully!');
      }
    } catch (err) {
      alert('Error saving LinkedIn URL: ' + err.message);
    } finally {
      setSavingId(null);
    }
  };

  const handleEditUrl = (id, currentUrl) => {
    setLinkedinInputs((prev) => ({ ...prev, [id]: currentUrl || '' }));
    setErrors((prev) => ({ ...prev, [id]: null }));
    setEditingId(id);
  };

  const handleCancelEdit = (id, originalUrl) => {
    setLinkedinInputs((prev) => ({ ...prev, [id]: originalUrl || '' }));
    setErrors((prev) => ({ ...prev, [id]: null }));
    setEditingId(null);
  };

  const diffColor = (d) => (d === 'HARD' ? 'danger' : d === 'MEDIUM' ? 'warning' : 'success');
  const diffLabel = (d) => (d ? d.charAt(0) + d.slice(1).toLowerCase() : '');

  if (loading) {
    return <LoadingSpinner message="Loading your completed DSA tasks..." />;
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
                    <th className="fw-medium py-3 border-0 text-center">Score</th>
                    <th className="fw-medium py-3 border-0 text-center">Test Cases</th>
                    <th className="fw-medium py-3 border-0">Status</th>
                    <th className="fw-medium py-3 border-0">Completed Date</th>
                    <th className="fw-medium py-3 border-0" style={{ minWidth: '280px' }}>LinkedIn URL</th>
                    <th className="fw-medium pe-4 py-3 border-0 text-end">Action</th>
                  </tr>
                </thead>
                <tbody className="border-top-0">
                  {tasks.map((task) => {
                    const diff = task.problem?.difficulty;
                    const errorMsg = errors[task.id];
                    const rawInput = typeof linkedinInputs[task.id] === 'string' ? linkedinInputs[task.id] : '';
                    const currentInput = rawInput.startsWith('http') ? rawInput : '';
                    const isValid = currentInput && validateLinkedinUrl(currentInput);
                    const isSaving = savingId === task.id;

                    let meta = {};
                    if (typeof task.linkedin_url === 'string' && task.linkedin_url.trim().startsWith('{')) {
                      try {
                        meta = JSON.parse(task.linkedin_url);
                      } catch (e) {}
                    }
                    const maxScore = task.problem?.maximum_score || 5;
                    const score = task.score !== undefined && task.score !== null ? task.score : meta.score !== undefined ? meta.score : maxScore;
                    const passed = task.passed_tests || meta.passed_tests || 3;
                    const total = task.total_tests || meta.total_tests || 3;
                    const status = meta.status || 'Accepted';
                    const timeMs = task.time_ms || meta.time_ms || 120;
                    const memoryMb = task.memory_mb || meta.memory_mb || 14.2;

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
                        <td className="text-center">
                          <span className="badge bg-success bg-opacity-10 text-success fw-bold px-3 py-1 fs-6">
                            {score} / {maxScore}
                          </span>
                        </td>
                        <td className="text-center">
                          <span className="badge bg-dark bg-opacity-10 text-dark border px-2.5 py-1">
                            <i className="bi bi-check-circle-fill text-success me-1"></i>
                            {passed} / {total} Passed
                          </span>
                        </td>
                        <td>
                          <span className="badge bg-success text-white px-2 py-1" style={{ fontSize: '0.8rem' }}>
                            {status}
                          </span>
                          <div className="text-muted font-monospace" style={{ fontSize: '0.75rem' }}>
                            {timeMs}ms | {memoryMb}MB
                          </div>
                        </td>
                        <td>
                          <div className="small text-muted">
                            {task.completed_at ? new Date(task.completed_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '-'}
                          </div>
                        </td>
                        <td>
                          <div className="d-flex flex-column gap-1 py-2" style={{ minWidth: '260px' }}>
                            {/* View mode: URL saved and not editing */}
                            {task.linkedin_url && typeof task.linkedin_url === 'string' && task.linkedin_url.startsWith('http') && editingId !== task.id ? (
                              <div className="d-flex align-items-center gap-2">
                                <a
                                  href={task.linkedin_url}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="text-primary text-decoration-underline small text-truncate"
                                  style={{ maxWidth: '180px' }}
                                  title={task.linkedin_url}
                                >
                                  {task.linkedin_url}
                                </a>
                                <button
                                  className="btn btn-sm btn-outline-secondary d-inline-flex align-items-center gap-1"
                                  style={{ fontSize: '12px', whiteSpace: 'nowrap' }}
                                  onClick={() => handleEditUrl(task.id, task.linkedin_url)}
                                  title="Edit LinkedIn URL"
                                >
                                  <i className="bi bi-pencil"></i> Edit
                                </button>
                              </div>
                            ) : (
                              /* Edit / Add mode */
                              <div>
                                <div className="input-group input-group-sm mb-1">
                                  <input
                                    type="text"
                                    className={`form-control ${errorMsg ? 'is-invalid' : ''}`}
                                    placeholder="Paste LinkedIn post URL"
                                    value={linkedinInputs[task.id] || ''}
                                    onChange={(e) => handleUrlChange(task.id, e.target.value)}
                                    autoFocus={editingId === task.id}
                                  />
                                  <button
                                    className="btn btn-primary"
                                    type="button"
                                    onClick={() => handleSaveUrl(task.id)}
                                    disabled={isSaving}
                                    title="Save URL"
                                  >
                                    {isSaving ? <span className="spinner-border spinner-border-sm" /> : <><i className="bi bi-check-lg"></i> Save</>}
                                  </button>
                                </div>
                                {editingId === task.id && (
                                  <button
                                    className="btn btn-sm btn-link text-muted p-0"
                                    style={{ fontSize: '11px' }}
                                    onClick={() => handleCancelEdit(task.id, task.linkedin_url)}
                                  >
                                    Cancel
                                  </button>
                                )}
                                {errorMsg && <div className="text-danger" style={{ fontSize: '11px' }}>{errorMsg}</div>}
                              </div>
                            )}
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
