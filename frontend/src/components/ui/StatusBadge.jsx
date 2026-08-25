import React from 'react';

const StatusBadge = ({ status }) => {
  const getStatusProps = (s) => {
    switch (s?.toLowerCase()) {
      case 'completed':
        return { color: 'success', text: 'Completed', icon: 'check-circle-fill' };
      case 'ongoing':
        return { color: 'primary', text: 'Ongoing', icon: 'play-circle-fill' };
      case 'not started':
      case 'assigned':
      case 'uncompleted':
        return { color: 'warning', text: 'Not Started', icon: 'clock-fill' };
      case 'published':
        return { color: 'success', text: 'Published', icon: 'check-circle-fill' };
      case 'draft':
        return { color: 'secondary', text: 'Draft', icon: 'pencil-fill' };
      case 'overdue':
        return { color: 'danger', text: 'Overdue', icon: 'exclamation-circle-fill' };
      case 'open':
      case 'available':
        return { color: 'info', text: 'Available', icon: 'door-open-fill' };
      default:
        return { color: 'secondary', text: s || 'Unknown', icon: 'circle-fill' };
    }
  };

  const { color, text, icon } = getStatusProps(status);

  return (
    <span className={`badge bg-${color} bg-opacity-10 text-${color} border border-${color} border-opacity-25 px-2 py-1 rounded-pill d-inline-flex align-items-center gap-1`}>
      <i className={`bi bi-${icon} small`}></i>
      <span className="fw-medium">{text}</span>
    </span>
  );
};

export default StatusBadge;
