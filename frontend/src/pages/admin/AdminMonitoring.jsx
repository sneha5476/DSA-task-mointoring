import React, { useState, useEffect, useMemo } from 'react';
import StatusBadge from '../../components/ui/StatusBadge';
import ProgressBar from '../../components/ui/ProgressBar';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { supabase } from '../../services/supabaseClient';

const AdminMonitoring = () => {
  const [loading, setLoading] = useState(true);
  const [assignments, setAssignments] = useState([]);

  // Filters State
  const [userSearch, setUserSearch] = useState('');
  const [problemSearch, setProblemSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [difficultyFilter, setDifficultyFilter] = useState('');
  const [topicFilter, setTopicFilter] = useState('');

  const fetchMonitoringData = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('task_assignments')
        .select(`
          id,
          status,
          progress,
          created_at,
          started_at,
          completed_at,
          linkedin_url,
          user:profiles (
            id,
            name,
            email,
            role
          ),
          problem:problems (
            id,
            title,
            difficulty,
            topic,
            due_date
          )
        `)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching monitoring data:', error.message);
      }
      setAssignments(data || []);
    } catch (err) {
      console.error('Unexpected error loading monitoring data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMonitoringData();
  }, []);

  // Dynamically extract unique topics from assignments/problems merged with standard DSA topics
  const topicsList = useMemo(() => {
    const defaultTopics = [
      'Arrays', 'Strings', 'Linked List', 'Stack', 'Queue', 'Trees',
      'Graphs', 'Dynamic Programming', 'Greedy', 'Backtracking', 'Binary Search',
      'Heap', 'Hash Table', 'Bit Manipulation', 'Two Pointers', 'Sliding Window',
      'Matrix', 'Trie', 'Recursion', 'Sorting & Searching', 'Math', 'System Design'
    ];
    const set = new Set(defaultTopics);
    assignments.forEach((item) => {
      if (item.problem?.topic) set.add(item.problem.topic);
    });
    return Array.from(set).sort();
  }, [assignments]);

  const filteredAssignments = useMemo(() => {
    return assignments.filter((item) => {
      const u = item.user || {};
      const p = item.problem || {};

      const matchesUser =
        !userSearch ||
        u.name?.toLowerCase().includes(userSearch.toLowerCase()) ||
        u.email?.toLowerCase().includes(userSearch.toLowerCase());

      const matchesProblem =
        !problemSearch || p.title?.toLowerCase().includes(problemSearch.toLowerCase());

      const matchesStatus = statusFilter
        ? item.status?.toUpperCase() === statusFilter.toUpperCase()
        : true;

      const matchesDifficulty = difficultyFilter
        ? p.difficulty?.toUpperCase() === difficultyFilter.toUpperCase()
        : true;

      const matchesTopic = topicFilter
        ? p.topic?.toLowerCase() === topicFilter.toLowerCase()
        : true;

      return matchesUser && matchesProblem && matchesStatus && matchesDifficulty && matchesTopic;
    });
  }, [assignments, userSearch, problemSearch, statusFilter, difficultyFilter, topicFilter]);

  if (loading) {
    return <LoadingSpinner message="Loading live system monitoring data..." />;
  }

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h3 className="fw-bold mb-1">System Monitoring</h3>
          <p className="text-muted mb-0">Track real-time DSA solving status across all registered students.</p>
        </div>
      </div>

      {/* Filters */}
      <div className="card border-0 shadow-sm mb-4">
        <div className="card-body p-3">
          <div className="row g-3">
            <div className="col-md-3">
              <input
                type="text"
                className="form-control"
                placeholder="Search user by name or email..."
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
              />
            </div>

            <div className="col-md-3">
              <input
                type="text"
                className="form-control"
                placeholder="Search DSA problem title..."
                value={problemSearch}
                onChange={(e) => setProblemSearch(e.target.value)}
              />
            </div>

            <div className="col-md-2">
              <select
                className="form-select"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="">All Statuses</option>
                <option value="UNCOMPLETED">Uncompleted</option>
                <option value="ONGOING">Ongoing</option>
                <option value="COMPLETED">Completed</option>
              </select>
            </div>

            <div className="col-md-2">
              <select
                className="form-select"
                value={difficultyFilter}
                onChange={(e) => setDifficultyFilter(e.target.value)}
              >
                <option value="">All Difficulties</option>
                <option value="EASY">Easy</option>
                <option value="MEDIUM">Medium</option>
                <option value="HARD">Hard</option>
              </select>
            </div>

            <div className="col-md-2">
              <select
                className="form-select"
                value={topicFilter}
                onChange={(e) => setTopicFilter(e.target.value)}
              >
                <option value="">All Topics</option>
                {topicsList.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="card border-0 shadow-sm">
        <div className="card-body p-0">
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead className="table-light text-muted small">
                <tr>
                  <th className="fw-medium ps-4 py-3 border-0">User</th>
                  <th className="fw-medium py-3 border-0">Problem</th>
                  <th className="fw-medium py-3 border-0">Difficulty</th>
                  <th className="fw-medium py-3 border-0">Topic</th>
                  <th className="fw-medium py-3 border-0">Status</th>
                  <th className="fw-medium pe-4 py-3 border-0 text-end">LinkedIn Submission</th>
                </tr>
              </thead>
              <tbody className="border-top-0">
                {filteredAssignments.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="text-center py-5 text-muted">
                      <i className="bi bi-activity display-6 d-block mb-2"></i>
                      No monitoring records found matching your filter criteria.
                    </td>
                  </tr>
                ) : (
                  filteredAssignments.map((item) => {
                    const u = item.user || {};
                    const p = item.problem || {};
                    const diffColor =
                      p.difficulty === 'HARD' ? 'danger' : p.difficulty === 'MEDIUM' ? 'warning' : 'success';
                    const diffLabel = p.difficulty ? p.difficulty.charAt(0) + p.difficulty.slice(1).toLowerCase() : '-';
                    const userInitial = (u.name || u.email || 'U').charAt(0).toUpperCase();

                    return (
                      <tr key={item.id}>
                        <td className="ps-4 py-3">
                          <div className="d-flex align-items-center gap-2">
                            <div className="bg-primary text-white rounded-circle d-flex align-items-center justify-content-center small text-uppercase fw-bold" style={{ width: '32px', height: '32px' }}>
                              {userInitial}
                            </div>
                            <div>
                              <div className="fw-medium small text-truncate" style={{ maxWidth: '150px' }}>{u.name || 'Unknown User'}</div>
                              <div className="text-muted small" style={{ fontSize: '11px' }}>{u.email}</div>
                            </div>
                          </div>
                        </td>

                        <td>
                          <div className="fw-medium small">{p.title || '-'}</div>
                        </td>

                        <td>
                          <span className={`badge bg-${diffColor} bg-opacity-10 text-${diffColor} border-0 text-capitalize`}>
                            {diffLabel}
                          </span>
                        </td>

                        <td>
                          <span className="badge bg-secondary bg-opacity-10 text-secondary border">{p.topic || '-'}</span>
                        </td>

                        <td>
                          <StatusBadge status={item.status === 'UNCOMPLETED' ? 'Not Started' : item.status === 'ONGOING' ? 'Ongoing' : 'Completed'} />
                        </td>

                        <td className="pe-4 text-end">
                          {item.linkedin_url && item.linkedin_url.startsWith('http') ? (
                            <a
                              href={item.linkedin_url}
                              target="_blank"
                              rel="noreferrer"
                              className="btn btn-sm btn-outline-primary"
                              title="View LinkedIn Submission"
                            >
                              <i className="bi bi-linkedin me-1"></i> View Post
                            </a>
                          ) : (
                            <span className="text-muted small">-</span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminMonitoring;
