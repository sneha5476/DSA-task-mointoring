import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import StatusBadge from '../../components/ui/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { supabase } from '../../services/supabaseClient';

const AdminProblems = () => {
  const [loading, setLoading] = useState(true);
  const [problems, setProblems] = useState([]);
  const [assignmentStats, setAssignmentStats] = useState({});
  const [deletingId, setDeletingId] = useState(null);

  // Filters
  const [search, setSearch] = useState('');
  const [difficulty, setDifficulty] = useState('ALL');
  const [topic, setTopic] = useState('ALL');
  const [status, setStatus] = useState('ALL');
  const [sortBy, setSortBy] = useState('newest');

  const fetchAdminProblems = async () => {
    setLoading(true);
    try {
      // 1. Fetch all problems
      const { data: probData, error: probError } = await supabase
        .from('problems')
        .select('*')
        .order('created_at', { ascending: false });

      if (probError) console.error('Error fetching admin problems:', probError.message);
      setProblems(probData || []);

      // 2. Fetch all assignments to calculate stats per problem
      const { data: assignData, error: assignError } = await supabase
        .from('task_assignments')
        .select('problem_id, status');

      if (assignError) console.error('Error fetching assignment stats:', assignError.message);

      const statsMap = {};
      (assignData || []).forEach((a) => {
        if (!statsMap[a.problem_id]) {
          statsMap[a.problem_id] = { total: 0, uncompleted: 0, ongoing: 0, completed: 0 };
        }
        statsMap[a.problem_id].total += 1;
        if (a.status === 'UNCOMPLETED') statsMap[a.problem_id].uncompleted += 1;
        if (a.status === 'ONGOING') statsMap[a.problem_id].ongoing += 1;
        if (a.status === 'COMPLETED') statsMap[a.problem_id].completed += 1;
      });

      setAssignmentStats(statsMap);
    } catch (err) {
      console.error('Unexpected error loading admin problems:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdminProblems();
  }, []);

  const topicsList = useMemo(() => {
    const defaultTopics = [
      'Arrays', 'Strings', 'Linked List', 'Stack', 'Queue', 'Trees',
      'Graphs', 'Dynamic Programming', 'Greedy', 'Backtracking', 'Binary Search',
      'Heap', 'Hash Table', 'Bit Manipulation', 'Two Pointers', 'Sliding Window',
      'Matrix', 'Trie', 'Recursion', 'Sorting & Searching', 'Math', 'System Design'
    ];
    const set = new Set(defaultTopics);
    problems.forEach((p) => {
      if (p.topic) set.add(p.topic);
    });
    return Array.from(set).sort();
  }, [problems]);

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this DSA problem?')) return;
    setDeletingId(id);

    try {
      const { error } = await supabase.from('problems').delete().eq('id', id);
      if (error) {
        alert('Failed to delete problem: ' + error.message);
      } else {
        setProblems((prev) => prev.filter((p) => p.id !== id));
      }
    } catch (err) {
      alert('Error deleting problem: ' + err.message);
    } finally {
      setDeletingId(null);
    }
  };

  const handleToggleStatus = async (prob) => {
    const newStatus = prob.status === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED';
    try {
      const { error } = await supabase
        .from('problems')
        .update({ status: newStatus, updated_at: new Date().toISOString() })
        .eq('id', prob.id);

      if (error) {
        alert('Failed to update status: ' + error.message);
      } else {
        setProblems((prev) =>
          prev.map((p) => (p.id === prob.id ? { ...p, status: newStatus } : p))
        );
      }
    } catch (err) {
      alert('Error updating status: ' + err.message);
    }
  };

  const filteredProblems = useMemo(() => {
    return problems
      .filter((p) => {
        const matchesSearch = p.title.toLowerCase().includes(search.toLowerCase()) ||
          p.topic?.toLowerCase().includes(search.toLowerCase());
        const matchesDiff = difficulty === 'ALL' || p.difficulty === difficulty;
        const matchesTopic = topic === 'ALL' || p.topic === topic;
        const matchesStatus = status === 'ALL' || p.status === status;
        return matchesSearch && matchesDiff && matchesTopic && matchesStatus;
      })
      .sort((a, b) => {
        if (sortBy === 'newest') return new Date(b.created_at) - new Date(a.created_at);
        if (sortBy === 'oldest') return new Date(a.created_at) - new Date(b.created_at);
        return 0;
      });
  }, [problems, search, difficulty, topic, status, sortBy]);

  const diffColor = (d) => (d === 'HARD' ? 'danger' : d === 'MEDIUM' ? 'warning' : 'success');
  const diffLabel = (d) => (d ? d.charAt(0) + d.slice(1).toLowerCase() : '');

  if (loading) {
    return <LoadingSpinner message="Loading Admin DSA Problems..." />;
  }

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h3 className="fw-bold mb-1">DSA Problems Management</h3>
          <p className="text-muted mb-0">Create, edit, and publish DSA questions for students.</p>
        </div>
        <Link to="/admin/problems/create" className="btn btn-primary">
          <i className="bi bi-plus-lg me-2"></i>Create New Problem
        </Link>
      </div>

      {/* Filters Card */}
      <div className="card border-0 shadow-sm mb-4">
        <div className="card-body">
          <div className="row g-3">
            <div className="col-md-3">
              <input
                type="text"
                className="form-control"
                placeholder="Search problem title..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <div className="col-6 col-md-2">
              <select
                className="form-select"
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value)}
              >
                <option value="ALL">All Difficulties</option>
                <option value="EASY">Easy</option>
                <option value="MEDIUM">Medium</option>
                <option value="HARD">Hard</option>
              </select>
            </div>
            <div className="col-6 col-md-3">
              <select
                className="form-select"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
              >
                <option value="ALL">All Topics</option>
                {topicsList.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
            <div className="col-6 col-md-2">
              <select
                className="form-select"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              >
                <option value="ALL">All Statuses</option>
                <option value="PUBLISHED">Published</option>
                <option value="DRAFT">Draft</option>
              </select>
            </div>
            <div className="col-6 col-md-2">
              <select
                className="form-select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
              >
                <option value="newest">Sort: Newest</option>
                <option value="oldest">Sort: Oldest</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="card border-0 shadow-sm">
        <div className="card-body p-0">
          {filteredProblems.length === 0 ? (
            <div className="text-center py-5">
              <i className="bi bi-folder-x display-4 text-muted"></i>
              <h5 className="fw-bold mt-3">No Problems Found</h5>
              <p className="text-muted mb-4">No DSA problems match your filter criteria.</p>
              <Link to="/admin/problems/create" className="btn btn-primary">Create a Problem</Link>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead className="table-light text-muted small">
                  <tr>
                    <th className="fw-medium ps-4 py-3 border-0">Title</th>
                    <th className="fw-medium py-3 border-0">Difficulty</th>
                    <th className="fw-medium py-3 border-0">Topic</th>
                    <th className="fw-medium py-3 border-0">Assignment Stats</th>
                    <th className="fw-medium py-3 border-0">Posted Date</th>
                    <th className="fw-medium py-3 border-0">Status</th>
                    <th className="fw-medium pe-4 py-3 border-0 text-end">Actions</th>
                  </tr>
                </thead>
                <tbody className="border-top-0">
                  {filteredProblems.map((prob) => {
                    const stats = assignmentStats[prob.id] || { total: 0, uncompleted: 0, ongoing: 0, completed: 0 };
                    return (
                      <tr key={prob.id}>
                        <td className="ps-4 py-3">
                          <Link to={`/admin/problems/${prob.id}`} className="fw-medium text-dark text-decoration-none hover-primary">
                            {prob.title}
                          </Link>
                        </td>
                        <td>
                          <span className={`badge bg-${diffColor(prob.difficulty)} bg-opacity-10 text-${diffColor(prob.difficulty)} border-0 text-capitalize`}>
                            {diffLabel(prob.difficulty)}
                          </span>
                        </td>
                        <td>
                          <span className="badge bg-secondary bg-opacity-10 text-secondary border">{prob.topic}</span>
                        </td>
                        <td>
                          <div className="small d-flex flex-wrap gap-1">
                            <span className="badge bg-light text-dark border">Assigned: {stats.total}</span>
                            <span className="badge bg-secondary bg-opacity-10 text-secondary border">Not Started: {stats.uncompleted}</span>
                            <span className="badge bg-warning bg-opacity-10 text-warning border">Ongoing: {stats.ongoing}</span>
                            <span className="badge bg-success bg-opacity-10 text-success border">Completed: {stats.completed}</span>
                          </div>
                        </td>
                        <td className="small text-muted">
                          {prob.created_at ? new Date(prob.created_at).toLocaleDateString() : '-'}
                        </td>
                        <td>
                          <button
                            className={`btn btn-sm badge ${prob.status === 'PUBLISHED' ? 'bg-success' : 'bg-secondary'} border-0 px-2 py-1`}
                            onClick={() => handleToggleStatus(prob)}
                            title="Click to toggle Draft / Published"
                          >
                            {prob.status}
                          </button>
                        </td>
                        <td className="pe-4 text-end">
                          <div className="btn-group btn-group-sm">
                            <Link to={`/admin/problems/${prob.id}`} className="btn btn-outline-secondary" title="Edit Problem">
                              <i className="bi bi-pencil"></i>
                            </Link>
                            <button
                              className="btn btn-outline-danger"
                              onClick={() => handleDelete(prob.id)}
                              disabled={deletingId === prob.id}
                              title="Delete Problem"
                            >
                              <i className="bi bi-trash"></i>
                            </button>
                          </div>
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

export default AdminProblems;
