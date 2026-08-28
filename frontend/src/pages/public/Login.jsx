import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { supabase } from '../../services/supabaseClient';
import PasswordInput from '../../components/common/PasswordInput';

const Login = () => {
  const navigate = useNavigate();
  const { signIn, signInWithGoogle } = useAuth();
  
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');

    try {
      const { data, error } = await signIn(email, password);
      if (error) {
        setErrorMsg(error.message);
        setLoading(false);
        return;
      }

      if (data?.user) {
        const { data: profileData } = await supabase
          .from('profiles')
          .select('role')
          .eq('id', data.user.id)
          .single();

        if (profileData?.role === 'ADMIN') {
          navigate('/admin/dashboard');
        } else {
          navigate('/dashboard');
        }
      }
    } catch (err) {
      setErrorMsg(err.message || 'Failed to sign in.');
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
          setErrorMsg('Google Sign-In is not enabled in your Supabase project settings. Please sign in with Email & Password, or enable Google under Authentication -> Providers in Supabase Dashboard.');
        } else {
          setErrorMsg(error.message);
        }
      }
    } catch (err) {
      if (err.message?.includes('provider is not enabled')) {
        setErrorMsg('Google Sign-In is not enabled in your Supabase project settings. Please sign in with Email & Password, or enable Google under Authentication -> Providers in Supabase Dashboard.');
      } else {
        setErrorMsg(err.message || 'Google Sign-In failed.');
      }
    }
  };

  return (
    <div className="min-vh-100 d-flex align-items-center justify-content-center bg-light px-3">
      <div className="card border-0 shadow-lg rounded-4" style={{ maxWidth: '400px', width: '100%' }}>
        <div className="card-body p-4 p-md-5">
          <div className="text-center mb-4">
            <div className="d-inline-flex align-items-center justify-content-center bg-primary bg-opacity-10 text-primary rounded-circle mb-3" style={{ width: '60px', height: '60px' }}>
              <i className="bi bi-kanban fs-2"></i>
            </div>
            <h4 className="fw-bold">Welcome Back</h4>
            <p className="text-muted small">Sign in to continue to DSA Task Monitor</p>
          </div>

          {errorMsg && (
            <div className="alert alert-danger py-2 px-3 small rounded-3 mb-3" role="alert">
              <i className="bi bi-exclamation-triangle-fill me-2"></i>
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleLogin}>
            <div className="mb-3">
              <label className="form-label fw-medium small">Email address</label>
              <input
                type="email"
                name="email"
                className="form-control"
                placeholder="name@example.com"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            
            <div className="mb-4">
              <div className="d-flex justify-content-between align-items-center mb-1">
                <label className="form-label fw-medium small mb-0">Password</label>
                <Link to="/forgot-password" className="small text-decoration-none">Forgot password?</Link>
              </div>
              <PasswordInput
                name="password"
                placeholder="Enter your password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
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
                  Signing in...
                </span>
              ) : (
                'Sign In'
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
              Don't have an account? <Link to="/register" className="text-decoration-none fw-medium">Create one</Link>
            </p>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Login;
