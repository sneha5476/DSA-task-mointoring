import React, { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import StatusBadge from '../../components/ui/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { useAuth } from '../../hooks/useAuth';
import { supabase } from '../../services/supabaseClient';

const MyTasks = () => {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [loading, setLoading] = useState(true);
  const [tasks, setTasks] = useState([]);
  
  const currentFilter = searchParams.get('status') || 'ALL';

  useEffect(() => {
    const fetchMyTasks = async () => {
      if (!user) return;
      setLoading(true);

      try {
        const { data, error } = await supabase
          .from('task_assignments')
          .select(`
            id,
            status,
            progress,
            created_at,
            problem:problems (
              id,
              title,
              topic,
              difficulty,
              description,
              due_date
            )
          `)
          .eq('user_id', user.id)
          .order('created_at', { ascending: false });

        if (error) console.error('Error fetching my tasks:', error.message);
        setTasks(data || []);
      } catch (err) {
        console.error('Unexpected error loading tasks:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchMyTasks();
  }, [user]);

  const handleTabChange = (status) => {
    if (status === 'ALL') {
      searchParams.delete('status');
      setSearchParams(searchParams);
    } else {
      setSearchParams({ status });
    }
  };

  const filteredTasks = tasks.filter((task) => {
    if (currentFilter === 'ALL') return true;
    return task.status === currentFilter;
  });

  const diffColor = (d) => (d === 'HARD' ? 'danger' : d === 'MEDIUM' ? 'warning' : 'success');
  const diffLabel = (d) => (d ? d.charAt(0) + d.slice(1).toLowerCase() : '');

  if (loading) {
    return <LoadingSpinner message="Loading your claimed tasks..." />;
  }

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-2">
        <div>
          <h3 className="fw-bold mb-1">My Tasks</h3>
          <p className="text-muted mb-0">Manage and track your claimed DSA problems.</p>
        </div>
        <Link to="/problems" className="btn btn-primary">
          <i className="bi bi-plus-lg me-2"></i>Claim a Problem
        </Link>
      </div>

      {/* Filter Tabs */}
      <div className="card border-0 shadow-sm mb-4">
        <div className="card-body p-2">
          <div className="nav nav-pills nav-justified gap-2">
            {[
              { id: 'ALL', label: 'All Tasks', icon: 'list-task' },
              { id: 'UNCOMPLETED', label: 'Uncompleted', icon: 'clock-history' },
              { id: 'ONGOING', label: 'Ongoing', icon: 'play-circle' },
              { id: 'COMPLETED', label: 'Completed', icon: 'check2-circle' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={`nav-link d-flex align-items-center justify-content-center gap-2 fw-medium ${currentFilter === tab.id ? 'active' : 'text-secondary'}`}
                onClick={() => handleTabChange(tab.id)}
              >
                <i className={`bi bi-${tab.icon}`}></i>
                {tab.label}
                <span className={`badge ${currentFilter === tab.id ? 'bg-white text-primary' : 'bg-secondary bg-opacity-10 text-secondary'} ms-1`}>
                  {tab.id === 'ALL' ? tasks.length : tasks.filter((t) => t.status === tab.id).length}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {filteredTasks.length === 0 ? (
        <div className="card border-0 shadow-sm">
          <div className="card-body text-center py-5">
            <i className="bi bi-person-workspace display-4 text-muted"></i>
            <h5 className="fw-bold mt-3">
              {currentFilter === 'ALL' ? 'No Tasks Found' : `No ${currentFilter.toLowerCase()} tasks`}
            </h5>
            <p className="text-muted mb-4">
              {currentFilter === 'ALL'
                ? "You haven't claimed any DSA problems yet. Browse available problems and start solving!"
                : `You currently have no tasks with status "${currentFilter}".`}
            </p>
            <Link to="/problems" className="btn btn-primary">Browse Available Problems</Link>
          </div>
        </div>
      ) : (
        <div className="row g-4">
          {filteredTasks.map((task) => (
            <div className="col-md-6 col-xl-4" key={task.id}>
              <div className="card border-0 shadow-sm h-100">
                <div className="card-body d-flex flex-column">
                  <div className="d-flex justify-content-between align-items-start mb-3">
                    <StatusBadge status={task.status === 'UNCOMPLETED' ? 'Not Started' : task.status === 'ONGOING' ? 'Ongoing' : 'Completed'} />
                    <span className={`badge bg-${diffColor(task.problem?.difficulty)} bg-opacity-10 text-${diffColor(task.problem?.difficulty)} border-0`}>
                      {diffLabel(task.problem?.difficulty)}
                    </span>
                  </div>

                  <h5 className="card-title fw-bold">{task.problem?.title}</h5>
                  <p className="card-text text-muted small flex-grow-1" style={{ overflow: 'hidden', textOverflow: 'ellipsis', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>
                    {task.problem?.description}
                  </p>

                  <div className="mb-1 mt-auto">
                    <span className="badge bg-secondary bg-opacity-10 text-secondary border mb-2">{task.problem?.topic}</span>
                  </div>

                  <div className="d-flex justify-content-between align-items-center mt-3 pt-3 border-top">
                    <div className="text-muted small" style={{ fontSize: '11px' }}>
                      <i className="bi bi-calendar-x me-1"></i>
                      Due: {task.problem?.due_date ? new Date(task.problem.due_date).toLocaleDateString() : '-'}
                    </div>
                    <Link to={`/tasks/${task.id}`} className="btn btn-sm btn-primary">
                      {task.status === 'UNCOMPLETED' ? 'Start Task' : 'View Task'}
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default MyTasks;
