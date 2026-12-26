import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, Apple, Eye, EyeOff, LockKeyhole, Mail } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useNotification } from '../context/NotificationContext';
import { Button } from '../components/common/Button';
import { AuthLoadingOverlay } from '../components/common/LoadingSpinner';
import { loginSchema } from '../schemas/auth';

export const Login: React.FC = () => {
  const { login } = useAuth();
  const { error, success } = useNotification();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [focused, setFocused] = useState<'email' | 'password' | null>(null);

  const requestedPath = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname;

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const validation = loginSchema.safeParse({ email, password });
    if (!validation.success) {
      error('Check your sign-in details', validation.error.issues[0]?.message || 'Enter a valid email and password.');
      return;
    }
    setIsLoading(true);
    try {
      const user = await login(validation.data.email, validation.data.password);
      success('Welcome back', 'Your NetMedika session is ready.');
      const nextPath = user.role === 'admin'
        ? (requestedPath === '/admin' || requestedPath?.startsWith('/admin/') ? requestedPath : '/admin/dashboard')
        : (requestedPath?.startsWith('/customer/') ? requestedPath : '/customer/dashboard');
      navigate(nextPath, { replace: true });
    } catch (err) {
      error('Unable to sign in', err instanceof Error ? err.message : 'Check your credentials and try again.');
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <>
    <main className="netmedika-login min-h-screen bg-white lg:grid lg:grid-cols-2">
      <section className="netmedika-login__brand relative hidden min-h-screen items-center justify-center overflow-hidden bg-gradient-to-br from-[#0F766E] to-[#115E59] px-10 lg:flex">
        <div className="absolute inset-0 opacity-[0.055]" style={{ backgroundImage: 'radial-gradient(circle, #fff 1px, transparent 1px)', backgroundSize: '22px 22px' }} />
        <div className="relative z-10 flex max-w-md flex-col items-center text-center">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#E8F5F2]">Medicine order platform</p>
          <h1 className="mt-4 text-4xl font-bold leading-tight text-white">We help you find the medicine you need.</h1>
          <p className="mt-4 max-w-sm text-base leading-7 text-white/85">Send a medicine request or prescription, and NetMedika searches across pharmacies to source it for you.</p>
          <div className="mt-8 rounded-2xl border border-white/20 bg-white/10 px-5 py-4 text-left text-sm leading-6 text-white/90 backdrop-blur-sm">Follow your request and get updates as we check availability and arrange the next steps.</div>
        </div>
      </section>

      <section className="netmedika-login__panel flex min-h-screen items-center justify-center bg-white px-6 py-8 sm:px-10">
        <div className="netmedika-login__content w-full max-w-[390px]">
          <Link to="/" className="netmedika-login__logo" aria-label="NetMedika home">
            <img src="/netmedika-auth-logo.png" alt="NetMedika" className="brand-logo-green" />
          </Link>

          <div className="mb-8">
            <h2 className="text-[26px] font-semibold tracking-tight text-slate-900">Sign in</h2>
          </div>

          <div className="netmedika-login__social-row">
            <button type="button" className="netmedika-login__social-button" onClick={() => error('Google sign-in unavailable', 'Google sign-in is not configured for the administrator portal.')}><GoogleWordmark /></button>
            <button type="button" className="netmedika-login__social-button" onClick={() => error('Apple sign-in unavailable', 'Apple sign-in is not configured for the administrator portal.')}><Apple size={18} strokeWidth={2.1}/><span>Apple</span></button>
          </div>
          <div className="netmedika-login__divider"><span/><span>or continue with</span><span/></div>

          <form onSubmit={handleSubmit} noValidate>
            <Field label="Email address" focused={focused === 'email'} icon={<Mail size={16}/>}>
            <input id="admin-email" type="email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} onFocus={() => setFocused('email')} onBlur={() => setFocused(null)} placeholder="admin@netmedika.com" required className="netmedika-login__input w-full bg-transparent pb-2 text-sm text-slate-800 outline-none placeholder:text-slate-400" />
            </Field>

            <Field label="Password" focused={focused === 'password'} icon={<LockKeyhole size={16}/>}>
              <div className="flex items-center">
                <input id="admin-password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} onFocus={() => setFocused('password')} onBlur={() => setFocused(null)} placeholder="Enter your password" required className="netmedika-login__input w-full bg-transparent pb-2 text-sm text-slate-800 outline-none placeholder:text-slate-400" />
                <button type="button" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? 'Hide password' : 'Show password'} className="mb-2 ml-2 text-slate-400 transition hover:text-[#115E59]">{showPassword ? <EyeOff size={16}/> : <Eye size={16}/>}</button>
              </div>
            </Field>

            <div className="mb-4 flex justify-end">
              <Link to="/forgot-password" className="auth-primary-link text-xs">Forgot password?</Link>
            </div>
            <Button type="submit" variant="primary" size="md" disabled={isLoading} className="netmedika-login__submit enter-btn mt-2 h-11 w-full rounded-lg bg-[#0F766E] text-white text-sm font-semibold hover:bg-[#115E59]" rightIcon={<ArrowRight size={15}/>}>{isLoading ? 'Signing in…' : 'Sign in'}</Button>
          </form>

          <p className="mt-5 text-center text-xs text-slate-500">
            Need a customer account? <Link to="/register" className="auth-primary-link">Register</Link>
          </p>
          <p className="mt-8 text-center text-[10px] text-slate-400">&copy; {new Date().getFullYear()} Netmedika. All rights reserved.</p>
        </div>
      </section>
    </main>
    {isLoading && <AuthLoadingOverlay />}
    </>
  );
};

function Field({ label, icon, focused, children }: { label: string; icon: React.ReactNode; focused: boolean; children: React.ReactNode }) {
  return <div className="netmedika-login__field mb-6"><label className="mb-2 block text-[10px] font-semibold uppercase tracking-[0.15em] text-slate-500">{label}</label><div className="flex items-start gap-3"><span className={`mt-0.5 ${focused ? 'text-[#115E59]' : 'text-slate-400'}`}>{icon}</span><div className="min-w-0 flex-1 border-b-[1.5px] transition-colors" style={{ borderColor: focused ? '#115E59' : '#DCE5E2' }}>{children}</div></div></div>;
}

function GoogleWordmark() {
  return <span className="netmedika-login__google"><b>G</b><b>o</b><b>o</b><b>g</b><b>l</b><b>e</b></span>;
}
