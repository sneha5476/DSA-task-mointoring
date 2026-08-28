import React, { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { useAuth } from '../../hooks/useAuth';
import { supabase } from '../../services/supabaseClient';

const Problems = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [problems, setProblems] = useState([]);
  const [userAssignments, setUserAssignments] = useState({});
  const [claimingId, setClaimingId] = useState(null);
  const [claimSuccess, setClaimSuccess] = useState(null);

  // View & Filter States
  const [viewTab, setViewTab] = useState('UNCLAIMED'); // 'UNCLAIMED' | 'ALL'
  const [search, setSearch] = useState('');
  const [difficulty, setDifficulty] = useState('ALL');
  const [topic, setTopic] = useState('ALL');
  const [sortBy, setSortBy] = useState('newest');

  const fetchProblemsAndAssignments = async () => {
    setLoading(true);
    try {
      // 1. Fetch published problems
      const { data: probData, error: probError } = await supabase
        .from('problems')
        .select('*')
        .eq('status', 'PUBLISHED')
        .order('created_at', { ascending: false });

      if (probError) console.error('Error fetching problems:', probError.message);

      setProblems(probData || []);

      // 2. Fetch user's existing assignments
      if (user) {
        const { data: assignData } = await supabase
          .from('task_assignments')
          .select('id, problem_id, status')
          .eq('user_id', user.id);

        const map = {};
        (assignData || []).forEach((a) => {
          map[a.problem_id] = a;
        });
        setUserAssignments(map);
      }
    } catch (err) {
      console.error('Unexpected error loading problems:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProblemsAndAssignments();
  }, [user]);

  // Extract unique topics from problems
  const topicsList = useMemo(() => {
    const set = new Set();
    problems.forEach((p) => {
      if (p.topic) set.add(p.topic);
    });
    return Array.from(set).sort();
  }, [problems]);

  // Claim problem handler
  const handleClaim = async (problemId, problemTitle) => {
    if (!user) return;
    setClaimingId(problemId);
    setClaimSuccess(null);

    try {
      const { data, error } = await supabase
        .from('task_assignments')
        .insert({
          user_id: user.id,
          problem_id: problemId,
          status: 'UNCOMPLETED',
          progress: 0,
        })
        .select()
        .single();

      if (error) {
        alert('Failed to claim problem: ' + error.message);
      } else if (data) {
        setUserAssignments((prev) => ({
          ...prev,
          [problemId]: data,
        }));
        setClaimSuccess({
          taskId: data.id,
          title: problemTitle || 'Problem',
        });
      }
    } catch (err) {
      alert('Error claiming problem: ' + err.message);
    } finally {
      setClaimingId(null);
    }
  };

  // Filter & Sort logic
  const filteredProblems = useMemo(() => {
    return problems
      .filter((p) => {
        const isClaimed = !!userAssignments[p.id];
        if (viewTab === 'UNCLAIMED' && isClaimed) return false;

        const matchesSearch = p.title.toLowerCase().includes(search.toLowerCase()) ||
          p.description?.toLowerCase().includes(search.toLowerCase());
        const matchesDiff = difficulty === 'ALL' || p.difficulty === difficulty;
        const matchesTopic = topic === 'ALL' || p.topic === topic;
        return matchesSearch && matchesDiff && matchesTopic;
      })
      .sort((a, b) => {
        if (sortBy === 'newest') return new Date(b.created_at) - new Date(a.created_at);
        if (sortBy === 'oldest') return new Date(a.created_at) - new Date(b.created_at);
        return 0;
      });
  }, [problems, userAssignments, viewTab, search, difficulty, topic, sortBy]);

  const unclaimedCount = useMemo(() => {
    return problems.filter((p) => !userAssignments[p.id]).length;
  }, [problems, userAssignments]);

  const diffColor = (d) => (d === 'HARD' ? 'danger' : d === 'MEDIUM' ? 'warning' : 'success');
  const diffLabel = (d) => (d ? d.charAt(0) + d.slice(1).toLowerCase() : '');

  if (loading) {
    return <LoadingSpinner message="Loading available DSA problems..." />;
  }

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-2">
        <div>
          <h3 className="fw-bold mb-1">Available DSA Problems</h3>
          <p className="text-muted mb-0">Browse and claim problems to add them to your tasks (Uncompleted).</p>
        </div>
        <Link to="/my-tasks?status=UNCOMPLETED" className="btn btn-outline-primary">
          <i className="bi bi-clock-history me-2"></i>My Uncompleted Tasks
        </Link>
      </div>

      {claimSuccess && (
        <div className="alert alert-success alert-dismissible fade show d-flex align-items-center justify-content-between mb-4 shadow-sm" role="alert">
          <div>
            <i className="bi bi-check-circle-fill me-2 fs-5"></i>
            <strong>Successfully claimed "{claimSuccess.title}"!</strong> It has been added to <strong>My Tasks → Uncompleted</strong>.
          </div>
          <div className="d-flex align-items-center gap-2">
            <button
              className="btn btn-sm btn-success fw-medium"
              onClick={() => navigate('/my-tasks?status=UNCOMPLETED')}
            >
              Go to Uncompleted Tasks
            </button>
            <button type="button" className="btn-close" onClick={() => setClaimSuccess(null)} aria-label="Close"></button>
          </div>
        </div>
      )}

      {/* Tabs & Filters Card */}
      <div className="card border-0 shadow-sm mb-4">
        <div className="card-body">
          <div className="d-flex align-items-center justify-content-between mb-3 border-bottom pb-3 flex-wrap gap-2">
            <div className="btn-group" role="group">
              <button
                type="button"
                className={`btn btn-sm ${viewTab === 'UNCLAIMED' ? 'btn-primary' : 'btn-outline-secondary'}`}
                onClick={() => setViewTab('UNCLAIMED')}
              >
                Available to Claim ({unclaimedCount})
              </button>
              <button
                type="button"
                className={`btn btn-sm ${viewTab === 'ALL' ? 'btn-primary' : 'btn-outline-secondary'}`}
                onClick={() => setViewTab('ALL')}
              >
                All Published Problems ({problems.length})
              </button>
            </div>
          </div>

          <div className="row g-3">
            <div className="col-md-4">
              <div className="input-group">
                <span className="input-group-text bg-white text-muted border-end-0">
                  <i className="bi bi-search"></i>
                </span>
                <input
                  type="text"
                  className="form-control border-start-0 ps-0"
                  placeholder="Search problem title..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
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

            <div className="col-6 col-md-3">
              <select
                className="form-select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
              >
                <option value="newest">Sort by: Newest</option>
                <option value="oldest">Sort by: Oldest</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Problems List */}
      <div className="row g-4">
        {filteredProblems.length === 0 ? (
          <div className="col-12">
            <div className="card border-0 shadow-sm py-5 text-center">
              <i className="bi bi-search display-4 text-muted"></i>
              <h5 className="fw-bold mt-3">No Problems Found</h5>
              <p className="text-muted">
                {viewTab === 'UNCLAIMED' && unclaimedCount === 0
                  ? "You have claimed all available problems!"
                  : "Try adjusting your search terms or filters."}
              </p>
            </div>
          </div>
        ) : (
          filteredProblems.map((prob) => {
            const assignment = userAssignments[prob.id];
            const isClaimed = !!assignment;
            const isClaiming = claimingId === prob.id;

            return (
              <div className="col-md-6 col-xl-4" key={prob.id}>
                <div className="card border-0 shadow-sm h-100">
                  <div className="card-body d-flex flex-column">
                    <div className="d-flex justify-content-between align-items-start mb-3">
                      <span className={`badge bg-${diffColor(prob.difficulty)} bg-opacity-10 text-${diffColor(prob.difficulty)} border-0`}>
                        {diffLabel(prob.difficulty)}
                      </span>
                      <span className="badge bg-secondary bg-opacity-10 text-secondary border">
                        {prob.topic}
                      </span>
                    </div>

                    <h5 className="card-title fw-bold">{prob.title}</h5>
                    <p
                      className="card-text text-muted small flex-grow-1"
                      style={{
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        display: '-webkit-box',
                        WebkitLineClamp: 3,
                        WebkitBoxOrient: 'vertical',
                      }}
                    >
                      {prob.description}
                    </p>

                    <div className="d-flex justify-content-between align-items-center mt-3 pt-3 border-top">
                      <div className="text-muted small" style={{ fontSize: '11px' }}>
                        <i className="bi bi-calendar-event me-1"></i>
                        Due: {prob.due_date ? new Date(prob.due_date).toLocaleDateString() : 'N/A'}
                      </div>

                      {isClaimed ? (
                        <Link to={`/tasks/${assignment.id}`} className="btn btn-sm btn-outline-success fw-medium">
                          <i className="bi bi-check2 me-1"></i> View Task
                        </Link>
                      ) : (
                        <button
                          className="btn btn-sm btn-primary fw-medium"
                          onClick={() => handleClaim(prob.id, prob.title)}
                          disabled={isClaiming}
                        >
                          {isClaiming ? (
                            <span>
                              <span className="spinner-border spinner-border-sm me-1" role="status" aria-hidden="true"></span>
                              Claiming...
                            </span>
                          ) : (
                            'Claim Problem'
                          )}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default Problems;
