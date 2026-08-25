import React, { useState, useEffect } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import StatCard from '../../components/ui/StatCard';
import StatusBadge from '../../components/ui/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { supabase } from '../../services/supabaseClient';

const ProblemDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [problem, setProblem] = useState(null);
  const [stats, setStats] = useState({ total: 0, uncompleted: 0, ongoing: 0, completed: 0 });
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);

  // Form State
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [difficulty, setDifficulty] = useState('EASY');
  const [topic, setTopic] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [status, setStatus] = useState('PUBLISHED');

  const fetchProblemDetails = async () => {
    setLoading(true);
    try {
      // 1. Fetch problem
      const { data, error } = await supabase
        .from('problems')
        .select('*')
        .eq('id', id)
        .single();

      if (error) {
        console.error('Error fetching problem details:', error.message);
        setProblem(null);
      } else {
        setProblem(data);
        setTitle(data.title || '');
        setDescription(data.description || '');
        setDifficulty(data.difficulty || 'EASY');
        setTopic(data.topic || '');
        setDueDate(data.due_date ? data.due_date.split('T')[0] : '');
        setStatus(data.status || 'PUBLISHED');

        // 2. Fetch assignment stats
        const { data: assignments } = await supabase
          .from('task_assignments')
          .select('status')
          .eq('problem_id', id);

        const list = assignments || [];
        setStats({
          total: list.length,
          uncompleted: list.filter((a) => a.status === 'UNCOMPLETED').length,
          ongoing: list.filter((a) => a.status === 'ONGOING').length,
          completed: list.filter((a) => a.status === 'COMPLETED').length,
        });
      }
    } catch (err) {
      console.error('Unexpected error fetching problem details:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (id) fetchProblemDetails();
  }, [id]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);

    try {
      const { data, error } = await supabase
        .from('problems')
        .update({
          title,
          description,
          difficulty,
          topic,
          status,
          due_date: dueDate ? new Date(dueDate).toISOString() : null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', id)
        .select()
        .single();

      if (error) {
        alert('Failed to update problem: ' + error.message);
      } else if (data) {
        setProblem(data);
        setIsEditing(false);
        alert('DSA Problem updated successfully!');
      }
    } catch (err) {
      alert('Error updating problem: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Are you sure you want to delete this DSA problem?')) return;
    try {
      const { error } = await supabase.from('problems').delete().eq('id', id);
      if (error) {
        alert('Failed to delete problem: ' + error.message);
      } else {
        alert('Problem deleted!');
        navigate('/admin/problems');
      }
    } catch (err) {
      alert('Error deleting problem: ' + err.message);
    }
  };

  if (loading) {
    return <LoadingSpinner message="Loading problem details..." />;
  }

  if (!problem) {
    return (
      <div className="card border-0 shadow-sm text-center py-5">
        <div className="card-body">
          <i className="bi bi-exclamation-triangle display-4 text-warning"></i>
          <h5 className="fw-bold mt-3">Problem Not Found</h5>
          <p className="text-muted">The requested DSA problem could not be found.</p>
          <Link to="/admin/problems" className="btn btn-primary">Back to Problems</Link>
        </div>
      </div>
    );
  }

  const diffColor = problem.difficulty === 'HARD' ? 'danger' : problem.difficulty === 'MEDIUM' ? 'warning' : 'success';

  return (
    <div>
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center mb-4 gap-3">
        <div>
          <Link to="/admin/problems" className="text-decoration-none text-muted small d-inline-flex align-items-center mb-2">
            <i className="bi bi-arrow-left me-1"></i> Back to Problems
          </Link>
          <div className="d-flex align-items-center gap-3">
            <h3 className="fw-bold mb-0">{problem.title}</h3>
            {!isEditing && <StatusBadge status={problem.status} />}
          </div>
        </div>
        {!isEditing && (
          <div className="d-flex gap-2">
            <button className="btn btn-outline-primary" onClick={() => setIsEditing(true)}>
              <i className="bi bi-pencil me-2"></i>Edit
            </button>
            <button className="btn btn-outline-danger" onClick={handleDelete}>
              <i className="bi bi-trash me-2"></i>Delete
            </button>
          </div>
        )}
      </div>

      {!isEditing ? (
        <div className="row g-4">
          <div className="col-lg-8">
            <div className="card border-0 shadow-sm mb-4">
              <div className="card-body p-4">
                <h5 className="fw-bold mb-3">Problem Description</h5>
                <p className="text-secondary mb-4" style={{ whiteSpace: 'pre-line' }}>{problem.description}</p>
                
                <div className="row g-4 mt-2 border-top pt-3 text-muted small">
                  <div className="col-sm-6 col-md-3">
                    <div className="text-muted small mb-1">Difficulty</div>
                    <span className={`badge bg-${diffColor} bg-opacity-10 text-${diffColor} border-0`}>{problem.difficulty}</span>
                  </div>
                  <div className="col-sm-6 col-md-3">
                    <div className="text-muted small mb-1">Topic</div>
                    <span className="badge bg-secondary bg-opacity-10 text-secondary border">{problem.topic}</span>
                  </div>
                  <div className="col-sm-6 col-md-3">
                    <div className="text-muted small mb-1">Posted Date</div>
                    <div className="fw-medium small text-dark">{problem.created_at ? new Date(problem.created_at).toLocaleDateString() : '-'}</div>
                  </div>
                  <div className="col-sm-6 col-md-3">
                    <div className="text-muted small mb-1">Due Date</div>
                    <div className="fw-medium small text-danger">{problem.due_date ? new Date(problem.due_date).toLocaleDateString() : '-'}</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
          
          <div className="col-lg-4">
            <div className="card border-0 shadow-sm h-100">
              <div className="card-header bg-white border-bottom-0 pt-4 pb-0">
                <h5 className="fw-bold mb-0">Assignment Statistics</h5>
              </div>
              <div className="card-body">
                <div className="row g-3">
                  <div className="col-6"><StatCard title="Assigned" value={stats.total} icon="people" color="secondary" /></div>
                  <div className="col-6"><StatCard title="Not Started" value={stats.uncompleted} icon="clock-history" color="secondary" /></div>
                  <div className="col-6"><StatCard title="Ongoing" value={stats.ongoing} icon="play-circle" color="warning" /></div>
                  <div className="col-6"><StatCard title="Completed" value={stats.completed} icon="check2-circle" color="success" /></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="card border-0 shadow-sm">
          <div className="card-body p-4 p-md-5">
            <form onSubmit={handleSave}>
              <div className="mb-4">
                <label className="form-label fw-medium small">Problem Title</label>
                <input
                  type="text"
                  className="form-control"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                />
              </div>

              <div className="mb-4">
                <label className="form-label fw-medium small">Description</label>
                <textarea
                  className="form-control"
                  rows="5"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  required
                ></textarea>
              </div>

              <div className="row g-4 mb-4">
                <div className="col-md-6">
                  <label className="form-label fw-medium small">Difficulty</label>
                  <select
                    className="form-select"
                    value={difficulty}
                    onChange={(e) => setDifficulty(e.target.value)}
                  >
                    <option value="EASY">Easy</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HARD">Hard</option>
                  </select>
                </div>
                <div className="col-md-6">
                  <label className="form-label fw-medium small">Topic</label>
                  <input
                    type="text"
                    className="form-control"
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="row g-4 mb-4">
                <div className="col-md-6">
                  <label className="form-label fw-medium small">Due Date</label>
                  <input
                    type="date"
                    className="form-control"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                  />
                </div>
                <div className="col-md-6">
                  <label className="form-label fw-medium small">Status</label>
                  <select
                    className="form-select"
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                  >
                    <option value="PUBLISHED">Published</option>
                    <option value="DRAFT">Draft</option>
                  </select>
                </div>
              </div>

              <div className="d-flex gap-3 mt-4">
                <button type="submit" className="btn btn-primary fw-medium px-4" disabled={saving}>
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
                <button type="button" className="btn btn-outline-secondary fw-medium px-4" onClick={() => setIsEditing(false)}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProblemDetails;
