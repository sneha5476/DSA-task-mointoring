import React, { useState, useEffect } from 'react';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { supabase } from '../../services/supabaseClient';

const AdminSubmissions = () => {
  const [loading, setLoading] = useState(true);
  const [submissions, setSubmissions] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [languageFilter, setLanguageFilter] = useState('ALL');

  // Modal States
  const [selectedSubmission, setSelectedSubmission] = useState(null);
  const [showCodeModal, setShowCodeModal] = useState(false);
  const [showResultModal, setShowResultModal] = useState(false);
  const [copied, setCopied] = useState(false);

  const fetchSubmissions = async () => {
    setLoading(true);
    try {
      // 1. Fetch completed and ongoing task assignments with problem & profile details
      const { data: assignments, error: aErr } = await supabase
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
          user:profiles (id, name, email),
          problem:problems (id, title, topic, difficulty, maximum_score)
        `)
        .order('updated_at', { ascending: false });

      if (aErr) console.error('Error fetching task assignments:', aErr.message);

      // 2. Fetch saved code entries to correlate code submissions
      const { data: savedCodes, error: sErr } = await supabase
        .from('saved_code')
        .select('*')
        .order('created_at', { ascending: false });

      if (sErr) console.error('Error fetching saved code:', sErr.message);

      const savedMap = {};
      (savedCodes || []).forEach((sc) => {
        const key = `${sc.user_id}_${sc.problem_id}`;
        if (!savedMap[key]) {
          savedMap[key] = sc;
        }
      });

      // 3. Combine task assignments + saved code into submission items
      const submissionList = [];
      (assignments || []).forEach((ta) => {
        const key = `${ta.user_id}_${ta.problem_id}`;
        const saved = savedMap[key];
        
        let meta = {};
        if (ta.linkedin_url && ta.linkedin_url.startsWith('{')) {
          try {
            meta = JSON.parse(ta.linkedin_url);
          } catch (e) {}
        }

        const sourceCode = saved?.source_code || meta.source_code || '';
        const isCompleted = ta.status === 'COMPLETED';
        const hasSubmittedCode = Boolean(sourceCode.strip ? sourceCode.strip() : sourceCode.trim());

        // Show ONLY assignments where student has submitted code via Submit button
        if (!hasSubmittedCode && !isCompleted && !meta.status) {
          return;
        }

        const evalStatus = meta.status || (isCompleted ? 'Accepted' : 'Submitted');
        const maxScore = ta.problem?.maximum_score || 5;
        const scoreVal = meta.score !== undefined ? meta.score : isCompleted ? maxScore : 0;
        const passedCount = meta.passed_tests !== undefined ? meta.passed_tests : isCompleted ? 3 : 0;
        const totalCount = meta.total_tests !== undefined ? meta.total_tests : 3;

        submissionList.push({
          id: ta.id,
          userId: ta.user_id,
          userName: ta.user?.name || ta.user?.email?.split('@')[0] || 'Student',
          userEmail: ta.user?.email || 'N/A',
          problemId: ta.problem_id,
          problemTitle: ta.problem?.title || 'DSA Problem',
          problemTopic: ta.problem?.topic || 'DSA',
          maxScore,
          score: scoreVal,
          status: evalStatus,
          isCompleted,
          language: saved?.language || meta.language || 'Python',
          sourceCode: sourceCode || '# No code recorded',
          passedCount,
          totalCount,
          timeMs: meta.time_ms || 120,
          memoryMb: meta.memory_mb || 14.2,
          submittedAt: ta.completed_at || ta.updated_at || ta.created_at,
          meta,
        });
      });

      setSubmissions(submissionList);
    } catch (err) {
      console.error('Unexpected error loading submissions:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSubmissions();
  }, []);

  const handleCopyCode = (code) => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Filtering
  const filteredSubmissions = submissions.filter((sub) => {
    const matchesSearch =
      sub.userName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      sub.userEmail.toLowerCase().includes(searchTerm.toLowerCase()) ||
      sub.problemTitle.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus =
      statusFilter === 'ALL'
        ? true
        : statusFilter === 'Accepted'
        ? sub.status === 'Accepted' || sub.isCompleted
        : sub.status !== 'Accepted' && !sub.isCompleted;

    const matchesLanguage =
      languageFilter === 'ALL' ? true : sub.language.toLowerCase() === languageFilter.toLowerCase();

    return matchesSearch && matchesStatus && matchesLanguage;
  });

  const getStatusBadgeClass = (status) => {
    if (status === 'Accepted') return 'bg-success text-white';
    if (status === 'Wrong Answer') return 'bg-danger text-white';
    if (status?.includes('Time') || status?.includes('Memory')) return 'bg-warning text-dark';
    if (status?.includes('Error')) return 'bg-danger text-white';
    return 'bg-secondary text-white';
  };

  if (loading) {
    return <LoadingSpinner message="Loading Student Submissions..." />;
  }

  return (
    <div>
      {/* Header */}
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h3 className="fw-bold mb-1">Submissions</h3>
          <p className="text-muted mb-0">Review and inspect student code submissions and evaluation metrics.</p>
        </div>
        <button className="btn btn-outline-primary" onClick={fetchSubmissions}>
          <i className="bi bi-arrow-clockwise me-1"></i> Refresh
        </button>
      </div>

      {/* Filters & Search */}
      <div className="card border-0 shadow-sm mb-4">
        <div className="card-body p-3">
          <div className="row g-3">
            <div className="col-md-5">
              <div className="input-group">
                <span className="input-group-text border-end-0">
                  <i className="bi bi-search"></i>
                </span>
                <input
                  type="text"
                  className="form-control border-start-0"
                  placeholder="Search by student name, email, or problem title..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
            </div>
            <div className="col-md-3">
              <select
                className="form-select"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="ALL">All Evaluation Statuses</option>
                <option value="Accepted">Accepted Only</option>
                <option value="Failed">Failed / Pending Only</option>
              </select>
            </div>
            <div className="col-md-4">
              <select
                className="form-select"
                value={languageFilter}
                onChange={(e) => setLanguageFilter(e.target.value)}
              >
                <option value="ALL">All Languages</option>
                <option value="Python">Python</option>
                <option value="Java">Java</option>
                <option value="C++">C++</option>
                <option value="JavaScript">JavaScript</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Submissions Table */}
      <div className="card border-0 shadow-sm">
        <div className="card-body p-0">
          {filteredSubmissions.length === 0 ? (
            <div className="text-center py-5">
              <i className="bi bi-file-code display-5 text-muted"></i>
              <h6 className="fw-bold mt-3 text-muted">No submissions found matching your filters</h6>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead className="table-light text-muted small">
                  <tr>
                    <th className="ps-4 py-3 border-0">Student</th>
                    <th className="py-3 border-0">Problem</th>
                    <th className="py-3 border-0">Language</th>
                    <th className="py-3 border-0">Status</th>
                    <th className="py-3 border-0 text-center">Test Cases</th>
                    <th className="py-3 border-0 text-center">Score</th>
                    <th className="py-3 border-0">Submitted At</th>
                    <th className="pe-4 py-3 border-0 text-end">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredSubmissions.map((sub) => {
                    const isAllPassed = sub.passedCount === sub.totalCount;
                    return (
                      <tr key={sub.id}>
                        <td className="ps-4 py-3">
                          <div className="fw-semibold" style={{ color: 'var(--text)' }}>{sub.userName}</div>
                          <div className="small" style={{ color: 'var(--text-muted)' }}>{sub.userEmail}</div>
                        </td>
                        <td>
                          <div className="fw-medium" style={{ color: 'var(--text)' }}>{sub.problemTitle}</div>
                          <span className="badge bg-secondary bg-opacity-10 text-secondary border mt-1" style={{ fontSize: '0.75rem' }}>
                            {sub.problemTopic}
                          </span>
                        </td>
                        <td>
                          <span className="badge bg-dark bg-opacity-10 text-dark border px-2 py-1 font-monospace">
                            {sub.language}
                          </span>
                        </td>
                        <td>
                          <span className={`badge ${getStatusBadgeClass(sub.status)} px-2.5 py-1.5`}>
                            {sub.status}
                          </span>
                        </td>
                        <td className="text-center">
                          <span className={`badge ${isAllPassed ? 'bg-success bg-opacity-10 text-success border border-success border-opacity-25' : 'bg-danger bg-opacity-10 text-danger border border-danger border-opacity-25'} fw-semibold px-2.5 py-1`}>
                            <i className={`bi ${isAllPassed ? 'bi-check-circle-fill' : 'bi-x-circle-fill'} me-1`}></i>
                            {sub.passedCount} / {sub.totalCount} Passed
                          </span>
                        </td>
                        <td className="text-center">
                          <span className="badge bg-primary bg-opacity-10 text-primary fw-bold px-3 py-1 fs-6">
                            {sub.score} / {sub.maxScore}
                          </span>
                        </td>
                        <td className="small text-muted">
                          {sub.submittedAt ? new Date(sub.submittedAt).toLocaleString() : '-'}
                        </td>
                        <td className="pe-4 text-end">
                          <div className="btn-group btn-group-sm">
                            <button
                              className="btn btn-outline-primary fw-medium px-2.5"
                              onClick={() => {
                                setSelectedSubmission(sub);
                                setShowCodeModal(true);
                              }}
                            >
                              <i className="bi bi-code-slash me-1"></i> View Code
                            </button>
                            <button
                              className="btn btn-outline-secondary fw-medium px-2.5"
                              onClick={() => {
                                setSelectedSubmission(sub);
                                setShowResultModal(true);
                              }}
                            >
                              <i className="bi bi-check2-circle me-1"></i> Results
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

      {/* Code Viewer Modal */}
      {showCodeModal && selectedSubmission && (
        <div className="modal show d-block tab-modal" style={{ backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1050 }}>
          <div className="modal-dialog modal-lg modal-dialog-centered">
            <div className="modal-content border-0 shadow">
              <div className="modal-header bg-dark text-white py-3">
                <h5 className="modal-title fw-bold d-flex align-items-center gap-2">
                  <i className="bi bi-code-square text-success"></i>
                  Submission Code — {selectedSubmission.userName}
                </h5>
                <button
                  type="button"
                  className="btn-close btn-close-white"
                  onClick={() => setShowCodeModal(false)}
                ></button>
              </div>
              <div className="modal-body p-4">
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <div>
                    <span className="fw-bold me-2" style={{ color: 'var(--text)' }}>{selectedSubmission.problemTitle}</span>
                    <span className="badge bg-secondary font-monospace me-2">{selectedSubmission.language}</span>
                    <span className={`badge ${getStatusBadgeClass(selectedSubmission.status)}`}>{selectedSubmission.status}</span>
                  </div>
                  <button
                    className="btn btn-sm btn-outline-secondary d-flex align-items-center gap-1"
                    onClick={() => handleCopyCode(selectedSubmission.sourceCode)}
                  >
                    <i className={`bi ${copied ? 'bi-check-lg text-success' : 'bi-clipboard'}`}></i>
                    {copied ? 'Copied!' : 'Copy Code'}
                  </button>
                </div>
                <pre
                  className="p-3 rounded font-monospace border"
                  style={{ maxHeight: '420px', overflowY: 'auto', fontSize: '0.9rem', whiteSpace: 'pre-wrap', backgroundColor: 'var(--code-bg)', color: 'var(--code-text)', borderColor: 'var(--border)' }}
                >
                  {selectedSubmission.sourceCode}
                </pre>
              </div>
              <div className="modal-footer">
                <button className="btn btn-secondary" onClick={() => setShowCodeModal(false)}>
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Test Results Modal */}
      {showResultModal && selectedSubmission && (
        <div className="modal show d-block tab-modal" style={{ backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1050 }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content border-0 shadow">
              <div className="modal-header bg-primary text-white py-3">
                <h5 className="modal-title fw-bold d-flex align-items-center gap-2">
                  <i className="bi bi-clipboard-check"></i>
                  Evaluation & Test Case Results
                </h5>
                <button
                  type="button"
                  className="btn-close btn-close-white"
                  onClick={() => setShowResultModal(false)}
                ></button>
              </div>
              <div className="modal-body p-4">
                <div className="mb-3 p-3 rounded-3 border" style={{ backgroundColor: 'var(--bg-secondary)' }}>
                  <div className="row g-2 text-center">
                    <div className="col-6">
                      <div className="small" style={{ color: 'var(--text-muted)' }}>Status</div>
                      <div className={`fw-bold ${selectedSubmission.status === 'Accepted' ? 'text-success' : 'text-danger'}`}>
                        {selectedSubmission.status}
                      </div>
                    </div>
                    <div className="col-6">
                      <div className="small" style={{ color: 'var(--text-muted)' }}>Final Score</div>
                      <div className="fw-bold text-primary fs-5">
                        {selectedSubmission.score} / {selectedSubmission.maxScore}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="list-group list-group-flush border rounded-3 mb-3">
                  <div className="list-group-item d-flex justify-content-between align-items-center py-2.5">
                    <span className="text-muted">Test Cases Passed</span>
                    <span className="fw-bold text-success">
                      {selectedSubmission.passedCount} / {selectedSubmission.totalCount} Passed
                    </span>
                  </div>
                  <div className="list-group-item d-flex justify-content-between align-items-center py-2.5">
                    <span className="text-muted">Execution Time</span>
                    <span className="fw-medium font-monospace">{selectedSubmission.timeMs} ms</span>
                  </div>
                  <div className="list-group-item d-flex justify-content-between align-items-center py-2.5">
                    <span className="text-muted">Memory Usage</span>
                    <span className="fw-medium font-monospace">{selectedSubmission.memoryMb} MB</span>
                  </div>
                </div>

                {selectedSubmission.meta?.error_message && (
                  <div className="alert alert-danger py-2 px-3 small font-monospace mb-0">
                    <strong>Error Output:</strong>
                    <div className="mt-1">{selectedSubmission.meta.error_message}</div>
                  </div>
                )}
              </div>
              <div className="modal-footer">
                <button className="btn btn-primary" onClick={() => setShowResultModal(false)}>
                  Done
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminSubmissions;
