import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck, Upload } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useNotification } from '../../context/NotificationContext';
import { api } from '../../services/api';
import { QuantityStepper } from '../../components/customer/QuantityStepper';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { MAX_PENDING_ORDERS } from '../../constants/orderLimits';
import { CustomerShell } from './Shell';

export function CustomerOrderPage() {
  const { user } = useAuth();
  const { success, error } = useNotification();
  const navigate = useNavigate();
  const [medicine, setMedicine] = useState('');
  const [form, setForm] = useState('Tablet');
  const [strength, setStrength] = useState('');
  const [address, setAddress] = useState(user?.address || '');
  const [quantity, setQuantity] = useState(1);
  const [pendingOrderCount, setPendingOrderCount] = useState<number | null>(null);
  const [checkingPendingOrders, setCheckingPendingOrders] = useState(true);
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => {
    let active = true;
    api.getMyOrders(0, 1)
      .then((result) => {
        if (active) setPendingOrderCount(result.pending_orders ?? result.orders.filter((order) => order.status === 'pending').length);
      })
      .catch(() => undefined)
      .finally(() => { if (active) setCheckingPendingOrders(false); });
    return () => { active = false; };
  }, []);
  useEffect(() => { if (user?.address) setAddress((current) => current || user.address || ''); }, [user?.address]);
  useEffect(() => {
    if (!file) { setPreviewUrl(null); return; }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);
  const hasMedicineDetails = Boolean(medicine.trim() && strength.trim());
  const canEnterDeliveryAddress = hasMedicineDetails || Boolean(file);
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (pendingOrderCount !== null && pendingOrderCount >= MAX_PENDING_ORDERS) {
      error('Pending order limit reached', `You can have up to ${MAX_PENDING_ORDERS} orders awaiting review. Try again after one is approved or rejected.`);
      return;
    }
    if (!medicine.trim() && !file) { error('Add medicine details', 'Enter a medicine name or attach a prescription.'); return; }
    if (!address.trim()) { error('Delivery address required', 'Enter where you would like this order delivered.'); return; }
    setSubmitting(true);
    try {
      await api.createOrder({ medicine_name: medicine.trim() || undefined, dosage_form: [form, strength.trim()].filter(Boolean).join(' · '), quantity, delivery_address: address.trim(), uploaded_image: file });
      success('Order request sent', 'Your pharmacy will review it and update its status.');
      navigate('/customer/orders');
    } catch (err) { error('Could not create order', err instanceof Error ? err.message : 'Please try again.'); }
    finally { setSubmitting(false); }
  }
  return <CustomerShell title="Place a medicine order" subtitle="Tell us what you need, or upload a prescription for the pharmacy to review.">
    {pendingOrderCount !== null && pendingOrderCount >= MAX_PENDING_ORDERS ? <section role="status" className="mx-auto max-w-2xl rounded-3xl border border-amber-200 bg-amber-50 p-6 text-center">
      <h2 className="text-base font-extrabold text-amber-900">Your orders are waiting for pharmacy review</h2>
      <p className="mt-2 text-sm leading-6 text-amber-800">You have {pendingOrderCount} pending orders. You can place another order after one is approved or rejected.</p>
      <button type="button" onClick={() => navigate('/customer/orders')} className="mt-4 rounded-xl bg-teal-700 px-4 py-2.5 text-xs font-extrabold text-white hover:bg-teal-800">Track your orders</button>
    </section> : <>
    <form onSubmit={submit} className="mx-auto grid max-w-6xl items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
      <section className="rounded-3xl border border-slate-100 bg-white p-5 shadow-sm sm:p-7">
        <h2 className="text-lg font-extrabold">Medicine details</h2><p className="mt-1 text-xs text-slate-500">Provide the medicine name and details when you know them.</p>
        <div className="mt-6 grid gap-5 sm:grid-cols-2">
          <label className="sm:col-span-2"><span className="mb-2 block text-xs font-bold text-slate-700">Medicine name</span><input value={medicine} onChange={(e) => setMedicine(e.target.value)} placeholder="e.g. Paracetamol" className="customer-input w-full" /></label>
          <label><span className="mb-2 block text-xs font-bold text-slate-700">Medicine type</span><select value={form} onChange={(e) => setForm(e.target.value)} className="customer-input w-full">{['Tablet','Capsule','Syrup','Injection','Drops','Inhaler','Cream','Other'].map((x) => <option key={x}>{x}</option>)}</select></label>
          <label><span className="mb-2 block text-xs font-bold text-slate-700">Strength / weight</span><input value={strength} onChange={(e) => setStrength(e.target.value)} placeholder="e.g. 250 mg" className="customer-input w-full" /></label>
          <div><span className="mb-2 block text-xs font-bold text-slate-700">Quantity</span><QuantityStepper value={quantity} onChange={setQuantity} /></div>
        </div>
        <div className="mt-6 border-t border-slate-100 pt-5">
          <span className="mb-2 block text-xs font-bold text-slate-700">Prescription image <span className="font-medium text-slate-400">(optional)</span></span>
          <label className="flex cursor-pointer items-center gap-4 rounded-2xl border border-dashed border-teal-200 bg-[#F7FBFA] p-4 transition hover:border-teal-400">
            {previewUrl ? <img src={previewUrl} alt="Prescription preview" className="h-20 w-20 shrink-0 rounded-xl object-cover" /> : <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#E8F5F2] text-[#0F766E]"><Upload size={20} /></span>}
            <span className="min-w-0 flex-1"><span className="block truncate text-xs font-extrabold text-slate-700">{file?.name || 'Upload prescription'}</span><span className="mt-1 block text-[10px] text-slate-500">JPEG, PNG, GIF or WebP · max 5 MB</span></span>
            <input type="file" accept="image/jpeg,image/png,image/gif,image/webp" onChange={(e) => setFile(e.target.files?.[0] || null)} className="sr-only" />
          </label>
          {file && <button type="button" onClick={() => setFile(null)} className="mt-2 text-xs font-bold text-rose-600">Remove file</button>}
        </div>
        {canEnterDeliveryAddress ? <label className="mt-6 block"><span className="mb-2 block text-xs font-bold text-slate-700">Delivery address</span><textarea required rows={3} value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Street, area, city" className="customer-input w-full resize-y" /></label> : <p className="mt-5 rounded-xl bg-slate-50 px-4 py-3 text-xs text-slate-500">Enter the medicine name and strength, or upload a prescription, to add a delivery address.</p>}
        <button disabled={submitting || checkingPendingOrders} className="mt-6 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#0F766E] px-5 text-xs font-extrabold text-white transition hover:bg-[#115E59] disabled:opacity-60">{submitting || checkingPendingOrders ? <LoadingSpinner size="sm" /> : null}{submitting ? 'Sending request…' : checkingPendingOrders ? 'Checking pending orders…' : 'Submit order request'}</button>
      </section>
      <aside className="h-fit rounded-3xl bg-[#0F766E] p-6 text-white shadow-sm"><span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/15"><ShieldCheck size={21} /></span><h2 className="mt-4 text-lg font-extrabold">What happens next?</h2><p className="mt-2 text-xs leading-5 text-teal-50/80">The pharmacy reviews your medicine details and prescription, then shares the order cost and next steps in your tracking page.</p><p className="mt-5 rounded-xl bg-white/10 p-3 text-[10px] leading-4 text-teal-50/80">Provide a medicine name and strength, or upload a prescription image. You can include both for extra detail.</p></aside>
    </form></>}
  </CustomerShell>;
}
