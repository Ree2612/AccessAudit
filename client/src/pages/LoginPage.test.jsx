import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { expect, test } from 'vitest';
import { AuthProvider } from '../context/AuthContext.jsx';
import LoginPage from './LoginPage.jsx';

function renderLogin() {
  sessionStorage.clear();
  return render(
    <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <AuthProvider><LoginPage /></AuthProvider>
    </MemoryRouter>
  );
}

test('renders login and lets a new user open the registration form', () => {
  renderLogin();

  expect(screen.getByRole('heading', { name: /sign in to your workspace/i })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: /create an account/i }));
  expect(screen.getByRole('heading', { name: /create your account/i })).toBeInTheDocument();
  expect(screen.getByText(/new accounts get standard workspace access/i)).toBeInTheDocument();
  expect(screen.getByLabelText(/full name/i)).toBeRequired();
});
