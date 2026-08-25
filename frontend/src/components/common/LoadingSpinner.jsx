const LoadingSpinner = ({ fullPage = true, message = 'Loading...' }) => {
  if (fullPage) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'var(--bg)',
          gap: '16px',
        }}
      >
        <div
          className="spinner-border"
          style={{ color: 'var(--primary)', width: '40px', height: '40px', borderWidth: '3px' }}
          role="status"
        />
        <p style={{ color: 'var(--text-muted)', fontSize: '14px', margin: 0 }}>{message}</p>
      </div>
    );
  }
  return (
    <div className="d-flex align-items-center gap-2 py-3 justify-content-center">
      <div
        className="spinner-border spinner-border-sm"
        style={{ color: 'var(--primary)' }}
        role="status"
      />
      <span style={{ color: 'var(--text-muted)', fontSize: '13px' }}>{message}</span>
    </div>
  );
};

export default LoadingSpinner;
