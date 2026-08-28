import React, { useState } from 'react';

const PasswordInput = ({ value, onChange, placeholder, required = false, minLength, disabled = false, name }) => {
  const [visible, setVisible] = useState(false);

  return (
    <div className="input-group">
      <input
        type={visible ? 'text' : 'password'}
        name={name}
        className="form-control"
        placeholder={placeholder}
        required={required}
        minLength={minLength}
        value={value}
        onChange={onChange}
        disabled={disabled}
      />
      <button
        type="button"
        className="btn btn-outline-secondary"
        onClick={() => setVisible((current) => !current)}
        aria-label={visible ? 'Hide password' : 'Show password'}
        title={visible ? 'Hide password' : 'Show password'}
        disabled={disabled}
      >
        <i className={`bi ${visible ? 'bi-eye-slash' : 'bi-eye'}`} aria-hidden="true"></i>
      </button>
    </div>
  );
};

export default PasswordInput;