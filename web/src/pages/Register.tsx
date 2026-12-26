import React, { useState } from 'react';
import { ArrowRight, LockKeyhole, Mail, UserRound } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '../components/common/Button';
import { useNotification } from '../context/NotificationContext';
import { api } from '../services/api';
import { registerSchema } from '../schemas/auth';
import './Login.css';

export const Register: React.FC = () => {
  const { error, success } = useNotification();
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [created, setCreated] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const validation = registerSchema.safeParse({ username, email, password, confirmPassword });
    if (!validation.success) {
      error('Check your account details', validation.error.issues[0]?.message || 'Review the fields and try again.');
      return;
    }

    setIsLoading(true);
    try {
      await api.register({ username: validation.data.username, email: validation.data.email, password: validation.data.password });
      setCreated(true);
      success('Account created', 'Your NetMedika customer account is ready.');
    } catch (err) {
      error('Unable to create account', err instanceof Error ? err.message : 'Please try again.');
    } finally {
      setIsLoading(false);
    }
  }

  return (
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

      <section className="netmedika-login__panel flex min-h-screen items-center justify-center bg-white px-6 py-10 sm:px-10">
        <div className="netmedika-login__content w-full max-w-[390px]">
          <Link to="/" className="netmedika-login__logo" aria-label="NetMedika home">
            <img src="/netmedika-auth-logo.png" alt="NetMedika" />
          </Link>

          {created ? (
            <div role="status" className="rounded-2xl border border-[#99F6E4] bg-[#F0FAF5] p-6">
              <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-[#0F766E] text-white"><Mail size={20} /></div>
              <h2 className="text-2xl font-bold text-[#000024]">You’re registered</h2>
              <p className="mt-3 text-sm leading-6 text-slate-600">Your customer account is ready. Sign in to the web or mobile app to place and track medicine orders.</p>
              <Link to="/login" className="auth-primary-link mt-6 inline-flex items-center gap-2 text-sm">Sign in to your account <ArrowRight size={15} /></Link>
            </div>
          ) : (
            <>
              <div className="mb-3">
                <h2 className="text-[26px] font-semibold tracking-tight text-slate-900">Sign up</h2>
                <p className="mt-2 text-sm leading-6 text-slate-500">Create your account to request medicines and follow every update.</p>
              </div>

              <form onSubmit={handleSubmit}>
                <AuthInput id="register-name" label="Full name" type="text" autoComplete="name" placeholder="Your name" value={username} onChange={setUsername} icon={<UserRound size={16} />} />
                <AuthInput id="register-email" label="Email" type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={setEmail} icon={<Mail size={16} />} />
                <AuthInput id="register-password" label="Password" type="password" autoComplete="new-password" placeholder="At least 8 characters" value={password} onChange={setPassword} icon={<LockKeyhole size={16} />} />
                <AuthInput id="register-confirm-password" label="Confirm password" type="password" autoComplete="new-password" placeholder="Re-enter your password" value={confirmPassword} onChange={setConfirmPassword} icon={<LockKeyhole size={16} />} />
                <Button type="submit" isLoading={isLoading} className="netmedika-login__submit mt-1 h-11 w-full rounded-lg text-sm font-semibold" rightIcon={<ArrowRight size={15} />}>SIGN UP</Button>
              </form>
              <p className="mt-6 text-center text-xs text-slate-500">Already have Account? <Link to="/login" className="auth-primary-link">Sign in</Link></p>
            </>
          )}
          <p className="mt-8 text-center text-[10px] text-slate-400">&copy; {new Date().getFullYear()} NetMedika. All rights reserved.</p>
        </div>
      </section>
    </main>
  );
};

function AuthInput({ id, label, type, autoComplete, placeholder, value, onChange, icon }: {
  id: string;
  label: string;
  type: string;
  autoComplete: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  icon: React.ReactNode;
}) {
  const [focused, setFocused] = useState(false);
  return (
    <div className="netmedika-login__field mb-6">
      <label htmlFor={id} className="mb-2 block text-[10px] font-semibold uppercase tracking-[0.15em] text-slate-500">{label}</label>
      <div className="flex items-start gap-3">
        <span className={`mt-0.5 ${focused ? 'text-[#115E59]' : 'text-slate-400'}`}>{icon}</span>
        <div className="min-w-0 flex-1 border-b-[1.5px] transition-colors" style={{ borderColor: focused ? '#115E59' : '#DCE5E2' }}>
          <input id={id} type={type} autoComplete={autoComplete} placeholder={placeholder} value={value} onChange={(event) => onChange(event.target.value)} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)} required minLength={type === 'password' ? 8 : undefined} className="netmedika-login__input w-full bg-transparent pb-2 text-sm text-slate-800 outline-none placeholder:text-slate-400" />
        </div>
      </div>
    </div>
  );
}
