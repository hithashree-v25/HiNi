import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  CalendarCheck,
  CheckCircle2,
  Compass,
  CreditCard,
  QrCode,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { PublicLayout } from '../../components/layout/PublicLayout';

const CAPABILITIES = [
  {
    icon: <Compass className="h-5 w-5 text-gold-600" />,
    title: 'Requirement-Driven Vendor Matching',
    desc: 'Filter and rank verified vendors by city, budget cap, guest capacity, and real date availability.',
  },
  {
    icon: <CreditCard className="h-5 w-5 text-gold-600" />,
    title: 'Connected Budget Ledger',
    desc: 'Every confirmed booking updates commitments automatically without double-counting deposits or payments.',
  },
  {
    icon: <CalendarCheck className="h-5 w-5 text-gold-600" />,
    title: 'Multi-Client Planner Studio',
    desc: 'Manage client briefs, versioned proposals, formal client approvals, and reusable event templates.',
  },
  {
    icon: <QrCode className="h-5 w-5 text-gold-600" />,
    title: 'Account-Free Guest Portal & QR',
    desc: 'Guests RSVP through unguessable private links with dietary details and receive instant QR passes.',
  },
  {
    icon: <ShieldCheck className="h-5 w-5 text-gold-600" />,
    title: 'Explicit Booking State Machine',
    desc: 'Track quotations, validity dates, negotiations, holds, and cancellations with full audit history.',
  },
  {
    icon: <Sparkles className="h-5 w-5 text-gold-600" />,
    title: 'Advisory Event Intelligence',
    desc: 'Generate budget breakdowns, checklists, invitation drafts, and risk summaries with deterministic fallbacks.',
  },
];

const CATEGORIES = [
  { name: 'Weddings & Receptions', detail: 'Multi-day ceremonies, floral styling, catering & venues' },
  { name: 'Corporate Summits', detail: 'Conferences, AV production, hospitality & registration' },
  { name: 'Milestone Birthdays', detail: 'Curated venues, entertainment, dining & keepsakes' },
  { name: 'Engagements & Anniversaries', detail: 'Intimate gatherings with bespoke decor & photography' },
  { name: 'Cultural Festivals', detail: 'Community celebrations, stage lighting & guest coordination' },
  { name: 'Executive Workshops', detail: 'Turnkey logistics, catering & attendee check-in' },
];

const STEPS = [
  {
    num: '01',
    title: 'Define Event & Requirements',
    desc: 'Set your event date, guest count, city, and budget limits per service category.',
  },
  {
    num: '02',
    title: 'Match & Request Quotations',
    desc: 'Compare eligible vendors transparently, review inclusions, and request itemized quotes.',
  },
  {
    num: '03',
    title: 'Approve & Lock Reservations',
    desc: 'Confirm bookings to lock vendor availability slots and sync your financial ledger automatically.',
  },
  {
    num: '04',
    title: 'Host Effortlessly',
    desc: 'Collect account-free RSVPs, scan QR passes at the gate, and preserve shared event memories.',
  },
];

