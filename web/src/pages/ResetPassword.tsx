import React, { useState } from 'react';
import { ArrowRight, KeyRound, LockKeyhole } from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '../components/common/Button';
import { useNotification } from '../context/NotificationContext';
import { api } from '../services/api';
import { resetPasswordSchema } from '../schemas/auth';
import './Login.css';

export const ResetPassword: React.FC = () => {
  const { error, success } = useNotification();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get('token') || '';
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!token) { error('Reset link missing', 'Request a new password reset link and try again.'); return; }
    const validation = resetPasswordSchema.safeParse({ newPassword, confirmPassword });
    if (!validation.success) {
      error('Check your new password', validation.error.issues[0]?.message || 'Review the fields and try again.');
      return;
    }
    setIsLoading(true);
    try {
      const result = await api.resetPassword(token, validation.data.newPassword);
      success('Password reset', result.message);
      navigate('/login', { replace: true });
    } catch (err) {
      error('Could not reset password', err instanceof Error ? err.message : 'Request a new reset link and try again.');
    } finally {
      setIsLoading(false);
    }
  }

  return <main className="netmedika-login min-h-screen bg-white lg:grid lg:grid-cols-2">
    <section className="netmedika-login__brand relative hidden min-h-screen items-center justify-center overflow-hidden bg-gradient-to-br from-[#0F766E] to-[#115E59] px-10 lg:flex">
      <div className="absolute inset-0 opacity-[0.055]" style={{ backgroundImage: 'radial-gradient(circle, #fff 1px, transparent 1px)', backgroundSize: '22px 22px' }} />
      <div className="relative z-10 flex max-w-md flex-col items-center text-center"><p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#E8F5F2]">Medicine order platform</p><h1 className="mt-4 text-4xl font-bold leading-tight text-white">We help you find the medicine you need.</h1><p className="mt-4 max-w-sm text-base leading-7 text-white/85">Send a medicine request or prescription, and NetMedika searches across pharmacies to source it for you.</p><div className="mt-8 rounded-2xl border border-white/20 bg-white/10 px-5 py-4 text-left text-sm leading-6 text-white/90 backdrop-blur-sm">Follow your request and get updates as we check availability and arrange the next steps.</div></div>
    </section>
    <section className="netmedika-login__panel flex min-h-screen items-center justify-center bg-white px-6 py-10 sm:px-10"><div className="netmedika-login__content w-full max-w-[390px]">
      <Link to="/" className="netmedika-login__logo" aria-label="NetMedika home"><img src="/netmedika-auth-logo.png" alt="NetMedika" className="brand-logo-green" /></Link>
      <Link to="/login" className="auth-primary-link mb-8 inline-flex items-center gap-2 text-xs">Back to sign in</Link>
      <div className="mb-7"><div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-[#F3FAF7] text-[#115E59]"><KeyRound size={19} /></div><p className="mb-1 text-[10px] font-bold uppercase tracking-[0.17em] text-[#115E59]">Account security</p><h2 className="text-[26px] font-semibold tracking-tight text-slate-900">Reset password</h2><p className="mt-2 text-sm leading-6 text-slate-500">Choose a new password with at least 8 characters.</p></div>
      {!token ? <div role="alert" className="rounded-xl border border-amber-100 bg-amber-50 p-4 text-xs leading-5 text-amber-800">This reset link is missing its token. <Link to="/forgot-password" className="font-bold underline">Request another link</Link>.</div> : <form onSubmit={handleSubmit} noValidate>
        <AuthPassword id="reset-password" label="New password" value={newPassword} onChange={setNewPassword} />
        <AuthPassword id="confirm-reset-password" label="Confirm new password" value={confirmPassword} onChange={setConfirmPassword} />
        <Button type="submit" isLoading={isLoading} className="netmedika-login__submit mt-2 h-11 w-full rounded-lg text-sm font-semibold" rightIcon={<ArrowRight size={15} />}>Reset password</Button>
      </form>}
      <p className="mt-8 text-center text-[10px] text-slate-400">&copy; {new Date().getFullYear()} NetMedika. All rights reserved.</p>
    </div></section>
  </main>;
};

function AuthPassword({ id, label, value, onChange }: { id: string; label: string; value: string; onChange: (value: string) => void }) {
  return <label htmlFor={id} className="netmedika-login__field mb-6 block"><span className="mb-2 block text-[10px] font-semibold uppercase tracking-[0.15em] text-slate-500">{label}</span><span className="flex items-start gap-3"><LockKeyhole size={16} className="mt-0.5 text-slate-400" /><input id={id} type="password" autoComplete="new-password" required minLength={8} value={value} onChange={(event) => onChange(event.target.value)} className="netmedika-login__input w-full border-b border-slate-200 bg-transparent pb-2 text-sm text-slate-800 outline-none placeholder:text-slate-400 focus:border-[#115E59]" /></span></label>;
}
