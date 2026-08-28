import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '../../services/supabaseClient';
import PasswordInput from '../../components/common/PasswordInput';

const MIN_PASSWORD_LENGTH = 6;

const UpdatePassword = () => {
  const navigate = useNavigate();
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [hasRecoverySession, setHasRecoverySession] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    let isMounted = true;

    const checkRecoverySession = async () => {
      const params = new URLSearchParams(`${window.location.search}${window.location.hash.replace('#', '&')}`);
      const recoveryError = params.get('error_description') || params.get('error');
      if (recoveryError) {
        if (isMounted) {
          setErrorMsg(decodeURIComponent(recoveryError.replace(/\+/g, ' ')));
          setCheckingSession(false);
        }
        return;
      }

      const { data, error } = await supabase.auth.getSession();
      if (isMounted) {
        setHasRecoverySession(Boolean(data.session) && !error);
        setCheckingSession(false);
        if (error) setErrorMsg(error.message);
      }
    };

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY' && isMounted) {
        setHasRecoverySession(Boolean(session));
        setCheckingSession(false);
        setErrorMsg('');
      }
    });

    void checkRecoverySession();
    return () => {
      isMounted = false;
      subscription?.unsubscribe();
    };
  }, []);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!hasRecoverySession) {
      setErrorMsg('This password reset link is invalid or has expired. Please request a new link.');
      return;
    }
    if (!newPassword || !confirmPassword) {
      setErrorMsg('Please enter and confirm your new password.');
      return;
    }
    if (newPassword.length < MIN_PASSWORD_LENGTH) {
      setErrorMsg(`Password must be at least ${MIN_PASSWORD_LENGTH} characters long.`);
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }

    setSaving(true);
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) {
      setErrorMsg(error.message);
      setSaving(false);
      return;
    }

    setSuccessMsg('Password updated successfully. Redirecting to sign in...');
    await supabase.auth.signOut();
    window.setTimeout(() => navigate('/login', { replace: true }), 1500);
  };

  return (
    <div className="min-vh-100 d-flex align-items-center justify-content-center bg-light px-3">
      <div className="card border-0 shadow-lg rounded-4" style={{ maxWidth: '400px', width: '100%' }}>
        <div className="card-body p-4 p-md-5">
          <div className="text-center mb-4">
            <div className="d-inline-flex align-items-center justify-content-center bg-primary bg-opacity-10 text-primary rounded-circle mb-3" style={{ width: '60px', height: '60px' }}>
              <i className="bi bi-shield-lock fs-2"></i>
            </div>
            <h4 className="fw-bold">Update Password</h4>
            <p className="text-muted small">Choose a new password for your account.</p>
          </div>

          {checkingSession ? <p className="text-muted small text-center">Verifying reset link...</p> : (
            <>
              {errorMsg && <div className="alert alert-danger py-2 px-3 small rounded-3" role="alert">{errorMsg}</div>}
              {successMsg && <div className="alert alert-success py-2 px-3 small rounded-3" role="status">{successMsg}</div>}
              <form onSubmit={handleSubmit}>
                <div className="mb-3">
                  <label className="form-label fw-medium small">New Password</label>
                  <PasswordInput required minLength={MIN_PASSWORD_LENGTH} value={newPassword} onChange={(event) => setNewPassword(event.target.value)} disabled={!hasRecoverySession || saving} />
                </div>
                <div className="mb-4">
                  <label className="form-label fw-medium small">Confirm New Password</label>
                  <PasswordInput required minLength={MIN_PASSWORD_LENGTH} value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} disabled={!hasRecoverySession || saving} />
                </div>
                <button type="submit" className="btn btn-primary w-100 fw-medium" disabled={!hasRecoverySession || saving || Boolean(successMsg)}>{saving ? 'Updating...' : 'Update Password'}</button>
              </form>
            </>
          )}
          <Link to="/login" className="text-decoration-none small fw-medium text-muted d-flex align-items-center justify-content-center gap-2 mt-4"><i className="bi bi-arrow-left"></i> Back to Login</Link>
        </div>
      </div>
    </div>
  );
};

export default UpdatePassword;