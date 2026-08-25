import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';

const Register = () => {
  const navigate = useNavigate();
  const { signUp, signInWithGoogle } = useAuth();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const handleRegister = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (password !== confirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }

    if (password.length < 6) {
      setErrorMsg('Password must be at least 6 characters long.');
      return;
    }

    setLoading(true);

    try {
      const { data, error } = await signUp(email, password, fullName);

      if (error) {
        setErrorMsg(error.message);
        setLoading(false);
        return;
      }

      if (data?.user) {
        setSuccessMsg('Account created successfully! Redirecting to login...');
        setTimeout(() => {
          navigate('/login');
        }, 1500);
      }
    } catch (err) {
      setErrorMsg(err.message || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setErrorMsg('');
    try {
      const { error } = await signInWithGoogle();
      if (error) {
        if (error.message?.includes('provider is not enabled') || error.status === 400) {
          setErrorMsg('Google Sign-In is not enabled in your Supabase project settings. Please register with Email & Password, or enable Google under Authentication -> Providers in Supabase Dashboard.');
        } else {
          setErrorMsg(error.message);
        }
      }
    } catch (err) {
      if (err.message?.includes('provider is not enabled')) {
        setErrorMsg('Google Sign-In is not enabled in your Supabase project settings. Please register with Email & Password, or enable Google under Authentication -> Providers in Supabase Dashboard.');
      } else {
        setErrorMsg(err.message || 'Google Sign-In failed.');
      }
    }
  };

  return (
    <div className="min-vh-100 d-flex align-items-center justify-content-center bg-light px-3 py-4">
      <div className="card border-0 shadow-lg rounded-4" style={{ maxWidth: '450px', width: '100%' }}>
        <div className="card-body p-4 p-md-5">
          <div className="text-center mb-4">
            <h4 className="fw-bold">Create Account</h4>
            <p className="text-muted small">Join DSA Task Monitor today</p>
          </div>

          {errorMsg && (
            <div className="alert alert-danger py-2 px-3 small rounded-3 mb-3" role="alert">
              <i className="bi bi-exclamation-triangle-fill me-2"></i>
              {errorMsg}
            </div>
          )}

          {successMsg && (
            <div className="alert alert-success py-2 px-3 small rounded-3 mb-3" role="alert">
              <i className="bi bi-check-circle-fill me-2"></i>
              {successMsg}
            </div>
          )}

          <form onSubmit={handleRegister}>
            <div className="mb-3">
              <label className="form-label fw-medium small">Full Name</label>
              <input
                type="text"
                className="form-control"
                placeholder="John Doe"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
            </div>

            <div className="mb-3">
              <label className="form-label fw-medium small">Email address</label>
              <input
                type="email"
                className="form-control"
                placeholder="name@example.com"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            
            <div className="mb-3">
              <label className="form-label fw-medium small">Password</label>
              <input
                type="password"
                className="form-control"
                placeholder="Create a password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            <div className="mb-4">
              <label className="form-label fw-medium small">Confirm Password</label>
              <input
                type="password"
                className="form-control"
                placeholder="Confirm your password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary w-100 mb-3 fw-medium"
              disabled={loading}
            >
              {loading ? (
                <span>
                  <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                  Creating Account...
                </span>
              ) : (
                'Create Account'
              )}
            </button>
            
            <div className="position-relative mb-4 text-center">
              <hr className="text-muted" />
              <span className="position-absolute top-50 start-50 translate-middle bg-white px-2 small text-muted">Or continue with</span>
            </div>

            <button
              type="button"
              className="btn btn-outline-dark w-100 mb-4 fw-medium d-flex align-items-center justify-content-center gap-2"
              onClick={handleGoogleSignIn}
            >
              <i className="bi bi-google text-danger"></i> Google
            </button>

            <p className="text-center small text-muted mb-0">
              Already have an account? <Link to="/login" className="text-decoration-none fw-medium">Sign in</Link>
            </p>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Register;
