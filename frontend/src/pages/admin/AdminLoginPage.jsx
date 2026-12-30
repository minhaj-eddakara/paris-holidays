import React, { useState } from 'react';
import { Navigate, useNavigate, Link } from 'react-router-dom';
import { Lock, Mail, Loader2, AlertTriangle, ArrowLeft, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import BrandLogo from '../../components/common/BrandLogo';
import SeoHead from '../../components/common/SeoHead';

export default function AdminLoginPage() {
  const { isAuthenticated, loading, login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!loading && isAuthenticated) {
    return <Navigate to="/admin" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login(email.trim(), password);
      navigate('/admin', { replace: true });
    } catch (err) {
      setError(err.message || 'Invalid credentials. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <SeoHead title="Owner Admin Login" />
      <div className="flex min-h-screen flex-col items-center justify-center bg-paris-dark px-4 py-12 text-white">
        <Link
          to="/"
          className="mb-8 inline-flex items-center gap-2 text-xs font-medium text-white/70 hover:text-paris-gold transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to PARIS HOLIDAYS Website
        </Link>

        <div className="w-full max-w-md rounded-3xl border border-white/10 bg-white p-8 text-paris-navy shadow-luxury">
          <div className="flex flex-col items-center text-center">
            <BrandLogo variant="dark" />
            <div className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-paris-light px-3 py-1 font-ui text-[11px] font-semibold uppercase tracking-wider text-paris-slate">
              <ShieldCheck className="h-3.5 w-3.5 text-paris-gold-dark" />
              Secure Owner Portal
            </div>
            <h1 className="mt-3 font-display text-2xl font-bold">Owner Sign In</h1>
            <p className="mt-1 text-xs text-paris-muted">
              Manage your four-coach fleet, bookings, availability &amp; maintenance.
            </p>
          </div>

          {error && (
            <div className="mt-5 flex items-start gap-2.5 overflow-hidden rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span className="min-w-0 break-words">{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="admin-email" className="label-luxury">Owner Email</label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                <input
                  id="admin-email"
                  type="email"
                  required
                  autoComplete="username"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="owner@example.com"
                  className="input-luxury pl-10"
                />
              </div>
            </div>

            <div>
              <label htmlFor="admin-password" className="label-luxury">Password</label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                <input
                  id="admin-password"
                  type="password"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="input-luxury pl-10"
                />
              </div>
            </div>

            <button type="submit" disabled={submitting} className="btn-navy w-full !py-3.5 mt-2">
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Signing in...
                </>
              ) : (
                'Sign In to Dashboard'
              )}
            </button>
          </form>

          <p className="mt-6 text-center text-[11px] text-paris-muted">
            Authorized access only. Configure initial owner credentials in{' '}
            <code className="rounded bg-slate-100 px-1 py-0.5 text-[10px]">backend/.env</code>.
          </p>
        </div>
      </div>
    </>
  );
}