export const LandingPage: React.FC = () => {
  return (
    <PublicLayout>
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-ivory-200 bg-gradient-to-b from-ivory-50 via-ivory-100/60 to-ivory-50 py-20 sm:py-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="mx-auto max-w-3xl text-center"
          >
            <span className="inline-flex items-center gap-2 rounded-full border border-gold-300/70 bg-ivory-100 px-3.5 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-gold-700">
              One Event. One Connected System.
            </span>
            <h1 className="mt-6 font-serif text-4xl font-bold leading-tight text-navy-950 sm:text-6xl">
              Orchestrate unforgettable events with financial and operational clarity.
            </h1>
            <p className="mt-6 text-base leading-relaxed text-slate-600 sm:text-lg">
              HiNi unites individual hosts, professional planning studios, verified vendors, and guests in a single
              connected architecture — from requirement matching and quotation approvals to live QR check-in.
            </p>
            <div className="mt-9 flex flex-col items-center justify-center gap-3.5 sm:flex-row">
              <Link to="/register" className="btn-primary w-full px-6 py-3 text-base sm:w-auto">
                Start Planning <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/vendors"
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-ivory-300 bg-white px-6 py-3 text-base font-medium text-navy-900 transition hover:bg-ivory-100 sm:w-auto"
              >
                Explore Vendors
              </Link>
            </div>
          </motion.div>

          {/* Role strip */}
          <div className="mt-16 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { role: 'Individual Organizers', text: 'Plan weddings & milestones with transparent budgets and vendor quotes.' },
              { role: 'Professional Planners', text: 'Manage clients, versioned proposals, approvals, and event templates.' },
              { role: 'Verified Vendors', text: 'Showcase packages, manage calendar slots, and issue itemized quotes.' },
              { role: 'Event Guests', text: 'RSVP in seconds via private link with dietary notes and QR passes.' },
            ].map(item => (
              <div key={item.role} className="rounded-xl border border-ivory-200 bg-white/85 p-5 shadow-card">
                <p className="text-xs font-semibold uppercase tracking-wider text-gold-700">{item.role}</p>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Capabilities */}
      <section id="features" className="py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-700">Platform Architecture</p>
            <h2 className="mt-2 font-serif text-3xl font-bold text-navy-950 sm:text-4xl">
              Every milestone connected to real state, never disconnected spreadsheets.
            </h2>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {CAPABILITIES.map(cap => (
              <div key={cap.title} className="rounded-2xl border border-ivory-200 bg-white p-6 shadow-card">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-ivory-100">
                  {cap.icon}
                </div>
                <h3 className="mt-4 text-base font-semibold text-navy-950">{cap.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{cap.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Event Categories */}
      <section className="border-y border-ivory-200 bg-ivory-100/70 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-700">Occasions</p>
              <h2 className="mt-2 font-serif text-3xl font-bold text-navy-950 sm:text-4xl">
                Designed for every gathering
              </h2>
            </div>
            <Link to="/register" className="inline-flex items-center gap-1.5 text-sm font-semibold text-navy-900 hover:text-gold-700">
              Create your event <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {CATEGORIES.map(cat => (
              <div key={cat.name} className="flex items-start gap-3 rounded-xl border border-ivory-200 bg-ivory-50 p-5">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-gold-600" />
                <div>
                  <h3 className="text-sm font-semibold text-navy-950">{cat.name}</h3>
                  <p className="mt-1 text-xs text-slate-600">{cat.detail}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-700">Workflow</p>
            <h2 className="mt-2 font-serif text-3xl font-bold text-navy-950 sm:text-4xl">How HiNi works</h2>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {STEPS.map(step => (
              <div key={step.num} className="rounded-2xl border border-ivory-200 bg-white p-6">
                <span className="font-serif text-3xl font-bold text-gold-500">{step.num}</span>
                <h3 className="mt-3 text-base font-semibold text-navy-950">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{step.desc}</p>
              </div>
            ))}
          </div>

          <div className="mt-16 rounded-2xl bg-navy-950 px-6 py-12 text-center text-ivory-50 sm:px-12">
            <Users className="mx-auto h-7 w-7 text-gold-400" />
            <h3 className="mt-4 font-serif text-3xl font-bold">Ready to coordinate your next event?</h3>
            <p className="mx-auto mt-2 max-w-xl text-sm text-ivory-200/80">
              Choose an Individual Organizer, Professional Planner, or Vendor Partner workspace in seconds.
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <Link to="/register" className="btn-gold px-6 py-3">
                Create Free Account
              </Link>
              <Link
                to="/vendors"
                className="inline-flex items-center rounded-lg border border-navy-700 px-6 py-3 text-sm font-medium text-ivory-100 hover:bg-navy-900"
              >
                Browse Vendor Directory
              </Link>
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
};
