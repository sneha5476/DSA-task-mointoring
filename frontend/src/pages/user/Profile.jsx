import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { supabase } from '../../services/supabaseClient';

const Profile = () => {
  const navigate = useNavigate();
  const { user, profile, role, signOut } = useAuth();
  const [name, setName] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (profile?.name) {
      setName(profile.name);
    } else if (user?.email) {
      setName(user.email.split('@')[0]);
    }
  }, [profile, user]);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);

    try {
      const { error } = await supabase
        .from('profiles')
        .update({ name, updated_at: new Date().toISOString() })
        .eq('id', user.id);

      if (error) {
        alert('Failed to update profile: ' + error.message);
      } else {
        alert('Profile updated successfully!');
      }
    } catch (err) {
      alert('Error updating profile: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    await signOut();
    navigate('/login');
  };

  const currentRole = profile?.role || role || 'USER';

  return (
    <div>
      <div className="mb-4">
        <h3 className="fw-bold mb-1">My Profile</h3>
        <p className="text-muted mb-0">Manage your account settings and preferences.</p>
      </div>

      <div className="row">
        <div className="col-lg-8 col-xl-6">
          <div className="card border-0 shadow-sm">
            <div className="card-body p-4 p-md-5">
              <div className="d-flex align-items-center gap-4 mb-5">
                <div className="bg-primary text-white rounded-circle d-flex align-items-center justify-content-center fw-bold fs-1" style={{ width: '100px', height: '100px' }}>
                  {name ? name.charAt(0).toUpperCase() : 'U'}
                </div>
                <div>
                  <h4 className="fw-bold mb-1">{name || 'User'}</h4>
                  <span className={`badge ${currentRole === 'ADMIN' ? 'bg-danger' : 'bg-primary'} bg-opacity-10 ${currentRole === 'ADMIN' ? 'text-danger' : 'text-primary'} border-0`}>
                    {currentRole} ROLE
                  </span>
                </div>
              </div>

              <form onSubmit={handleSave}>
                <div className="mb-4">
                  <label className="form-label fw-medium small">Full Name</label>
                  <input
                    type="text"
                    className="form-control"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </div>
                
                <div className="mb-4">
                  <label className="form-label fw-medium small">Email Address <span className="text-muted fw-normal">(Read-only)</span></label>
                  <input type="email" className="form-control bg-light" value={user?.email || ''} disabled readOnly />
                </div>

                <div className="mb-5">
                  <label className="form-label fw-medium small">Account Role <span className="text-muted fw-normal">(Read-only)</span></label>
                  <input type="text" className="form-control bg-light" value={currentRole} disabled readOnly />
                </div>

                <div className="d-flex gap-3">
                  <button type="submit" className="btn btn-primary fw-medium px-4" disabled={saving}>
                    {saving ? 'Saving...' : 'Save Changes'}
                  </button>
                  <button type="button" className="btn btn-outline-danger fw-medium px-4" onClick={handleLogout}>
                    Logout
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;
