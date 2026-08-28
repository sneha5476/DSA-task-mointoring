import React from 'react';
import { Link } from 'react-router-dom';

const StatCard = ({ title, value, icon, color = 'primary', to }) => {
  const content = (
    <div className="card border-0 shadow-sm h-100">
      <div className="card-body">
        <div className="d-flex align-items-center mb-3">
          <div className={`text-${color} bg-${color} bg-opacity-10 p-3 rounded`}>
            <i className={`bi bi-${icon} fs-4`}></i>
          </div>
        </div>
        <h6 className="text-muted mb-2">{title}</h6>
        <h3 className="mb-0 fw-bold">{value}</h3>
      </div>
    </div>
  );

  return to ? <Link to={to} className="text-decoration-none text-reset">{content}</Link> : content;
};

export default StatCard;
