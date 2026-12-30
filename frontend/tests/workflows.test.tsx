import { describe, it, expect, vi, beforeEach } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import {
  eventSchema,
  guestRsvpSchema,
  loginSchema,
  quotationSubmitSchema,
  registerSchema,
  requirementSchema,
  taskSchema,
} from '@nihi/shared';
import { AuthProvider, getDefaultDashboardPath } from '../src/context/AuthContext';
import { LandingPage } from '../src/pages/public/LandingPage';
import { LoginPage } from '../src/pages/auth/LoginPage';
import { RegisterPage } from '../src/pages/auth/RegisterPage';
import { VendorDirectoryPage } from '../src/pages/public/VendorDirectoryPage';
import { GuestInvitationPage } from '../src/pages/guest/GuestInvitationPage';
import { ProposalPortalPage } from '../src/pages/planner/ProposalPortalPage';
import { api, extractErrorMessage, getAuthToken, setAuthToken } from '../src/api/client';
import { bookingsApi, eventsApi, guestsApi, vendorsApi } from '../src/api/endpoints';

function provideBrowserStorageMock() {
  const store = new Map<string, string>();
  Object.defineProperty(globalThis, 'localStorage', {
    value: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => store.set(k, v),
      removeItem: (k: string) => store.delete(k),
      clear: () => store.clear(),
    },
    configurable: true,
  });
}

describe('NiHi Frontend Architecture & Workflow Tests', () => {
  beforeEach(() => {
    provideBrowserStorageMock();
    vi.restoreAllMocks();
  });

  it('maps each user role to its dedicated workspace route', () => {
    expect(getDefaultDashboardPath('individual_organizer')).toBe('/dashboard');
    expect(getDefaultDashboardPath('professional_planner')).toBe('/planner');
    expect(getDefaultDashboardPath('vendor')).toBe('/vendor');
    expect(getDefaultDashboardPath('guest')).toBe('/');
  });

  it('renders Public Landing, Login, Register, and Vendor Directory pages with NiHi design tokens', () => {
    const landingHtml = renderToStaticMarkup(
      <MemoryRouter initialEntries={['/']}>
        <AuthProvider>
          <LandingPage />
        </AuthProvider>
      </MemoryRouter>
    );
    expect(landingHtml).toContain('NiHi');
    expect(landingHtml).toContain('Start Planning');
    expect(landingHtml).toContain('Explore Vendors');

    const loginHtml = renderToStaticMarkup(
      <MemoryRouter initialEntries={['/login']}>
        <AuthProvider>
          <LoginPage />
        </AuthProvider>
      </MemoryRouter>
    );
    expect(loginHtml).toContain('Sign in to NiHi');
    expect(loginHtml).toContain('Organizer');
    expect(loginHtml).toContain('Planner');
    expect(loginHtml).toContain('Vendor');

    const registerHtml = renderToStaticMarkup(
      <MemoryRouter initialEntries={['/register']}>
        <AuthProvider>
          <RegisterPage />
        </AuthProvider>
      </MemoryRouter>
    );
    expect(registerHtml).toContain('Individual Organizer');
    expect(registerHtml).toContain('Professional Planner');
    expect(registerHtml).toContain('Vendor Partner');

    const vendorsHtml = renderToStaticMarkup(
      <MemoryRouter initialEntries={['/vendors']}>
        <AuthProvider>
          <VendorDirectoryPage />
        </AuthProvider>
      </MemoryRouter>
    );
    expect(vendorsHtml).toContain('Verified Event Vendors');
  });

  it('renders Guest Invitation and Client Proposal portals without requiring user authentication', () => {
    const guestHtml = renderToStaticMarkup(
      <MemoryRouter initialEntries={['/invitation/sample-token']}>
        <AuthProvider>
          <Routes>
            <Route path="/invitation/:token" element={<GuestInvitationPage />} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>
    );
    expect(guestHtml).toContain('Opening your invitation');

    const proposalHtml = renderToStaticMarkup(
      <MemoryRouter initialEntries={['/proposals/prop-123']}>
        <AuthProvider>
          <Routes>
            <Route path="/proposals/:id" element={<ProposalPortalPage />} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>
    );
    expect(proposalHtml).toContain('Loading client proposal');
  });

  it('validates all frontend forms using shared Zod schemas', () => {
    expect(
      registerSchema.safeParse({
        name: 'Aditi Rao',
        email: 'aditi@nihi.com',
        password: 'Password123!',
        role: 'individual_organizer',
      }).success
    ).toBe(true);

    expect(
      loginSchema.safeParse({
        email: 'bad-email',
        password: '',
      }).success
    ).toBe(false);

    expect(
      eventSchema.safeParse({
        title: 'Royal Reception',
        category: 'wedding',
        date: '2026-12-28T10:00:00.000Z',
        endDate: '2026-12-20T10:00:00.000Z', // earlier than start date
        location: { city: 'Bengaluru' },
        budgetMinor: 50000000,
        guestCount: 200,
      }).success
    ).toBe(false);

    expect(
      requirementSchema.safeParse({
        eventId: 'evt_1',
        serviceCategory: 'catering',
        title: 'Wedding Feast',
        maxBudgetMinor: 20000000,
      }).success
    ).toBe(true);

    expect(
      quotationSubmitSchema.safeParse({
        totalAmountMinor: 15000000,
        depositAmountMinor: 4500000,
        validUntil: '2026-12-30T00:00:00.000Z',
      }).success
    ).toBe(true);

    expect(
      guestRsvpSchema.safeParse({
        rsvpStatus: 'attending',
        attendeeCount: 2,
        dietaryRequirements: 'Vegetarian',
      }).success
    ).toBe(true);

    expect(
      taskSchema.safeParse({
        eventId: 'evt_1',
        title: 'Confirm Floral Backdrop',
        priority: 'high',
      }).success
    ).toBe(true);
  });

  it('manages auth tokens, API error extraction, and typed endpoint contracts', async () => {
    setAuthToken('jwt-sample-token');
    expect(getAuthToken()).toBe('jwt-sample-token');
    setAuthToken(null);
    expect(getAuthToken()).toBeNull();

    expect(extractErrorMessage(new Error('Network down'))).toBe('Network down');

    const getSpy = vi.spyOn(api, 'get').mockResolvedValue({ data: [] } as any);
    const postSpy = vi.spyOn(api, 'post').mockResolvedValue({ data: { ok: true } } as any);

    await eventsApi.list({ isTemplate: false });
    expect(getSpy).toHaveBeenCalledWith('/events', { params: { isTemplate: false } });

    await vendorsApi.list({ city: 'Bengaluru' });
    expect(getSpy).toHaveBeenCalledWith('/vendors', { params: { city: 'Bengaluru' } });

    await bookingsApi.confirm('booking-1');
    expect(postSpy).toHaveBeenCalledWith('/bookings/booking-1/confirm');

    await guestsApi.submitPublicRsvp({
      token: 'tok-1',
      rsvpStatus: 'attending',
      attendeeCount: 2,
    });
    expect(postSpy).toHaveBeenCalledWith('/guests/public/rsvp', {
      token: 'tok-1',
      rsvpStatus: 'attending',
      attendeeCount: 2,
    });
  });
});
