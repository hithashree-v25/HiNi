import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { registerSchema, UserRole } from '@nihi/shared';
import toast from 'react-hot-toast';
import { PublicLayout } from '../../components/layout/PublicLayout';
import { useAuth, getDefaultDashboardPath } from '../../context/AuthContext';
import { extractErrorMessage } from '../../api/client';

const ROLE_OPTIONS: { id: Exclude<UserRole, 'guest'>; title: string; desc: string }[] = [
  {
    id: 'individual_organizer',
    title: 'Individual Organizer',
    desc: 'Plan your own wedding, birthday, or milestone celebration.',
  },
  {
    id: 'professional_planner',
    title: 'Professional Planner',
    desc: 'Manage multiple clients, proposals, approvals, and event templates.',
  },
  {
    id: 'vendor',
    title: 'Vendor Partner',
    desc: 'Publish packages, manage availability dates, and send quotations.',
  },
];

export const RegisterPage: React.FC = () => {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<Exclude<UserRole, 'guest'>>('individual_organizer');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    const parsed = registerSchema.safeParse({ name, email, password, role, phone });
    if (!parsed.success) {
      setFormError(parsed.error.errors[0]?.message || 'Please check your registration details');
      return;
    }

    setSubmitting(true);
    try {
      const user = await register(parsed.data);
      toast.success('Workspace created!');
      navigate(getDefaultDashboardPath(user.role));
    } catch (err) {
      setFormError(extractErrorMessage(err, 'Registration failed'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PublicLayout>
      <div className="mx-auto max-w-lg px-4 py-14">
        <div className="rounded-2xl border border-ivory-200 bg-white p-8 shadow-soft">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gold-700">Get Started</p>
          <h1 className="mt-1 font-serif text-3xl font-bold text-navy-950">Create your NiHi account</h1>
          <p className="mt-1 text-sm text-slate-600">Select the workspace tailored to how you participate.</p>

          {formError && (
            <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800">
              {formError}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div className="grid gap-2.5">
              <label className="text-xs font-semibold text-navy-900">Account Role</label>
              {ROLE_OPTIONS.map(opt => (
                <button
                  type="button"
                  key={opt.id}
                  onClick={() => setRole(opt.id)}
                  className={`rounded-xl border p-3.5 text-left transition ${
                    role === opt.id
                      ? 'border-gold-500 bg-gold-50/50 ring-1 ring-gold-500/40'
                      : 'border-surface-200 hover:bg-surface-50'
                  }`}
                >
                  <p className="text-sm font-semibold text-navy-950">{opt.title}</p>
                  <p className="mt-0.5 text-xs text-slate-600">{opt.desc}</p>
                </button>
              ))}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-navy-900">Full Name</label>
                <input
                  value={name}
                  onChange={e => setName(e.target.value)}
                  placeholder="Aditi Rao"
                  className="input-field"
                  required
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-navy-900">Phone (Optional)</label>
                <input
                  value={phone}
                  onChange={e => setPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="input-field"
                />
              </div>
            </div>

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
              <label className="mb-1.5 block text-xs font-semibold text-navy-900">Password (min 8 chars)</label>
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
              {submitting ? 'Creating workspace...' : 'Create Account'}
            </button>
          </form>

          <p className="mt-6 text-center text-xs text-slate-600">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-gold-700 hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </PublicLayout>
  );
};
