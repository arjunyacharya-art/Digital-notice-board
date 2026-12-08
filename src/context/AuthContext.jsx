import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { onDataChange } from '../api/client';
import { fetchCurrentUser, logoutUser } from '../services/authService';

const AuthContext = createContext(null);

function normalizeProfile(profile) {
  const fullName = profile?.fullName || profile?.name || profile?.email?.split('@')[0] || 'User';
  return {
    uid: profile?.uid || profile?.userId || '',
    userId: profile?.uid || profile?.userId || '',
    fullName,
    name: fullName,
    email: profile?.email || '',
    role: profile?.role || 'user',
    department: profile?.department || 'Computer Science & Engineering (CSE)',
    createdAt: profile?.createdAt || null,
  };
}

export function AuthProvider({ children }) {
  const [userProfile, setUserProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState('');

  const refreshProfile = useCallback(async () => {
    try {
      const profile = await fetchCurrentUser();
      setUserProfile(profile ? normalizeProfile(profile) : null);
      setAuthError('');
    } catch (err) {
      setAuthError(err?.message || 'Unable to load your profile.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshProfile();
    // Login, logout, and expired sessions all announce an 'auth' change.
    return onDataChange('auth', refreshProfile);
  }, [refreshProfile]);

  const logout = async () => {
    await logoutUser();
    setUserProfile(null);
  };

  const isAuthenticated = Boolean(userProfile);
  const isAdmin = userProfile?.role === 'admin';
  const isStudent = isAuthenticated && !isAdmin;

  return (
    <AuthContext.Provider
      value={{
        user: userProfile,
        userProfile,
        loading,
        authError,
        isAuthenticated,
        isAdmin,
        isStudent,
        logout,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
