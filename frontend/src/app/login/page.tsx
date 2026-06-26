'use client';

import React, { useState, useEffect } from 'react';
import { authService, isAppwriteConfigured } from '@/utils/appwrite';
import { FileText, Key, Mail, Lock, Shield, Server, RefreshCw } from 'lucide-react';

interface LoginProps {
  onLoginSuccess?: () => void;
}

export default function LoginPage({ onLoginSuccess }: LoginProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [isRegistering, setIsRegistering] = useState(false);
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isDemo, setIsDemo] = useState(true);

  useEffect(() => {
    setIsDemo(!isAppwriteConfigured());
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      if (isRegistering) {
        await authService.signup(email, password, name);
      } else {
        await authService.login(email, password);
      }
      
      // Notify parent/trigger state reload
      if (onLoginSuccess) {
        onLoginSuccess();
      } else {
        // Fallback reload to refresh layout context
        window.location.reload();
      }
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Authentication failed. Please verify credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setLoading(true);
    setError(null);
    try {
      await authService.loginWithGoogle();
      if (onLoginSuccess) {
        onLoginSuccess();
      } else {
        window.location.reload();
      }
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Google Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: '100vh',
      width: '100%',
      background: 'var(--bg-primary)',
      padding: '20px',
      position: 'fixed',
      top: 0,
      left: 0,
      zIndex: 999,
      overflowY: 'auto'
    }}>
      {/* Background glowing decorations */}
      <div style={{
        position: 'absolute',
        width: '300px',
        height: '300px',
        borderRadius: '50%',
        background: 'var(--accent-glow-strong)',
        filter: 'blur(100px)',
        top: '20%',
        left: '25%',
        pointerEvents: 'none',
        zIndex: 0
      }} />
      <div style={{
        position: 'absolute',
        width: '250px',
        height: '250px',
        borderRadius: '50%',
        background: 'var(--cyan-glow)',
        filter: 'blur(80px)',
        bottom: '20%',
        right: '25%',
        pointerEvents: 'none',
        zIndex: 0
      }} />

      <div className="card" style={{
        maxWidth: '420px',
        width: '100%',
        padding: '40px 30px',
        boxShadow: 'var(--shadow-lg)',
        zIndex: 1,
        background: 'var(--bg-card)',
        border: '1px solid var(--border-color)',
        borderRadius: 'var(--radius-xl)'
      }}>
        {/* Brand Logo */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: '32px', textAlign: 'center' }}>
          <div style={{
            width: '60px',
            height: '60px',
            borderRadius: 'var(--radius-md)',
            background: 'var(--bg-tertiary)',
            border: '1px solid var(--border-color)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--accent-light)',
            marginBottom: '16px',
            boxShadow: 'var(--shadow-glow)'
          }}>
            <FileText size={30} />
          </div>
          <h2 style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--text-primary)' }}>IntelContract</h2>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
            AI-Powered Legal Contract Repository
          </p>
        </div>

        {error && (
          <div className="risk-alert-item high" style={{ margin: '0 0 20px 0', padding: '12px', borderRadius: 'var(--radius-md)' }}>
            <div className="risk-icon-area" style={{ fontSize: '1.1rem' }}><Shield size={16} /></div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-primary)' }}>{error}</div>
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
          {isRegistering && (
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label" htmlFor="name">Full Name</label>
              <div style={{ position: 'relative' }}>
                <input
                  type="text"
                  id="name"
                  className="form-control"
                  style={{ paddingLeft: '38px' }}
                  placeholder="John Doe"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>
            </div>
          )}

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label" htmlFor="email">Email Address</label>
            <div style={{ position: 'relative' }}>
              <Mail size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              <input
                type="email"
                id="email"
                className="form-control"
                style={{ paddingLeft: '38px' }}
                placeholder="email@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label" htmlFor="password">Password</label>
            <div style={{ position: 'relative' }}>
              <Lock size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              <input
                type="password"
                id="password"
                className="form-control"
                style={{ paddingLeft: '38px' }}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '8px', padding: '12px' }} disabled={loading}>
            {loading ? (
              <RefreshCw size={16} className="spinner-ring" style={{ animation: 'spin 1s linear infinite' }} />
            ) : (
              isRegistering ? 'Create Account' : 'Sign In to Portal'
            )}
          </button>
        </form>

        {/* Google Authentication Button */}
        {!isRegistering && (
          <div style={{ marginTop: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px' }}>
              <div style={{ flex: 1, height: '1px', background: 'var(--border-color)' }} />
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>or</span>
              <div style={{ flex: 1, height: '1px', background: 'var(--border-color)' }} />
            </div>
            
            <button
              onClick={handleGoogleLogin}
              type="button"
              style={{
                width: '100%',
                padding: '12px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '10px',
                background: 'var(--bg-tertiary)',
                border: '1px solid var(--border-color)',
                color: 'var(--text-primary)',
                fontWeight: 600,
                borderRadius: 'var(--radius-md)',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
              }}
              disabled={loading}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" style={{ flexShrink: 0 }}>
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v3.92h6.69a5.74 5.74 0 0 1-2.5 3.77v3.13h4.01c2.34-2.16 3.69-5.32 3.69-8.75z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-4.01-3.13c-1.12.75-2.56 1.2-3.92 1.2-3.03 0-5.59-2.05-6.51-4.82H1.31v3.23A11.996 11.996 0 0 0 12 24z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.49 14.34a7.18 7.18 0 0 1 0-4.68V6.43H1.31a11.977 11.977 0 0 0 0 11.14l4.18-3.23z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.43-3.43C17.95 1.19 15.24 0 12 0 7.33 0 3.29 2.68 1.31 6.43l4.18 3.23c.92-2.77 3.48-4.91 6.51-4.91z"
                />
              </svg>
              Sign In with Google
            </button>
          </div>
        )}

        {/* Demo Mode Instruction Banner */}
        {isDemo && !isRegistering && (
          <div style={{
            marginTop: '24px',
            padding: '12px',
            borderRadius: 'var(--radius-md)',
            background: 'var(--warning-glow)',
            border: '1px solid rgba(245, 158, 11, 0.2)',
            fontSize: '0.8rem',
            color: 'var(--color-warning)',
            display: 'flex',
            gap: '8px',
            lineHeight: 1.5
          }}>
            <Server size={22} style={{ flexShrink: 0, marginTop: '2px' }} />
            <div>
              <strong>Demo Session Details</strong><br />
              Email: <code>admin@intelcontract.com</code><br />
              Password: <code>admin123</code><br />
              Or click <strong>Sign In with Google</strong> for instant login.
            </div>
          </div>
        )}

        {/* Form Toggle */}
        {!isDemo && (
          <div style={{ marginTop: '24px', textAlign: 'center', fontSize: '0.85rem' }}>
            <span style={{ color: 'var(--text-secondary)' }}>
              {isRegistering ? 'Already have an account? ' : "Don't have an account yet? "}
            </span>
            <button
              onClick={() => setIsRegistering(!isRegistering)}
              style={{ background: 'none', border: 'none', color: 'var(--accent-light)', fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit', padding: 0 }}
            >
              {isRegistering ? 'Sign In' : 'Create One'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
