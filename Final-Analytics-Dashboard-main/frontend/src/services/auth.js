import React, { createContext, useState, useContext } from 'react';
import toast from 'react-hot-toast';

const AuthContext = createContext();

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState({
    name: 'Demo User',
    email: 'demo@example.com',
    role: 'user',
    totalUploads: 5,
    storageUsed: 1024000
  });
  const [loading, setLoading] = useState(false);

  const register = async (userData) => {
    toast.success('Registration successful!');
    return { success: true };
  };

  const login = async (credentials) => {
    toast.success('Login successful!');
    return { success: true };
  };

  const logout = () => {
    toast.success('Logged out');
  };

  const updateProfile = async (data) => {
    setUser({ ...user, ...data });
    toast.success('Profile updated');
    return { success: true };
  };

  const value = {
    user,
    loading,
    register,
    login,
    logout,
    updateProfile,
    isAuthenticated: true, // Always authenticated
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};