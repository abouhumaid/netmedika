import React, { useState } from 'react';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { useNotification } from '../../context/NotificationContext';
import { api } from '../../services/api';
import { changePasswordSchema } from '../../schemas/auth';
import { CustomerShell } from './Shell';

export function CustomerChangePasswordPage() {
  const { success, error } = useNotification();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [saving, setSaving] = useState(false);
  async function changePassword(event: React.FormEvent) {
    event.preventDefault();
    const validation = changePasswordSchema.safeParse({ currentPassword, newPassword, confirmPassword });
    if (!validation.success) { error('Check your password details', validation.error.issues[0]?.message || 'Review the fields and try again.'); return; }
    setSaving(true);
    try {
      const result = await api.changePassword({ current_password: validation.data.currentPassword, new_password: validation.data.newPassword });
      success('Password updated', result.message);
      setCurrentPassword(''); setNewPassword(''); setConfirmPassword('');
    } catch (err) { error('Could not change password', err instanceof Error ? err.message : 'Please try again.'); }
    finally { setSaving(false); }
  }
  const passwordFields: { id: string; label: string; value: string; setValue: React.Dispatch<React.SetStateAction<string>> }[] = [
    { id: 'current-password', label: 'Current password', value: currentPassword, setValue: setCurrentPassword },
    { id: 'new-password', label: 'New password', value: newPassword, setValue: setNewPassword },
    { id: 'confirm-password', label: 'Confirm new password', value: confirmPassword, setValue: setConfirmPassword },
  ];
  return <CustomerShell title="Change password" subtitle="Keep your NetMedika account secure with a strong password.">
    <form onSubmit={changePassword} className="max-w-xl rounded-3xl border border-slate-100 bg-white p-5 shadow-sm sm:p-7">
      {passwordFields.map(({ id, label, value, setValue }) => <label key={id} className="mb-5 block"><span className="mb-2 block text-xs font-bold text-slate-700">{label}</span><input id={id} type="password" autoComplete={id === 'current-password' ? 'current-password' : 'new-password'} required value={value} onChange={(event) => setValue(event.target.value)} className="customer-input w-full" /></label>)}
      <button disabled={saving} className="mt-1 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#0F766E] px-5 text-xs font-extrabold text-white transition hover:bg-[#115E59] disabled:opacity-60">{saving && <LoadingSpinner size="sm" />}{saving ? 'Updating…' : 'Update password'}</button>
    </form>
  </CustomerShell>;
}
