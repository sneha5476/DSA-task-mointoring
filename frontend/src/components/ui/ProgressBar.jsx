import React from 'react';

const ProgressBar = ({ progress, showLabel = true, size = 'md' }) => {
  const percentage = Math.max(0, Math.min(100, progress || 0));
  
  let color = 'primary';
  if (percentage === 100) color = 'success';
  else if (percentage > 0) color = 'primary';
  else color = 'secondary';
  
  const height = size === 'sm' ? '4px' : size === 'lg' ? '12px' : '8px';

  return (
    <div className="d-flex align-items-center gap-2">
      <div className="progress flex-grow-1" style={{ height }} role="progressbar" aria-label="Task progress" aria-valuenow={percentage} aria-valuemin="0" aria-valuemax="100">
        <div className={`progress-bar bg-${color}`} style={{ width: `${percentage}%` }}></div>
      </div>
      {showLabel && (
        <span className="small text-muted fw-medium" style={{ minWidth: '35px' }}>{percentage}%</span>
      )}
    </div>
  );
};

export default ProgressBar;
