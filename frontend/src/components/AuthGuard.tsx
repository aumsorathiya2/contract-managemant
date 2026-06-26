'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { authService, isAppwriteConfigured } from '@/utils/appwrite';
import LoginPage from '@/app/login/page';
import { RefreshCw } from 'lucide-react';

interface UserProfile {
  email: string;
  name: string;
}

interface AuthContextType {
  user: UserProfile | null;
  logout: () => Promise<void>;
  isAppwrite: boolean;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  logout: async () => {},
  isAppwrite: false
});

export const useAuth = () => useContext(AuthContext);

export default function AuthGuard({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [checking, setChecking] = useState(true);
  const [isAppwrite, setIsAppwrite] = useState(false);

  const verifySession = async () => {
    setIsAppwrite(isAppwriteConfigured());
    try {
      const activeUser = await authService.getCurrentUser();
      setUser(activeUser);
    } catch (error) {
      console.error('Session verification error:', error);
      setUser(null);
    } finally {
      setChecking(false);
    }
  };

  useEffect(() => {
    verifySession();
    
    // Refresh session if integration settings are updated
    window.addEventListener('appwrite-config-changed', verifySession);
    return () => {
      window.removeEventListener('appwrite-config-changed', verifySession);
    };
  }, []);

  const handleLogout = async () => {
    setChecking(true);
    try {
      await authService.logout();
      setUser(null);
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      setChecking(false);
    }
  };

  if (checking) {
    return (
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '100vh',
        width: '100vw',
        background: 'var(--bg-primary)',
        color: 'var(--text-secondary)',
        gap: '16px',
        position: 'fixed',
        top: 0,
        left: 0,
        zIndex: 1000
      }}>
        <RefreshCw size={36} className="spinner-ring" style={{ animation: 'spin 1s linear infinite', color: 'var(--accent-light)' }} />
        <span style={{ fontSize: '0.9rem', fontWeight: 500 }}>Checking secure session credentials...</span>
      </div>
    );
  }

  // Render Login page if no authenticated user session exists
  if (!user) {
    return <LoginPage onLoginSuccess={verifySession} />;
  }

  return (
    <AuthContext.Provider value={{ user, logout: handleLogout, isAppwrite }}>
      {children}
    </AuthContext.Provider>
  );
}
