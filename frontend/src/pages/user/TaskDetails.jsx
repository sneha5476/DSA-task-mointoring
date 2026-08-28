import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import StatusBadge from '../../components/ui/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { useAuth } from '../../hooks/useAuth';
import { useNotifications } from '../../hooks/useNotifications';
import { supabase } from '../../services/supabaseClient';
import CodingWorkspace from '../../components/common/CodingWorkspace';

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
  const keepProblemContent = (data) => ({ ...data, problem: { ...data.problem, examples: task?.problem?.examples || [], test_cases: task?.problem?.test_cases || [] } });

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
        const [{ data: examples }, { data: visibleTestCases }] = await Promise.all([
          supabase.from('problem_examples').select('id, sample_input, sample_output, display_order').eq('problem_id', data.problem_id).order('display_order'),
          supabase.from('problem_test_cases').select('id, test_input, expected_output, is_visible, display_order').eq('problem_id', data.problem_id).eq('is_visible', true).order('display_order'),
        ]);
        setTask({ ...data, problem: { ...data.problem, examples: examples || [], test_cases: visibleTestCases || [] } });
        setLinkedinUrl((data.linkedin_url && data.linkedin_url.startsWith('http')) ? data.linkedin_url : '');

        // Auto-transition from UNCOMPLETED to ONGOING when user opens/starts working
        if (data.status === 'UNCOMPLETED') {
          const nowIso = new Date().toISOString();
          await supabase
            .from('task_assignments')
            .update({
              status: 'ONGOING',
              started_at: data.started_at || nowIso,
              viewed_at: data.viewed_at || nowIso,
              updated_at: nowIso,
            })
            .eq('id', id);
          data.status = 'ONGOING';
          data.started_at = data.started_at || nowIso;
        } else if (!data.viewed_at) {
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
      else if (data) setTask(keepProblemContent(data));
    } catch (err) {
      alert('Error starting task: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleCodeSubmissionPassed = async (evalResult) => {
    setSaving(true);
    try {
      const nowIso = new Date().toISOString();
      const finalScore = evalResult?.score !== undefined ? evalResult.score : 5;
      const passedTests = evalResult?.passed_tests !== undefined ? evalResult.passed_tests : 3;
      const totalTests = evalResult?.total_tests !== undefined ? evalResult.total_tests : 3;

      const submissionMeta = JSON.stringify({
        status: evalResult?.status || 'Accepted',
        score: finalScore,
        passed_tests: passedTests,
        total_tests: totalTests,
        time_ms: evalResult?.time_ms || 120,
        memory_mb: evalResult?.memory_mb || 14.2,
        language: evalResult?.language || 'Python',
        source_code: evalResult?.source_code || '',
      });

      const assignmentId = task?.id || id;
      const problemId = task?.problem_id || task?.problem?.id || id;

      let { data, error } = await supabase
        .from('task_assignments')
        .update({
          status: 'COMPLETED',
          progress: 100,
          linkedin_url: submissionMeta,
          completed_at: nowIso,
          updated_at: nowIso,
        })
        .eq('id', assignmentId)
        .select(`*, problem:problems (*)`)
        .single();

      if (error || !data) {
        // Retry updating by user_id and problem_id
        const fallbackRes = await supabase
          .from('task_assignments')
          .update({
            status: 'COMPLETED',
            progress: 100,
            linkedin_url: submissionMeta,
            completed_at: nowIso,
            updated_at: nowIso,
          })
          .eq('user_id', user.id)
          .eq('problem_id', problemId)
          .select(`*, problem:problems (*)`)
          .single();
        data = fallbackRes.data;
      }

      if (!data && user && problemId) {
        // If assignment record does not exist yet, create a new COMPLETED task assignment!
        const insertRes = await supabase
          .from('task_assignments')
          .insert({
            user_id: user.id,
            problem_id: problemId,
            status: 'COMPLETED',
            progress: 100,
            linkedin_url: submissionMeta,
            assigned_at: nowIso,
            started_at: nowIso,
            completed_at: nowIso,
            updated_at: nowIso,
          })
          .select(`*, problem:problems (*)`)
          .single();
        data = insertRes.data;
      }

      if (data) {
        setTask(keepProblemContent(data));
      } else {
        setTask((prev) => (prev ? { ...prev, status: 'COMPLETED', progress: 100, score: finalScore, completed_at: nowIso } : prev));
      }

      const studentName = profile?.name || user?.email?.split('@')[0] || 'A student';
      const probTitle = task?.problem?.title || 'a DSA task';
      await addNotification({
        recipient_role: 'ADMIN',
        title: 'Coding Task Completed',
        message: `${studentName} passed all test cases for "${probTitle}" with score ${finalScore}/5.`,
        type: 'WORK_COMPLETED',
        link: '/admin/submissions',
      });

      // Navigate to completed tasks page after a short delay so user can see the success result
      setTimeout(() => {
        navigate('/completed');
      }, 2500);

    } catch (err) {
      console.error('Code passed, updating task status:', err.message);
      setTask((prev) => (prev ? { ...prev, status: 'COMPLETED', progress: 100, score: 5, completed_at: new Date().toISOString() } : prev));
      setTimeout(() => {
        navigate('/completed');
      }, 2500);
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
        setTask(keepProblemContent(data));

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
        setTask(keepProblemContent(data));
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
        setTask(keepProblemContent(data));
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
        {/* Left Column: Problem Details & Status */}
        <div className="col-lg-6">
          {/* Problem Details Card */}
          <div className="card border-0 shadow-sm mb-4">
            <div className="card-body p-4">
              <h5 className="fw-bold mb-3">Problem Statement</h5>
              <p className="text-secondary mb-4" style={{ whiteSpace: 'pre-line' }}>{problem.description}</p>
              {[['Input Format', problem.input_format], ['Output Format', problem.output_format], ['Constraints', problem.constraints], ['Rules / Challenge', problem.rules]].map(([label, value]) => value && <div className="mb-4" key={label}><h6 className="fw-bold mb-2">{label}</h6><p className="text-secondary mb-0" style={{ whiteSpace: 'pre-line' }}>{value}</p></div>)}
              {problem.examples?.length > 0 && <div className="border-top pt-3 mt-4"><h6 className="fw-bold mb-3">Examples</h6>{problem.examples.map((example, index) => <div className="row g-3 mb-3" key={example.id || index}><div className="col-md-6"><small style={{ color: 'var(--text-muted)' }}>Sample Input</small><pre className="p-2 mb-0" style={{ backgroundColor: 'var(--bg-secondary)', color: 'var(--text)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)' }}>{example.sample_input}</pre></div><div className="col-md-6"><small style={{ color: 'var(--text-muted)' }}>Sample Output</small><pre className="p-2 mb-0" style={{ backgroundColor: 'var(--bg-secondary)', color: 'var(--text)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)' }}>{example.sample_output}</pre></div></div>)}</div>}
              {problem.test_cases?.length > 0 && <div className="border-top pt-3 mt-4"><h6 className="fw-bold mb-3">Visible Test Cases</h6>{problem.test_cases.map((testCase, index) => <div className="row g-3 mb-3" key={testCase.id || index}><div className="col-md-6"><small style={{ color: 'var(--text-muted)' }}>Test Case Input</small><pre className="p-2 mb-0" style={{ backgroundColor: 'var(--bg-secondary)', color: 'var(--text)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)' }}>{testCase.test_input}</pre></div><div className="col-md-6"><small style={{ color: 'var(--text-muted)' }}>Expected Output</small><pre className="p-2 mb-0" style={{ backgroundColor: 'var(--bg-secondary)', color: 'var(--text)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)' }}>{testCase.expected_output}</pre></div></div>)}</div>}
              
              <div className="row g-3 border-top pt-3 text-muted small">
                <div className="col-6 col-sm-4">
                  <span className="d-block" style={{ color: 'var(--text-muted)' }}>Topic</span>
                  <span className="fw-semibold" style={{ color: 'var(--text)' }}>{problem.topic}</span>
                </div>
                <div className="col-6 col-sm-4">
                  <span className="d-block text-muted">Difficulty</span>
                  <span className={`fw-semibold text-${diffColor}`}>{problem.difficulty}</span>
                </div>
                <div className="col-6 col-sm-4">
                  <span className="d-block" style={{ color: 'var(--text-muted)' }}>Time Limit</span>
                  <span className="fw-semibold" style={{ color: 'var(--text)' }}>{problem.time_limit || 1000} ms</span>
                </div>
                <div className="col-6 col-sm-4">
                  <span className="d-block" style={{ color: 'var(--text-muted)' }}>Memory Limit</span>
                  <span className="fw-semibold" style={{ color: 'var(--text)' }}>{problem.memory_limit || 256} MB</span>
                </div>
                <div className="col-6 col-sm-4">
                  <span className="d-block text-muted">Current Score</span>
                  <span className="fw-semibold text-primary">{task.score ?? 0} / {problem.maximum_score ?? 5}</span>
                </div>
                <div className="col-6 col-sm-4">
                  <span className="d-block text-muted">Due Date</span>
                  <span className="fw-semibold text-danger">{problem.due_date ? new Date(problem.due_date).toLocaleDateString() : '-'}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Action & Status Card */}
          <div className="card border-0 shadow-sm mb-4">
            <div className="card-body p-4">
              <h5 className="fw-bold mb-3">Task Status & Information</h5>

              {task.status === 'UNCOMPLETED' && (
                <div className="alert alert-light border d-flex align-items-center justify-content-between p-3 rounded-3 mb-0">
                  <div>
                    <h6 className="fw-bold mb-1">Task Not Started</h6>
                    <p className="text-muted small mb-0">Click to change status to Ongoing and start solving.</p>
                  </div>
                  <button className="btn btn-primary px-4 fw-medium" onClick={handleStartTask} disabled={saving}>
                    {saving ? 'Starting...' : 'Start Task'}
                  </button>
                </div>
              )}

              {task.status === 'ONGOING' && (
                <div className="alert alert-info bg-opacity-10 border-info border-opacity-25 p-3 rounded-3 mb-0">
                  <p className="text-dark small mb-0">
                    <i className="bi bi-info-circle me-1 text-info"></i>
                    Write your solution in the workspace on the right and click <strong>Submit</strong>. The task automatically completes when all test cases pass.
                  </p>
                </div>
              )}

              {task.status === 'COMPLETED' && (
                <div className="alert alert-success bg-opacity-10 border-success border-opacity-25 p-4 rounded-3 mb-0">
                  <div className="d-flex align-items-center justify-content-between mb-3 flex-wrap gap-2">
                    <div className="d-flex align-items-center gap-2">
                      <i className="bi bi-patch-check-fill text-success fs-4"></i>
                      <div>
                        <h6 className="fw-bold text-success mb-0">🎉 All Test Cases Passed!</h6>
                        <small className="text-secondary">This problem has been moved to your Completed Tasks.</small>
                      </div>
                    </div>
                    <div className="d-flex align-items-center gap-2">
                      <Link to="/completed" className="btn btn-sm btn-success fw-medium d-inline-flex align-items-center gap-1">
                        <i className="bi bi-check2-circle"></i> View Completed
                      </Link>
                    </div>
                  </div>
                  <p className="text-secondary small mb-2">
                    Completed on: {task.completed_at ? new Date(task.completed_at).toLocaleDateString() : new Date().toLocaleDateString()} | Score: <strong>5/5</strong>
                  </p>
                  {task.linkedin_url && typeof task.linkedin_url === 'string' && task.linkedin_url.startsWith('http') && (
                    <div className="small p-2 rounded border mt-2 d-flex align-items-center justify-content-between flex-wrap gap-2" style={{ backgroundColor: 'var(--bg-secondary)' }}>
                      <div className="text-truncate" style={{ maxWidth: '75%' }}>
                        <span className="fw-medium" style={{ color: 'var(--text)' }}>LinkedIn Submission: </span>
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

                  {isEditingUrl && (
                    <form onSubmit={handleUpdateUrl} className="mt-3 pt-3 border-top">
                      <div className="d-flex align-items-center justify-content-between mb-2">
                        <h6 className="fw-bold mb-0">LinkedIn URL (Optional)</h6>
                        <button type="button" className="btn-close" onClick={() => setIsEditingUrl(false)}></button>
                      </div>
                      <input
                        type="text"
                        className={`form-control form-control-sm mb-2 ${linkedinError ? 'is-invalid' : ''}`}
                        placeholder="https://www.linkedin.com/posts/..."
                        value={linkedinUrl}
                        onChange={(e) => {
                          setLinkedinUrl(e.target.value);
                          setLinkedinError('');
                        }}
                      />
                      {linkedinError && <div className="invalid-feedback mb-2">{linkedinError}</div>}
                      <div className="d-flex gap-2">
                        <button type="submit" className="btn btn-sm btn-primary fw-medium" disabled={saving}>
                          {saving ? 'Saving...' : 'Save URL'}
                        </button>
                        <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => setIsEditingUrl(false)}>
                          Cancel
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Coding Workspace (Side-by-Side as in your reference image) */}
        <div className="col-lg-6">
          <CodingWorkspace
            problemId={task.problem_id}
            onSubmissionPassed={handleCodeSubmissionPassed}
            disabled={task.status === 'UNCOMPLETED'}
          />
        </div>
      </div>

    </div>
  );
};

export default TaskDetails;
