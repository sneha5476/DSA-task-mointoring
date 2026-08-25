import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';

const ForgotPassword = () => {
  const { resetPassword } = useAuth();
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);

    try {
      const { error } = await resetPassword(email);
      if (error) {
        setErrorMsg(error.message);
      } else {
        setSubmitted(true);
      }
    } catch (err) {
      setErrorMsg(err.message || 'Failed to send password reset email.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-vh-100 d-flex align-items-center justify-content-center bg-light px-3">
      <div className="card border-0 shadow-lg rounded-4" style={{ maxWidth: '400px', width: '100%' }}>
        <div className="card-body p-4 p-md-5 text-center">
          <div className="d-inline-flex align-items-center justify-content-center bg-primary bg-opacity-10 text-primary rounded-circle mb-4" style={{ width: '60px', height: '60px' }}>
            <i className={`bi fs-2 ${submitted ? 'bi-envelope-check' : 'bi-key'}`}></i>
          </div>
          
          <h4 className="fw-bold mb-2">{submitted ? 'Check your email' : 'Reset Password'}</h4>
          <p className="text-muted small mb-4">
            {submitted 
              ? 'We have sent password reset instructions to your email.'
              : 'Enter your email address and we will send you a link to reset your password.'}
          </p>

          {errorMsg && (
            <div className="alert alert-danger py-2 px-3 small rounded-3 mb-3 text-start" role="alert">
              <i className="bi bi-exclamation-triangle-fill me-2"></i>
              {errorMsg}
            </div>
          )}

          {!submitted ? (
            <form onSubmit={handleSubmit} className="text-start">
              <div className="mb-4">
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
              <button
                type="submit"
                className="btn btn-primary w-100 mb-3 fw-medium"
                disabled={loading}
              >
                {loading ? 'Sending...' : 'Send Reset Link'}
              </button>
            </form>
          ) : (
            <button type="button" className="btn btn-primary w-100 mb-3 fw-medium" onClick={() => setSubmitted(false)}>Resend Email</button>
          )}

          <Link to="/login" className="text-decoration-none small fw-medium text-muted d-flex align-items-center justify-content-center gap-2 mt-3">
            <i className="bi bi-arrow-left"></i> Back to Login
          </Link>
        </div>
      </div>
    </div>
  );
};

export default ForgotPassword;
