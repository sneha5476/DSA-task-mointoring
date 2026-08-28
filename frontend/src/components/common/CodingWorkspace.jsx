import React, { useEffect, useState } from 'react';
import { listSavedCode, runCode, saveCode, submitCode, evaluateCode } from '../../services/codeApi';

const DEFAULT_CODE = {
  Python: 'def solve():\n    # Write your solution here\n    pass\n\nsolve()\n',
  Java: 'import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        // Write your solution here\n    }\n}\n',
  'C++': '#include <bits/stdc++.h>\nusing namespace std;\n\nint main() {\n    // Write your solution here\n    return 0;\n}\n',
  JavaScript: '// Write your solution here\n',
};

const CodingWorkspace = ({ problemId, onSubmissionPassed, disabled = false }) => {
  const [language, setLanguage] = useState('Python');
  const [sourceCode, setSourceCode] = useState(DEFAULT_CODE.Python);
  const [customInput, setCustomInput] = useState('');
  const [showCustomInput, setShowCustomInput] = useState(false);
  const [output, setOutput] = useState(null);
  const [evaluation, setEvaluation] = useState(null);
  const [savedSolutions, setSavedSolutions] = useState([]);
  const [selectedSavedId, setSelectedSavedId] = useState('');
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [saveSuccess, setSaveSuccess] = useState(false);

  const loadSaved = async () => {
    try {
      const saved = await listSavedCode(problemId);
      setSavedSolutions(saved || []);

      if (saved && saved.length > 0) {
        const latest = saved[0];
        setSelectedSavedId(latest.id);
        if (latest.language) setLanguage(latest.language);
        if (latest.source_code) setSourceCode(latest.source_code);
        return;
      }

      // Fallback: Check task_assignments metadata for previously saved or submitted code
      const { data: { session } } = await supabase.auth.getSession();
      const userId = session?.user?.id;
      if (userId && problemId) {
        const { data: taData } = await supabase
          .from('task_assignments')
          .select('linkedin_url')
          .eq('problem_id', problemId)
          .eq('user_id', userId)
          .maybeSingle();

        if (taData && typeof taData.linkedin_url === 'string' && taData.linkedin_url.trim().startsWith('{')) {
          try {
            const meta = JSON.parse(taData.linkedin_url);
            if (meta.source_code) {
              if (meta.language) setLanguage(meta.language);
              setSourceCode(meta.source_code);
            }
          } catch (e) {}
        }
      }
    } catch (loadError) {
      console.warn('Could not load saved solutions:', loadError?.message);
    }
  };

  useEffect(() => {
    if (problemId) void loadSaved();
  }, [problemId]);

  const handleLanguageChange = (value) => {
    setLanguage(value);
    setSelectedSavedId('');
    setOutput(null);
    setEvaluation(null);
    setError('');
    setSaveSuccess(false);

    // If existing saved solution matches this language, switch to it
    const existingForLang = savedSolutions.find((item) => item.language === value);
    if (existingForLang) {
      setSelectedSavedId(existingForLang.id);
      setSourceCode(existingForLang.source_code);
    } else {
      setSourceCode(DEFAULT_CODE[value] || '');
    }
  };

  const handleRun = async () => {
    setBusy('run');
    setError('');
    setSaveSuccess(false);
    setOutput(null);
    setEvaluation(null);
    try {
      // If there is custom input, just run against custom input
      if (customInput.trim()) {
        const out = await runCode({ language, source_code: sourceCode, custom_input: customInput });
        setOutput(out);
      } else {
        // No custom input → evaluate all test cases and show score (no completion)
        const result = await evaluateCode(problemId, { language, source_code: sourceCode });
        setEvaluation({ ...result, _runOnly: true });
      }
    } catch (runError) {
      setError(runError.message);
      setOutput(null);
    } finally {
      setBusy('');
    }
  };

  const handleSave = async () => {
    setBusy('save');
    setError('');
    setSaveSuccess(false);
    try {
      const saved = await saveCode({
        problem_id: problemId,
        language,
        source_code: sourceCode,
        saved_code_id: selectedSavedId || null,
      });
      if (saved && saved.id) {
        setSelectedSavedId(saved.id);
      }
      await loadSaved();
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 4000);
    } catch (saveError) {
      setError(saveError.message || 'Failed to save solution.');
    } finally {
      setBusy('');
    }
  };

  const handleSubmit = async () => {
    setBusy('submit');
    setError('');
    setSaveSuccess(false);
    setOutput(null);
    setEvaluation(null);
    try {
      // Auto-save solution to ensure full source code is saved in Supabase
      try {
        const saved = await saveCode({
          problem_id: problemId,
          language,
          source_code: sourceCode,
          saved_code_id: selectedSavedId || null,
        });
        if (saved && saved.id) setSelectedSavedId(saved.id);
      } catch (saveErr) {
        console.warn('Auto-save during submit notice:', saveErr.message);
      }

      const result = await submitCode(problemId, { language, source_code: sourceCode });
      setEvaluation({ ...result, _runOnly: false });
      if (result.status === 'Accepted' || result.status === 'PASSED') {
        await onSubmissionPassed?.({ ...result, language, source_code: sourceCode });
      }
    } catch (submitError) {
      setError(submitError.message);
      setEvaluation(null);
    } finally {
      setBusy('');
    }
  };

  const openSaved = (id) => {
    if (!id) {
      setSelectedSavedId('');
      return;
    }
    const saved = savedSolutions.find((item) => item.id === id);
    if (saved) {
      setSelectedSavedId(saved.id);
      setLanguage(saved.language);
      setSourceCode(saved.source_code);
      setOutput(null);
      setEvaluation(null);
      setError('');
      setSaveSuccess(false);
    }
  };

  return (
    <div className="card border-0 shadow-sm mb-4">
      <div className="card-header border-bottom-0 pt-4 pb-0 d-flex justify-content-between align-items-center flex-wrap gap-2">
        <h5 className="fw-bold mb-0" style={{ color: 'var(--text)' }}><i className="bi bi-code-slash me-2"></i>Coding Workspace</h5>
        <div className="d-flex align-items-center gap-2">
          {savedSolutions && savedSolutions.length > 0 && (
            <select
              className="form-select form-select-sm"
              style={{ maxWidth: '210px' }}
              value={selectedSavedId}
              onChange={(e) => openSaved(e.target.value)}
              disabled={Boolean(busy)}
            >
              <option value="">-- Load Saved Solution --</option>
              {savedSolutions.map((item, idx) => (
                <option key={item.id || idx} value={item.id}>
                  {item.language} Draft ({new Date(item.updated_at || item.created_at || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})
                </option>
              ))}
            </select>
          )}
          <select className="form-select form-select-sm" style={{ maxWidth: '140px' }} value={language} onChange={(event) => handleLanguageChange(event.target.value)} disabled={Boolean(busy)}>
            <option>Python</option><option>Java</option><option>C++</option><option>JavaScript</option>
          </select>
        </div>
      </div>
      <div className="card-body p-4">
        {error && <div className="alert alert-danger py-2 small" role="alert"><i className="bi bi-exclamation-triangle-fill me-1"></i>{error}</div>}
        {saveSuccess && <div className="alert alert-success py-2 small" role="alert"><i className="bi bi-check-circle-fill me-1"></i>Code solution saved successfully!</div>}
        {disabled && <div className="alert alert-info py-2 small">Start the task below to unlock the coding workspace.</div>}
        <label className="form-label small fw-medium">Code Editor</label>
        <textarea className="form-control code-editor-textarea mb-3" rows="16" spellCheck="false" value={sourceCode} onChange={(event) => setSourceCode(event.target.value)} disabled={disabled || Boolean(busy)} />
        <div className="mb-3">
          <button
            type="button"
            className="btn btn-sm btn-link text-decoration-none p-0 text-muted d-inline-flex align-items-center gap-1"
            onClick={() => setShowCustomInput(!showCustomInput)}
          >
            <i className={`bi bi-chevron-${showCustomInput ? 'up' : 'down'}`}></i>
            {showCustomInput ? 'Hide Custom Input' : '+ Test with Custom Input'}
          </button>
          {showCustomInput && (
            <textarea
              className="form-control font-monospace mt-2"
              rows="3"
              placeholder="Input passed to your program when running custom test cases..."
              value={customInput}
              onChange={(event) => setCustomInput(event.target.value)}
              disabled={disabled || Boolean(busy)}
            />
          )}
        </div>
        <div className="d-flex flex-wrap gap-2 mb-4">
          <button
            type="button"
            className="btn btn-primary d-inline-flex align-items-center gap-1"
            onClick={handleRun}
            disabled={disabled || Boolean(busy)}
            title="Run test cases without completing the task"
          >
            <i className="bi bi-play-fill"></i>
            {busy === 'run' ? 'Running...' : 'Run'}
          </button>
          <button
            type="button"
            className="btn btn-outline-primary d-inline-flex align-items-center gap-1"
            onClick={handleSave}
            disabled={disabled || Boolean(busy)}
            title="Save draft solution"
          >
            <i className="bi bi-floppy"></i>
            {busy === 'save' ? 'Saving...' : 'Save Solution'}
          </button>
          <button
            type="button"
            className="btn btn-success d-inline-flex align-items-center gap-1 fw-semibold"
            onClick={handleSubmit}
            disabled={disabled || Boolean(busy)}
            title="Submit solution, evaluate all test cases, and mark task as Completed"
          >
            <i className="bi bi-send-check-fill"></i>
            {busy === 'submit' ? 'Submitting...' : 'Submit'}
          </button>
        </div>
        {output && (
          <div className="mb-4">
            <h6 className="fw-bold d-flex align-items-center gap-2 mb-2">
              <span>Output Console</span>
              {output.status === 'success' && (
                <span className="badge bg-success bg-opacity-10 text-success border border-success border-opacity-25 px-2 py-1" style={{ fontSize: '0.75rem' }}>
                  <i className="bi bi-check-circle-fill me-1"></i> Success
                </span>
              )}
            </h6>
            <pre
              className="rounded p-3 mb-0 font-monospace"
              style={{
                whiteSpace: 'pre-wrap',
                minHeight: '80px',
                fontSize: '0.95rem',
                backgroundColor: 'var(--code-bg)',
                color: output.status === 'success' ? 'var(--success)' : 'var(--code-text)',
                border: output.status === 'success' ? '1px solid var(--success)' : '1px solid var(--border)',
              }}
            >
              {output.stdout || output.stderr || output.compiler_error || output.runtime_error || 'No output.'}
            </pre>
          </div>
        )}
        {evaluation && (
          <div className="card border-0 shadow-sm mb-4" style={{ backgroundColor: 'var(--card)' }}>
            <div className={`card-header text-white fw-bold d-flex align-items-center justify-content-between py-3 ${evaluation.status === 'Accepted' ? 'bg-success' : ''}`} style={evaluation.status !== 'Accepted' ? { backgroundColor: 'var(--code-bg)', color: 'var(--code-text)' } : {}}>
              <span className="d-flex align-items-center gap-2">
                <i className={`bi ${evaluation.status === 'Accepted' ? 'bi-check-circle-fill' : 'bi-shield-exclamation'}`}></i>
                {evaluation._runOnly ? 'Test Run Result' : 'Final Evaluation Result'}
              </span>
              <span className={`badge ${evaluation.status === 'Accepted' ? 'bg-white text-success fw-bold px-3 py-2 fs-6' : 'bg-danger'}`}>
                {evaluation.status}
              </span>
            </div>
            <div className="card-body font-monospace p-3" style={{ fontSize: '0.95rem', backgroundColor: 'var(--card)', color: 'var(--text)' }}>
              {evaluation.status === 'Accepted' && evaluation._runOnly && (
                <div
                  className="alert mb-3 py-2 px-3 d-flex align-items-center gap-2 border-0 rounded-3"
                  style={{ backgroundColor: 'rgba(34, 197, 94, 0.12)', color: '#15803d', fontSize: '0.9rem' }}
                >
                  <span style={{ fontSize: '1.2rem' }}>✅</span>
                  <span className="fw-semibold">All test cases passed! Click <strong>Final Submit</strong> to complete this task and save your score.</span>
                </div>
              )}
              {evaluation.status === 'Accepted' && !evaluation._runOnly && (
                <div
                  className="alert mb-3 py-2 px-3 d-flex align-items-center gap-2 border-0 rounded-3"
                  style={{ backgroundColor: 'rgba(34, 197, 94, 0.12)', color: '#15803d', fontSize: '0.9rem' }}
                >
                  <span style={{ fontSize: '1.2rem' }}>🎉</span>
                  <span className="fw-semibold">All test cases passed! Moving you to <strong>Completed Tasks</strong> in a moment...</span>
                </div>
              )}

              <div className="mb-2 fw-semibold" style={{ color: 'var(--text)' }}>
                Test Cases: <span className="fw-bold" style={{ color: evaluation.passed_tests === evaluation.total_tests ? 'var(--success)' : 'var(--danger)' }}>
                  {evaluation.passed_tests}/{evaluation.total_tests} Passed
                </span>
              </div>
              <div className="mb-2 fw-semibold" style={{ color: 'var(--text)' }}>
                Constraints: <span className="fw-bold" style={{ color: evaluation.constraints_passed ? 'var(--success)' : 'var(--danger)' }}>
                  {evaluation.constraints_passed ? '✅ Passed' : '❌ Failed'}
                </span>
              </div>
              <div className="mb-2 fw-semibold" style={{ color: 'var(--text)' }}>
                Time: <span className="fw-bold" style={{ color: evaluation.time_ms <= (evaluation.time_limit_ms || 1000) ? 'var(--success)' : 'var(--danger)' }}>
                  {evaluation.time_ms} ms / {evaluation.time_limit_ms || 1000} ms
                </span>
              </div>
              <div className="mb-3 fw-semibold" style={{ color: 'var(--text)' }}>
                Memory: <span className="fw-bold" style={{ color: evaluation.memory_mb <= (evaluation.memory_limit_mb || 256) ? 'var(--success)' : 'var(--danger)' }}>
                  {evaluation.memory_mb} MB / {evaluation.memory_limit_mb || 256} MB
                </span>
              </div>
              <div className="pt-2 border-top d-flex flex-wrap gap-4 align-items-center">
                <div>
                  <span className="small d-block font-sans-serif" style={{ color: 'var(--text-muted)' }}>Status</span>
                  <span className={`fw-bold fs-5 ${evaluation.status === 'Accepted' ? 'text-success' : 'text-danger'}`}>
                    <i className={`bi ${evaluation.status === 'Accepted' ? 'bi-check-circle-fill me-1' : 'bi-x-circle-fill me-1'}`}></i>
                    {evaluation.status}
                  </span>
                </div>
                <div>
                  <span className="small d-block font-sans-serif" style={{ color: 'var(--text-muted)' }}>Score</span>
                  <span className="fw-bold fs-5 text-success">
                    {evaluation.score}/{evaluation.maximum_score || 5}
                  </span>
                </div>
              </div>

              {evaluation.error_message && (
                <div className="alert alert-danger font-monospace mt-3 p-2 small" style={{ whiteSpace: 'pre-wrap' }}>
                  {evaluation.error_message}
                </div>
              )}

              {evaluation.results && evaluation.results.length > 0 && (
                <div className="mt-3 border-top pt-2">
                  <small className="fw-bold d-block mb-2 font-sans-serif" style={{ color: 'var(--text-muted)' }}>Individual Test Case Results:</small>
                  <div className="row g-2 font-sans-serif">
                    {evaluation.results.map((res) => {
                      const isPassed = Boolean(res.passed) || res.status === 'Passed' || res.status === 'Accepted' || res.status === 'success';
                      return (
                        <div key={res.test_number} className="col-12 col-md-6">
                          <div
                            className={`p-3 rounded-3 border small ${isPassed ? 'bg-success bg-opacity-10 border-success' : 'bg-danger bg-opacity-10 border-danger'}`}
                            style={{
                              borderColor: isPassed ? '#22c55e' : '#ef4444',
                              backgroundColor: isPassed ? 'rgba(34, 197, 94, 0.08)' : 'rgba(239, 68, 68, 0.08)'
                            }}
                          >
                            <div className="d-flex justify-content-between align-items-center mb-1">
                              <span className="fw-bold d-flex align-items-center gap-1" style={{ color: 'var(--text)' }}>
                                <i className={`bi ${isPassed ? 'bi-check-circle-fill text-success' : 'bi-x-circle-fill text-danger'}`}></i>
                                Test Case #{res.test_number} {res.is_visible ? '(Visible)' : '(Hidden)'}
                              </span>
                              <span className={`badge ${isPassed ? 'bg-success' : 'bg-danger'}`}>
                                {res.status || (isPassed ? 'Passed' : 'Failed')}
                              </span>
                            </div>
                            {res.stdout && (
                              <div className="mt-1 font-monospace fw-bold" style={{ fontSize: '0.85rem', color: isPassed ? 'var(--success)' : 'var(--danger)' }}>
                                Output: {res.stdout}
                              </div>
                            )}
                            {res.time_ms > 0 && (
                              <div className="mt-1" style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                                Time: {res.time_ms} ms | Memory: {res.memory_mb} MB
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        <div className="border-top pt-3">
          <h6 className="fw-bold" style={{ color: 'var(--text)' }}>Saved Solutions</h6>
          {savedSolutions.length === 0 ? (
            <p className="small mb-0" style={{ color: 'var(--text-muted)' }}>No saved solutions yet.</p>
          ) : (
            <select className="form-select form-select-sm" value={selectedSavedId} onChange={(event) => openSaved(event.target.value)}>
              <option value="">Open a saved solution...</option>
              {savedSolutions.map((saved) => (
                <option value={saved.id} key={saved.id}>
                  {saved.language} - Saved on {new Date(saved.updated_at || saved.created_at).toLocaleString()}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>
    </div>
  );
};

export default CodingWorkspace;
