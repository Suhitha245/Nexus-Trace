import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

import Login from '../pages/Login';
import PassportVerification from '../pages/PassportVerification';
import ProtectedRoute from '../components/auth/ProtectedRoute';
import Sidebar from '../components/layout/Sidebar';

const mockUseAuth = vi.fn();
const mockUseApp = vi.fn();

vi.mock('../context/AuthContext', () => ({
  useAuth: () => mockUseAuth(),
}));

vi.mock('../context/AppContext', () => ({
  useApp: () => mockUseApp(),
}));

beforeEach(() => {
  mockUseApp.mockReturnValue({
    backendConnected: true,
    environmentMode: 'DEMO ENVIRONMENT',
    addToast: vi.fn(),
  });
});

describe('NEXUS-TRACE Frontend Components & RBAC', () => {
  it('renders clean Login page with eye password toggle, without bottom demo box, and validates empty submit', () => {
    mockUseAuth.mockReturnValue({
      signIn: vi.fn(),
      isAuthenticated: false,
    });

    render(
      <MemoryRouter>
        <Login />
      </MemoryRouter>
    );

    expect(screen.getByText('Sign in to NEXUS-TRACE')).toBeInTheDocument();
    expect(screen.queryByText(/Development Demo Accounts/i)).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Show password/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Sign In/i }));
    expect(screen.getByText(/Please enter your username or email and password/i)).toBeInTheDocument();
  });

  it('ProtectedRoute redirects unauthenticated users to /login', () => {
    mockUseAuth.mockReturnValue({
      user: null,
      loading: false,
      isAuthenticated: false,
    });

    render(
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <div>Secret Dashboard</div>
              </ProtectedRoute>
            }
          />
          <Route path="/login" element={<div>Login Screen</div>} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('Login Screen')).toBeInTheDocument();
    expect(screen.queryByText('Secret Dashboard')).not.toBeInTheDocument();
  });

  it('ProtectedRoute blocks Viewer from Administrator-only routes', () => {
    mockUseAuth.mockReturnValue({
      user: { username: 'viewer_1', role: 'Viewer' },
      loading: false,
      isAuthenticated: true,
    });

    render(
      <MemoryRouter>
        <ProtectedRoute allowedRoles={['Administrator']}>
          <div>Admin Panel</div>
        </ProtectedRoute>
      </MemoryRouter>
    );

    expect(screen.getByText('Access Restricted')).toBeInTheDocument();
    expect(screen.queryByText('Admin Panel')).not.toBeInTheDocument();
  });

  it('Sidebar hides Administration & AI Copilot for Viewer and shows them for Administrator', () => {
    mockUseAuth.mockReturnValue({ user: { role: 'Viewer' } });
    const { rerender } = render(
      <MemoryRouter>
        <Sidebar open={false} onClose={vi.fn()} />
      </MemoryRouter>
    );

    expect(screen.getByText('Dashboard')).toBeInTheDocument();
    expect(screen.getByText('Trust Passports')).toBeInTheDocument();
    expect(screen.queryByText('User Management')).not.toBeInTheDocument();
    expect(screen.queryByText('AI Copilot')).not.toBeInTheDocument();

    mockUseAuth.mockReturnValue({ user: { role: 'Administrator' } });
    rerender(
      <MemoryRouter>
        <Sidebar open={false} onClose={vi.fn()} />
      </MemoryRouter>
    );

    expect(screen.getByText('User Management')).toBeInTheDocument();
    expect(screen.getByText('Security & Audit')).toBeInTheDocument();
    expect(screen.getByText('AI Copilot')).toBeInTheDocument();
  });

  it('PassportVerification renders upload & verify controls', () => {
    render(
      <MemoryRouter>
        <PassportVerification />
      </MemoryRouter>
    );

    expect(screen.getByText('Passport Verification')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Verify Passport/i })).toBeDisabled();
  });
});
