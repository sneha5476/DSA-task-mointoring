import React, { useState, useEffect } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { supabase } from '../../services/supabaseClient';
import LoadingSpinner from '../../components/common/LoadingSpinner';

const Leaderboard = () => {
  const { user, profile } = useAuth();
  const [loading, setLoading] = useState(true);
  const [rankedUsers, setRankedUsers] = useState([]);
  const [currentUserStats, setCurrentUserStats] = useState(null);

  const fetchLeaderboard = async () => {
    setLoading(true);
    try {
      // 1. Fetch all user profiles (role USER)
      const { data: profiles, error: profError } = await supabase
        .from('profiles')
        .select('id, name, email, role')
        .eq('role', 'USER');

      if (profError) console.error('Error fetching profiles:', profError.message);

      // 2. Fetch all completed task assignments with problem maximum_score
      const { data: assignments, error: assignError } = await supabase
        .from('task_assignments')
        .select(`
          id,
          user_id,
          status,
          linkedin_url,
          problem:problems (
            id,
            title,
            difficulty,
            maximum_score
          )
        `)
        .eq('status', 'COMPLETED');

      if (assignError) console.error('Error fetching assignments:', assignError.message);

      // 3. Aggregate points & completed problems per user
      const usersList = (profiles || []).map((prof) => {
        const userCompleted = (assignments || []).filter((a) => a.user_id === prof.id);
        const completedCount = userCompleted.length;
        const totalPoints = userCompleted.reduce((sum, a) => {
          let itemScore = null;
          if (a.linkedin_url && a.linkedin_url.startsWith('{')) {
            try {
              const meta = JSON.parse(a.linkedin_url);
              if (meta.score !== undefined && meta.score !== null) {
                itemScore = meta.score;
              }
            } catch (e) {}
          }
          if (itemScore === undefined || itemScore === null) {
            itemScore = a.problem?.maximum_score || 5;
          }
          return sum + Number(itemScore);
        }, 0);

        return {
          id: prof.id,
          name: prof.name || prof.email?.split('@')[0] || 'Student',
          email: prof.email,
          completedProblems: completedCount,
          points: totalPoints,
        };
      });

      // 4. Sort descending by points, then completedProblems, then name
      usersList.sort((a, b) => {
        if (b.points !== a.points) return b.points - a.points;
        if (b.completedProblems !== a.completedProblems) return b.completedProblems - a.completedProblems;
        return a.name.localeCompare(b.name);
      });

      // 5. Assign sequential ranks
      const ranked = usersList.map((u, index) => ({
        ...u,
        rank: index + 1,
      }));

      setRankedUsers(ranked);

      // Find logged-in user stats if logged in
      if (user) {
        const myStats = ranked.find((u) => u.id === user.id);
        if (myStats) {
          setCurrentUserStats(myStats);
        } else {
          setCurrentUserStats({
            id: user.id,
            name: profile?.name || user.email?.split('@')[0] || 'You',
            email: user.email,
            rank: ranked.length + 1,
            completedProblems: 0,
            points: 0,
          });
        }
      }
    } catch (err) {
      console.error('Unexpected error loading leaderboard:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeaderboard();
  }, [user]);

  if (loading) {
    return <LoadingSpinner message="Loading leaderboard rankings..." />;
  }

  const top1 = rankedUsers[0] || null;
  const top2 = rankedUsers[1] || null;
  const top3 = rankedUsers[2] || null;

  return (
    <div>
      {/* Page Header */}
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h3 className="fw-bold mb-1">Leaderboard</h3>
          <p className="text-muted mb-0">Overall user rankings based on total points earned from completed tasks.</p>
        </div>
      </div>

      {/* Logged-in User Summary Card (User Side Only) */}
      {profile?.role !== 'ADMIN' && currentUserStats && (
        <div className="card border-0 shadow-sm mb-4 border-start border-4 border-primary" style={{ backgroundColor: 'var(--primary-light)' }}>
          <div className="card-body p-4">
            <div className="row align-items-center text-center text-md-start g-3">
              <div className="col-md-4">
                <div className="d-flex align-items-center gap-3 justify-content-center justify-content-md-start">
                  <div className="rounded-circle bg-primary text-white d-flex align-items-center justify-content-center fw-bold fs-4" style={{ width: '52px', height: '52px' }}>
                    #{currentUserStats.rank}
                  </div>
                  <div>
                    <span className="small text-uppercase fw-semibold" style={{ color: 'var(--text-secondary)' }}>Your Rank</span>
                    <h4 className="fw-bold mb-0" style={{ color: 'var(--text-primary)' }}>#{currentUserStats.rank}</h4>
                  </div>
                </div>
              </div>
              <div className="col-6 col-md-4 border-start-md">
                <span className="small text-uppercase fw-semibold" style={{ color: 'var(--text-secondary)' }}>Your Points</span>
                <h4 className="fw-bold text-primary mb-0">{currentUserStats.points} pts</h4>
              </div>
              <div className="col-6 col-md-4 border-start-md">
                <span className="small text-uppercase fw-semibold" style={{ color: 'var(--text-secondary)' }}>Completed Problems</span>
                <h4 className="fw-bold text-success mb-0">{currentUserStats.completedProblems}</h4>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Top 3 Podium */}
      {rankedUsers.length > 0 && (
        <div className="row justify-content-center align-items-end mb-5 g-3">
          {/* #2 Silver (Left) */}
          {top2 && (
            <div className="col-12 col-md-4 order-2 order-md-1">
              <div className="card border-0 shadow-sm text-center p-4 h-100 position-relative rounded-3 border-top border-4 border-secondary" style={{ backgroundColor: 'var(--card)' }}>
                <div className="position-absolute top-0 start-50 translate-middle">
                  <span className="badge bg-secondary rounded-circle p-2 fs-6 shadow-sm">#2</span>
                </div>
                <div className="mt-3">
                  <i className="bi bi-award-fill display-5 text-secondary"></i>
                  <h5 className="fw-bold mt-2 mb-1 text-truncate" style={{ color: 'var(--heading-color)' }}>{top2.name}</h5>
                  <div className="text-primary fw-bold fs-4">{top2.points} <small className="fs-6" style={{ color: 'var(--text-muted)' }}>Points</small></div>
                  <span className="badge border mt-2 px-3 py-1" style={{ backgroundColor: 'var(--bg-secondary)', color: 'var(--text-primary)' }}>{top2.completedProblems} Completed</span>
                </div>
              </div>
            </div>
          )}

          {/* #1 Gold (Middle / Higher) */}
          {top1 && (
            <div className="col-12 col-md-4 order-1 order-md-2 mb-3 mb-md-0">
              <div className="card border-0 shadow text-center p-4 position-relative rounded-3 border-top border-4 border-warning" style={{ backgroundColor: 'var(--card)', transform: 'scale(1.04)', zIndex: 2 }}>
                <div className="position-absolute top-0 start-50 translate-middle">
                  <span className="badge rounded-circle p-2 fs-5 shadow" style={{ backgroundColor: 'var(--warning)', color: '#000' }}>#1</span>
                </div>
                <div className="mt-2">
                  <i className="bi bi-trophy-fill display-4 text-warning"></i>
                  <h4 className="fw-bold mt-2 mb-1 text-truncate" style={{ color: 'var(--heading-color)' }}>{top1.name}</h4>
                  <div className="text-warning fw-bold fs-3">{top1.points} <small className="fs-6" style={{ color: 'var(--text-muted)' }}>Points</small></div>
                  <span className="badge mt-2 px-3 py-2 fw-bold border" style={{ backgroundColor: 'var(--warning-bg)', color: 'var(--warning-text)', borderColor: 'var(--warning)' }}>
                    <i className="bi bi-star-fill text-warning me-1"></i>
                    {top1.completedProblems} Completed
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* #3 Bronze (Right) */}
          {top3 && (
            <div className="col-12 col-md-4 order-3 order-md-3">
              <div className="card border-0 shadow-sm text-center p-4 h-100 position-relative rounded-3 border-top border-4" style={{ backgroundColor: 'var(--card)', borderColor: '#cd7f32' }}>
                <div className="position-absolute top-0 start-50 translate-middle">
                  <span className="badge text-white rounded-circle p-2 fs-6 shadow-sm" style={{ backgroundColor: '#cd7f32' }}>#3</span>
                </div>
                <div className="mt-3">
                  <i className="bi bi-award display-5" style={{ color: '#cd7f32' }}></i>
                  <h5 className="fw-bold mt-2 mb-1 text-truncate" style={{ color: 'var(--heading-color)' }}>{top3.name}</h5>
                  <div className="fw-bold fs-4" style={{ color: '#cd7f32' }}>{top3.points} <small className="fs-6" style={{ color: 'var(--text-muted)' }}>Points</small></div>
                  <span className="badge border mt-2 px-3 py-1" style={{ backgroundColor: 'var(--bg-secondary)', color: 'var(--text-primary)' }}>{top3.completedProblems} Completed</span>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Complete Ranking Table */}
      <div className="card border-0 shadow-sm">
        <div className="card-header py-3 border-0 d-flex justify-content-between align-items-center" style={{ backgroundColor: 'var(--card)' }}>
          <h5 className="fw-bold mb-0" style={{ color: 'var(--heading-color)' }}>
            <i className="bi bi-list-ol me-2 text-primary"></i>
            Complete Leaderboard Ranking
          </h5>
          <span className="badge border" style={{ backgroundColor: 'var(--bg-secondary)', color: 'var(--text-secondary)' }}>{rankedUsers.length} Users</span>
        </div>
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead className="table-light">
              <tr>
                <th style={{ width: '90px' }} className="text-center">Rank</th>
                <th>User Name</th>
                <th className="text-center">Completed Problems</th>
                <th className="text-end pe-4">Points</th>
              </tr>
            </thead>
            <tbody>
              {rankedUsers.length === 0 ? (
                <tr>
                  <td colSpan="4" className="text-center py-5" style={{ color: 'var(--text-muted)' }}>
                    <i className="bi bi-trophy display-4 d-block mb-2 text-muted"></i>
                    No users registered on the leaderboard yet.
                  </td>
                </tr>
              ) : (
                rankedUsers.map((u) => {
                  const isCurrentUser = user && u.id === user.id;
                  return (
                    <tr
                      key={u.id}
                      style={isCurrentUser ? { backgroundColor: 'var(--primary-light)', fontWeight: '600' } : {}}
                    >
                      <td className="text-center">
                        <span
                          className={`badge ${
                            u.rank === 1
                              ? 'bg-warning text-dark'
                              : u.rank === 2
                              ? 'bg-secondary'
                              : u.rank === 3
                              ? 'text-white'
                              : 'border'
                          }`}
                          style={
                            u.rank === 3
                              ? { backgroundColor: '#cd7f32' }
                              : u.rank > 3
                              ? { backgroundColor: 'var(--bg-secondary)', color: 'var(--text-primary)' }
                              : {}
                          }
                        >
                          #{u.rank}
                        </span>
                      </td>
                      <td>
                        <span className="me-2" style={{ color: 'var(--text-primary)' }}>{u.name}</span>
                        {isCurrentUser && (
                          <span className="badge bg-primary ms-1">You</span>
                        )}
                      </td>
                      <td className="text-center">
                        <span className="badge border-0 px-3 py-1 fw-medium" style={{ backgroundColor: 'var(--success-bg)', color: 'var(--success-text)' }}>
                          {u.completedProblems}
                        </span>
                      </td>
                      <td className="text-end pe-4 fw-bold text-primary">
                        {u.points}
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
  );
};

export default Leaderboard;
