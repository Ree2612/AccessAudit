import { ArrowRight, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function LoginPage() {
  const { user, login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [isRegister, setIsRegister] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (user) return <Navigate to="/" replace />;

  async function submit(event) {
    event.preventDefault();
    setError('');
    if (form.password.length < 10) {
      setError('Use a password with at least 10 characters.');
      return;
    }
    setLoading(true);
    try {
      if (isRegister) await register(form);
      else await login({ email: form.email, password: form.password });
      navigate('/');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-page">
      <section className="login-brand-panel">
        <div className="login-brand"><span className="brand-mark"><ShieldCheck size={21} /></span>AccessAudit</div>
        <div className="login-pitch"><div className="eyebrow light-eyebrow">ACCESS GOVERNANCE, SIMPLIFIED</div><h1>Know who has access.<br /><span>Stay in control.</span></h1><p>Bring identity, applications and access reviews together in one clear workspace.</p><div className="login-feature"><span className="feature-check">✓</span>Review access with confidence</div><div className="login-feature"><span className="feature-check">✓</span>Spot privilege risks earlier</div></div>
        <div className="login-panel-foot">Secure access. Clear accountability.</div>
      </section>
      <section className="login-form-panel">
        <form className="login-form" onSubmit={submit}>
          <div className="eyebrow">WELCOME TO ACCESSAUDIT</div>
          <h2>{isRegister ? 'Create your account' : 'Sign in to your workspace'}</h2>
          <p className="muted">{isRegister ? 'The first account becomes the administrator. New accounts get standard workspace access.' : 'Enter your credentials to continue.'}</p>
          {location.state?.logoutError && <div role="status" className="alert alert-error">You were signed out locally, but the logout event could not be recorded: {location.state.logoutError}</div>}
          {error && <div role="alert" className="alert alert-error">{error}</div>}
          {isRegister && <label>Full name<input required maxLength={120} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Your name" /></label>}
          <label>Work email<input required type="email" autoComplete="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} placeholder="you@company.com" /></label>
          <label>Password<input required type="password" autoComplete={isRegister ? 'new-password' : 'current-password'} minLength={isRegister ? 10 : 1} value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} placeholder={isRegister ? 'At least 10 characters' : 'Enter your password'} /></label>
          <button className="button button-primary login-submit" disabled={loading}>{loading ? 'Please wait…' : isRegister ? 'Create account' : 'Sign in'} <ArrowRight size={17} /></button>
          <p className="login-toggle">{isRegister ? 'Already have an account?' : 'New to AccessAudit?'} <button type="button" onClick={() => { setIsRegister(!isRegister); setError(''); }}> {isRegister ? 'Sign in' : 'Create an account'}</button></p>
        </form>
        <div className="login-foot">© 2026 AccessAudit <span>Privacy</span><span>Terms</span></div>
      </section>
    </div>
  );
}
