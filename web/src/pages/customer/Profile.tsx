import React, { useEffect, useState } from 'react';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { useAuth } from '../../context/AuthContext';
import { useNotification } from '../../context/NotificationContext';
import { api } from '../../services/api';
import { CustomerShell } from './Shell';

export function CustomerProfilePage() {
  const { user, updateUser } = useAuth();
  const { success, error } = useNotification();
  const [username, setUsername] = useState(user?.username || '');
  const [phone, setPhone] = useState(user?.phone_number || '');
  const [address, setAddress] = useState(user?.address || '');
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    setUsername(user?.username || '');
    setPhone(user?.phone_number || '');
    setAddress(user?.address || '');
  }, [user]);
  async function save(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    try {
      const updated = await api.updateMe({ username: username.trim(), phone_number: phone.trim() || null, address: address.trim() || null });
      updateUser(updated);
      success('Profile updated', 'Your customer details have been saved.');
    } catch (err) { error('Could not save profile', err instanceof Error ? err.message : 'Please try again.'); }
    finally { setSaving(false); }
  }
  return <CustomerShell title="Your profile" subtitle="Manage the details used for your NetMedika account and deliveries.">
    <form onSubmit={save} className="max-w-2xl rounded-3xl border border-slate-100 bg-white p-5 shadow-sm sm:p-7">
      <label className="mb-5 block"><span className="mb-2 block text-xs font-bold text-slate-700">Full name</span><input required value={username} onChange={(event) => setUsername(event.target.value)} className="customer-input w-full" /></label>
      <label className="mb-5 block"><span className="mb-2 block text-xs font-bold text-slate-700">Email address</span><input disabled value={user?.email || ''} className="customer-input w-full bg-slate-50 text-slate-500" /></label>
      <label className="mb-5 block"><span className="mb-2 block text-xs font-bold text-slate-700">Phone number</span><input value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="Add a phone number" className="customer-input w-full" /></label>
      <label className="block"><span className="mb-2 block text-xs font-bold text-slate-700">Delivery address</span><textarea rows={3} value={address} onChange={(event) => setAddress(event.target.value)} placeholder="Street, area, city" className="customer-input w-full resize-y" /></label>
      <button disabled={saving} className="mt-6 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#0F766E] px-5 text-xs font-extrabold text-white transition hover:bg-[#115E59] disabled:opacity-60">{saving && <LoadingSpinner size="sm" />}{saving ? 'Saving…' : 'Save profile'}</button>
    </form>
  </CustomerShell>;
}
