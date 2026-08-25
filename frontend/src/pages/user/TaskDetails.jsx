import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import StatusBadge from '../../components/ui/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { useAuth } from '../../hooks/useAuth';
import { useNotifications } from '../../hooks/useNotifications';
import { supabase } from '../../services/supabaseClient';

const TaskDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const { addNotification } = useNotifications();

  const [loading, setLoading] = useState(true);
  const [task, setTask] = useState(null);

  // Editable Form State
  const [linkedinUrl, setLinkedinUrl] = useState('');
  const [linkedinError, setLinkedinError] = useState('');
  const [saving, setSaving] = useState(false);
  const [isEditingUrl, setIsEditingUrl] = useState(false);

  const fetchTaskDetails = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('task_assignments')
        .select(`
          *,
          problem:problems (*)
        `)
        .eq('id', id)
        .single();

      if (error) {
        console.error('Error fetching task details:', error.message);
        setTask(null);
      } else {
        setTask(data);
        setLinkedinUrl(data.linkedin_url || '');

        // Update viewed_at timestamp if not viewed before
        if (!data.viewed_at) {
          await supabase
            .from('task_assignments')
            .update({ viewed_at: new Date().toISOString() })
            .eq('id', id);
        }
      }
    } catch (err) {
      console.error('Unexpected error loading task details:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (id) fetchTaskDetails();
  }, [id]);

  const validateLinkedinUrl = (url) => {
    const linkedinRegex = /^https:\/\/(www\.)?linkedin\.com\/.+/;
    return linkedinRegex.test(url);
  };

  const handleStartTask = async () => {
    setSaving(true);
    try {
      const { data, error } = await supabase
        .from('task_assignments')
        .update({
          status: 'ONGOING',
          started_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq('id', id)
        .select(`*, problem:problems (*)`)
        .single();

      if (error) alert('Failed to start task: ' + error.message);
      else if (data) setTask(data);
    } catch (err) {
      alert('Error starting task: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleCompleteTask = async (e) => {
    e.preventDefault();
    setLinkedinError('');

    if (!linkedinUrl || !validateLinkedinUrl(linkedinUrl)) {
      setLinkedinError('Please enter a valid LinkedIn post URL (https://www.linkedin.com/...)');
      return;
    }

    setSaving(true);
    try {
      const { data, error } = await supabase
        .from('task_assignments')
        .update({
          status: 'COMPLETED',
          progress: 100,
          completed_at: new Date().toISOString(),
          linkedin_url: linkedinUrl,
          updated_at: new Date().toISOString(),
        })
        .eq('id', id)
        .select(`*, problem:problems (*)`)
        .single();

      if (error) {
        alert('Failed to complete task: ' + error.message);
      } else if (data) {
        setTask(data);

        // Notify Admin that user completed their work and submitted LinkedIn URL
        const studentName = profile?.name || user?.email?.split('@')[0] || 'A student';
        const probTitle = data.problem?.title || 'a DSA task';
        await addNotification({
          recipient_role: 'ADMIN',
          title: 'Work Completed by Student',
          message: `${studentName} completed "${probTitle}" and submitted their LinkedIn URL.`,
          type: 'WORK_COMPLETED',
          link: '/admin/monitoring'
        });

        alert('Congratulations! Task marked as COMPLETED.');
        navigate('/completed');
      }
    } catch (err) {
      alert('Error completing task: ' + err.message);
    } finally {
      setSaving(false);
    }
  };


  const handleUpdateUrl = async (e) => {
    e.preventDefault();
    setLinkedinError('');

    if (!linkedinUrl || !validateLinkedinUrl(linkedinUrl)) {
      setLinkedinError('Please enter a valid LinkedIn post URL (https://www.linkedin.com/...)');
      return;
    }

    setSaving(true);
    try {
      const { data, error } = await supabase
        .from('task_assignments')
        .update({
          linkedin_url: linkedinUrl,
          updated_at: new Date().toISOString(),
        })
        .eq('id', id)
        .select(`*, problem:problems (*)`)
        .single();

      if (error) {
        alert('Failed to update URL: ' + error.message);
      } else if (data) {
        setTask(data);
        setIsEditingUrl(false);
        alert('LinkedIn URL updated successfully!');
      }
    } catch (err) {
      alert('Error updating URL: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveUrl = async () => {
    if (!window.confirm('Entered wrong URL? Removing the URL will reset task status to Ongoing so you can resubmit the correct URL.')) {
      return;
    }
    setSaving(true);
    try {
      const { data, error } = await supabase
        .from('task_assignments')
        .update({
          linkedin_url: null,
          status: 'ONGOING',
          progress: 0,
          completed_at: null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', id)
        .select(`*, problem:problems (*)`)
        .single();

      if (error) {
        alert('Failed to remove URL: ' + error.message);
      } else if (data) {
        setTask(data);
        setLinkedinUrl('');
        setIsEditingUrl(false);
        alert('Wrong URL removed! Task has been reset to Ongoing for resubmission.');
      }
    } catch (err) {
      alert('Error removing URL: ' + err.message);
    } finally {
      setSaving(false);
    }
  };


  if (loading) {
    return <LoadingSpinner message="Loading DSA task details..." />;
  }

  if (!task) {
    return (
      <div className="card border-0 shadow-sm text-center py-5">
        <div className="card-body">
          <i className="bi bi-exclamation-triangle display-4 text-warning"></i>
          <h5 className="fw-bold mt-3">Task Not Found</h5>
          <p className="text-muted">The task assignment you are looking for does not exist.</p>
          <Link to="/my-tasks" className="btn btn-primary">Back to My Tasks</Link>
        </div>
      </div>
    );
  }

  const problem = task.problem || {};
  const diffColor = problem.difficulty === 'HARD' ? 'danger' : problem.difficulty === 'MEDIUM' ? 'warning' : 'success';

  return (
    <div>
      <div className="mb-4">
        <Link to="/my-tasks" className="text-decoration-none small text-muted d-inline-flex align-items-center gap-1 mb-2">
          <i className="bi bi-arrow-left"></i> Back to My Tasks
        </Link>
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-3">
          <h3 className="fw-bold mb-0">{problem.title}</h3>
          <div className="d-flex align-items-center gap-2">
            <StatusBadge status={task.status === 'UNCOMPLETED' ? 'Not Started' : task.status === 'ONGOING' ? 'Ongoing' : 'Completed'} />
            <span className={`badge bg-${diffColor} bg-opacity-10 text-${diffColor} border-0 text-capitalize`}>
              {problem.difficulty ? problem.difficulty.charAt(0) + problem.difficulty.slice(1).toLowerCase() : ''}
            </span>
          </div>
        </div>
      </div>

      <div className="row g-4">
        {/* Main Details */}
        <div className="col-lg-8">
          <div className="card border-0 shadow-sm mb-4">
            <div className="card-body p-4">
              <h5 className="fw-bold mb-3">Problem Statement</h5>
              <p className="text-secondary mb-4" style={{ whiteSpace: 'pre-line' }}>{problem.description}</p>
              
              <div className="row g-3 border-top pt-3 text-muted small">
                <div className="col-6 col-sm-3">
                  <span className="d-block text-muted">Topic</span>
                  <span className="fw-semibold text-dark">{problem.topic}</span>
                </div>
                <div className="col-6 col-sm-3">
                  <span className="d-block text-muted">Difficulty</span>
                  <span className={`fw-semibold text-${diffColor}`}>{problem.difficulty}</span>
                </div>
                <div className="col-6 col-sm-3">
                  <span className="d-block text-muted">Assigned Date</span>
                  <span className="fw-semibold text-dark">{task.assigned_at ? new Date(task.assigned_at).toLocaleDateString() : '-'}</span>
                </div>
                <div className="col-6 col-sm-3">
                  <span className="d-block text-muted">Due Date</span>
                  <span className="fw-semibold text-danger">{problem.due_date ? new Date(problem.due_date).toLocaleDateString() : '-'}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Action & Progress Box */}
          <div className="card border-0 shadow-sm">
            <div className="card-body p-4">
              <h5 className="fw-bold mb-4">Task Progress</h5>

              {task.status === 'UNCOMPLETED' && (
                <div className="alert alert-light border d-flex align-items-center justify-content-between p-3 rounded-3 mb-0">
                  <div>
                    <h6 className="fw-bold mb-1">Task Not Started</h6>
                    <p className="text-muted small mb-0">Click the button to change status to Ongoing and start solving.</p>
                  </div>
                  <button className="btn btn-primary px-4 fw-medium" onClick={handleStartTask} disabled={saving}>
                    {saving ? 'Starting...' : 'Start Task'}
                  </button>
                </div>
              )}

              {task.status === 'ONGOING' && (
                <div>
                  <p className="text-muted small mb-0">
                    <i className="bi bi-info-circle me-1"></i>
                    To complete this task, please submit your LinkedIn post URL using the form on the right.
                  </p>
                </div>
              )}

              {task.status === 'COMPLETED' && (
                <div className="alert alert-success bg-opacity-10 border-success border-opacity-25 p-3 rounded-3 mb-0">
                  <div className="d-flex align-items-center justify-content-between mb-2">
                    <div className="d-flex align-items-center gap-2">
                      <i className="bi bi-check-circle-fill text-success fs-5"></i>
                      <h6 className="fw-bold text-success mb-0">Task Completed!</h6>
                    </div>
                    <button
                      className="btn btn-sm btn-outline-danger d-inline-flex align-items-center gap-1"
                      onClick={handleRemoveUrl}
                      disabled={saving}
                      title="Remove wrong URL and reset task to Ongoing"
                    >
                      <i className="bi bi-trash"></i> Remove URL
                    </button>
                  </div>
                  <p className="text-secondary small mb-2">
                    Completed on: {task.completed_at ? new Date(task.completed_at).toLocaleDateString() : '-'}
                  </p>
                  {task.linkedin_url && (
                    <div className="small bg-white p-2 rounded border mt-2 d-flex align-items-center justify-content-between flex-wrap gap-2">
                      <div className="text-truncate" style={{ maxWidth: '75%' }}>
                        <span className="fw-medium text-dark">LinkedIn Submission: </span>
                        <a href={task.linkedin_url} target="_blank" rel="noreferrer" className="text-primary text-decoration-underline ms-1">
                          {task.linkedin_url}
                        </a>
                      </div>
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-secondary py-0 px-2"
                        onClick={() => setIsEditingUrl(true)}
                        style={{ fontSize: '12px' }}
                      >
                        <i className="bi bi-pencil me-1"></i>Edit
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Complete Task Sidebar Form */}
        <div className="col-lg-4">
          <div className="card border-0 shadow-sm h-100">
            <div className="card-header bg-white border-bottom-0 pt-4 pb-0">
              <h5 className="fw-bold mb-0">Complete & Submit</h5>
            </div>
            <div className="card-body">
              {task.status === 'COMPLETED' ? (
                isEditingUrl ? (
                  <form onSubmit={handleUpdateUrl}>
                    <div className="d-flex align-items-center justify-content-between mb-3">
                      <h6 className="fw-bold mb-0">Correct LinkedIn URL</h6>
                      <button type="button" className="btn-close" onClick={() => setIsEditingUrl(false)}></button>
                    </div>
                    <p className="text-muted small mb-3">
                      Provided a wrong link? Enter your correct LinkedIn submission post URL below.
                    </p>
                    <div className="mb-3">
                      <label className="form-label fw-medium small">LinkedIn Post URL</label>
                      <input
                        type="text"
                        className={`form-control ${linkedinError ? 'is-invalid' : ''}`}
                        placeholder="https://www.linkedin.com/posts/..."
                        value={linkedinUrl}
                        onChange={(e) => {
                          setLinkedinUrl(e.target.value);
                          setLinkedinError('');
                        }}
                        required
                      />
                      {linkedinError && <div className="invalid-feedback">{linkedinError}</div>}
                    </div>
                    <div className="d-grid gap-2">
                      <button type="submit" className="btn btn-primary fw-medium" disabled={saving}>
                        {saving ? 'Saving...' : 'Save Corrected URL'}
                      </button>
                      <button type="button" className="btn btn-outline-danger fw-medium" onClick={handleRemoveUrl} disabled={saving}>
                        <i className="bi bi-trash me-1"></i> Remove URL & Reset Status
                      </button>
                      <button type="button" className="btn btn-link text-muted btn-sm" onClick={() => setIsEditingUrl(false)}>
                        Cancel
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="text-center py-3">
                    <i className="bi bi-patch-check-fill text-success display-4 mb-3 d-block"></i>
                    <h6 className="fw-bold">Task Completed</h6>
                    <p className="text-muted small mb-3">This task has been submitted and marked as complete.</p>
                    <div className="d-flex justify-content-center gap-2">
                      <button className="btn btn-sm btn-outline-primary fw-medium" onClick={() => setIsEditingUrl(true)}>
                        <i className="bi bi-pencil me-1"></i> Edit URL
                      </button>
                      <button className="btn btn-sm btn-outline-danger fw-medium" onClick={handleRemoveUrl} disabled={saving}>
                        <i className="bi bi-trash me-1"></i> Remove URL
                      </button>
                    </div>
                  </div>
                )
              ) : (

                <form onSubmit={handleCompleteTask}>
                  <p className="text-muted small mb-3">
                    When you finish solving this DSA problem, paste your LinkedIn post URL below to submit.
                  </p>

                  <div className="mb-3">
                    <label className="form-label fw-medium small">LinkedIn Post URL</label>
                    <input
                      type="text"
                      className={`form-control ${linkedinError ? 'is-invalid' : ''}`}
                      placeholder="https://www.linkedin.com/posts/..."
                      value={linkedinUrl}
                      onChange={(e) => {
                        setLinkedinUrl(e.target.value);
                        setLinkedinError('');
                      }}
                      required
                    />
                    {linkedinError && <div className="invalid-feedback">{linkedinError}</div>}
                  </div>

                  <button
                    type="submit"
                    className="btn btn-success w-100 fw-medium"
                    disabled={saving}
                  >
                    {saving ? 'Submitting...' : 'Complete Task (100%)'}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TaskDetails;
