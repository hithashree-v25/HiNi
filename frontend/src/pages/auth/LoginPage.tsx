import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { loginSchema } from '@nihi/shared';
import toast from 'react-hot-toast';
import { PublicLayout } from '../../components/layout/PublicLayout';
import { useAuth, getDefaultDashboardPath } from '../../context/AuthContext';
import { extractErrorMessage } from '../../api/client';

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      setFormError(parsed.error.errors[0]?.message || 'Please check your credentials');
      return;
    }

    setSubmitting(true);
    try {
      const user = await login(parsed.data.email, parsed.data.password);
      toast.success(`Welcome back, ${user.name}`);
      navigate(getDefaultDashboardPath(user.role));
    } catch (err) {
      setFormError(extractErrorMessage(err, 'Invalid email or password'));
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (demoEmail: string) => {
    setEmail(demoEmail);
    setPassword('Password123!');
  };

  return (
    <PublicLayout>
      <div className="mx-auto flex max-w-md flex-col justify-center px-4 py-16">
        <div className="rounded-2xl border border-ivory-200 bg-white p-8 shadow-soft">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gold-700">Welcome Back</p>
          <h1 className="mt-1 font-serif text-3xl font-bold text-navy-950">Sign in to NiHi</h1>
          <p className="mt-1 text-sm text-slate-600">Access your organizer, planner, or vendor workspace.</p>

          {formError && (
            <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800">
              {formError}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-navy-900">Email Address</label>
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="input-field"
                required
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-navy-900">Password</label>
              <input
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="••••••••"
                className="input-field"
                required
              />
            </div>

            <button type="submit" disabled={submitting} className="btn-primary w-full py-2.5">
              {submitting ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <div className="mt-6 rounded-xl border border-ivory-200 bg-ivory-50 p-3.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-gold-700">
              Seeded Development Accounts
            </p>
            <div className="mt-2 grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => fillDemo('organizer@nihi.com')}
                className="rounded-md border border-ivory-300 bg-white px-2 py-1.5 text-[11px] font-medium text-navy-900 hover:bg-ivory-100"
              >
                Organizer
              </button>
              <button
                type="button"
                onClick={() => fillDemo('planner@nihi.com')}
                className="rounded-md border border-ivory-300 bg-white px-2 py-1.5 text-[11px] font-medium text-navy-900 hover:bg-ivory-100"
              >
                Planner
              </button>
              <button
                type="button"
                onClick={() => fillDemo('catering@saffronroyal.com')}
                className="rounded-md border border-ivory-300 bg-white px-2 py-1.5 text-[11px] font-medium text-navy-900 hover:bg-ivory-100"
              >
                Vendor
              </button>
            </div>
          </div>

          <p className="mt-6 text-center text-xs text-slate-600">
            New to NiHi?{' '}
            <Link to="/register" className="font-semibold text-gold-700 hover:underline">
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </PublicLayout>
  );
};
