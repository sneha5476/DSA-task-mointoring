import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { useNotifications } from '../../hooks/useNotifications';
import { supabase } from '../../services/supabaseClient';

const CreateProblem = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { addNotification } = useNotifications();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [difficulty, setDifficulty] = useState('EASY');
  const [topic, setTopic] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [status, setStatus] = useState('PUBLISHED');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleCreate = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!title || !description || !topic) {
      setErrorMsg('Please fill in all required fields.');
      return;
    }

    setSaving(true);

    try {
      const { data, error } = await supabase
        .from('problems')
        .insert({
          title,
          description,
          difficulty,
          topic,
          status,
          due_date: dueDate ? new Date(dueDate).toISOString() : null,
          created_by: user?.id || null,
        })
        .select()
        .single();

      if (error) {
        setErrorMsg('Failed to create problem: ' + error.message);
      } else if (data) {
        // Dispatch notification to all users if published
        if (status === 'PUBLISHED') {
          await addNotification({
            recipient_role: 'USER',
            title: 'New DSA Problem Posted',
            message: `Admin posted a new DSA problem: "${title}" (${difficulty} - ${topic}).`,
            type: 'NEW_PROBLEM',
            link: '/problems'
          });
        }

        alert('DSA Problem created successfully!');
        navigate('/admin/problems');
      }
    } catch (err) {
      setErrorMsg(err.message || 'Error creating problem.');
    } finally {
      setSaving(false);
    }
  };


  return (
    <div>
      <div className="mb-4">
        <Link to="/admin/problems" className="text-decoration-none text-muted small d-inline-flex align-items-center mb-2">
          <i className="bi bi-arrow-left me-1"></i> Back to Problems
        </Link>
        <h3 className="fw-bold mb-1">Create New DSA Problem</h3>
        <p className="text-muted mb-0">Add a new DSA question to the platform for students.</p>
      </div>

      {errorMsg && (
        <div className="alert alert-danger py-2 px-3 small rounded-3 mb-4">
          <i className="bi bi-exclamation-triangle-fill me-2"></i>
          {errorMsg}
        </div>
      )}

      <div className="row">
        <div className="col-xl-8">
          <div className="card border-0 shadow-sm">
            <div className="card-body p-4 p-md-5">
              <form onSubmit={handleCreate}>
                <div className="mb-4">
                  <label className="form-label fw-medium small">Problem Title <span className="text-danger">*</span></label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. Merge Intervals"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                  />
                </div>

                <div className="mb-4">
                  <label className="form-label fw-medium small">Problem Description <span className="text-danger">*</span></label>
                  <textarea
                    className="form-control"
                    rows="5"
                    placeholder="Detailed description of the problem, constraints, example inputs/outputs..."
                    required
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                  ></textarea>
                </div>

                <div className="row g-4 mb-4">
                  <div className="col-md-6">
                    <label className="form-label fw-medium small">Difficulty <span className="text-danger">*</span></label>
                    <select
                      className="form-select"
                      required
                      value={difficulty}
                      onChange={(e) => setDifficulty(e.target.value)}
                    >
                      <option value="EASY">Easy</option>
                      <option value="MEDIUM">Medium</option>
                      <option value="HARD">Hard</option>
                    </select>
                  </div>
                  <div className="col-md-6">
                    <label className="form-label fw-medium small">Topic <span className="text-danger">*</span></label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="e.g. Arrays, Stack, Dynamic Programming"
                      required
                      value={topic}
                      onChange={(e) => setTopic(e.target.value)}
                    />
                  </div>
                </div>

                <div className="row g-4 mb-5">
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
                      <option value="PUBLISHED">Published (Visible to users)</option>
                      <option value="DRAFT">Draft (Hidden from users)</option>
                    </select>
                  </div>
                </div>

                <div className="d-flex gap-3">
                  <button type="submit" className="btn btn-primary fw-medium px-4" disabled={saving}>
                    {saving ? 'Creating...' : 'Create Problem'}
                  </button>
                  <Link to="/admin/problems" className="btn btn-outline-secondary fw-medium px-4">Cancel</Link>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CreateProblem;
