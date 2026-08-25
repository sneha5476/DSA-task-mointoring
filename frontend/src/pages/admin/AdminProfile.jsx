import React from 'react';
import Profile from '../user/Profile';

const AdminProfile = () => {
  // Reuse the user profile component but set role to ADMIN
  return (
    <Profile role="ADMIN" />
  );
};

export default AdminProfile;
