import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, KeyRound, Mail } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '../components/common/Button';
import { useNotification } from '../context/NotificationContext';
import { api } from '../services/api';
import { forgotPasswordSchema } from '../schemas/auth';
import './Login.css';

export const ForgotPassword: React.FC = () => {
  const { error } = useNotification();
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const validation = forgotPasswordSchema.safeParse({ email });
    if (!validation.success) {
      error('Check your email', validation.error.issues[0]?.message || 'Enter a valid email address.');
      return;
    }
    setIsLoading(true);
    try {
      await api.requestPasswordReset(validation.data.email);
      setSubmitted(true);
    } catch (err) {
      error('Could not request a reset', err instanceof Error ? err.message : 'Please try again.');
    } finally {
      setIsLoading(false);
    }
  }

  return <main className="netmedika-login min-h-screen bg-white lg:grid lg:grid-cols-2">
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
        <Link to="/" className="netmedika-login__logo" aria-label="NetMedika home"><img src="/netmedika-auth-logo.png" alt="NetMedika" className="brand-logo-green" /></Link>
        <Link to="/login" className="auth-primary-link mb-8 inline-flex items-center gap-2 text-xs"><ArrowLeft size={15} /> Back to sign in</Link>
        <div className="mb-7">
          <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-[#F3FAF7] text-[#115E59]"><KeyRound size={19} /></div>
          <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.17em] text-[#115E59]">Account security</p>
          <h2 className="text-[26px] font-semibold tracking-tight text-slate-900">Forgot password?</h2>
          <p className="mt-2 text-sm leading-6 text-slate-500">Enter your account email and we’ll send a password reset link if an account matches.</p>
        </div>

        {submitted ? <div role="status" className="rounded-2xl border border-[#BBF7D0] bg-[#F3FAF7] p-5"><p className="text-sm font-bold text-slate-800">Check your inbox</p><p className="mt-2 text-xs leading-5 text-slate-600">If an account exists for {email}, reset instructions will be sent when email delivery is configured.</p></div> : <form onSubmit={handleSubmit} noValidate>
          <label htmlFor="reset-email" className="netmedika-login__field mb-6 block"><span className="mb-2 block text-[10px] font-semibold uppercase tracking-[0.15em] text-slate-500">Email address</span><span className="flex items-start gap-3"><Mail size={16} className="mt-0.5 text-slate-400" /><input id="reset-email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" className="netmedika-login__input w-full border-b border-slate-200 bg-transparent pb-2 text-sm text-slate-800 outline-none placeholder:text-slate-400 focus:border-[#115E59]" /></span></label>
          <Button type="submit" isLoading={isLoading} className="netmedika-login__submit mt-2 h-11 w-full rounded-lg text-sm font-semibold" rightIcon={<ArrowRight size={15} />}>Send reset link</Button>
        </form>}
        <p className="mt-8 text-center text-[10px] text-slate-400">&copy; {new Date().getFullYear()} NetMedika. All rights reserved.</p>
      </div>
    </section>
  </main>;
};
