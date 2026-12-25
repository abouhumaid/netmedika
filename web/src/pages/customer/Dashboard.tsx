import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Clock3,
  FlaskConical,
  PackageCheck,
  ReceiptText,
  WalletCards,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useNotification } from '../../context/NotificationContext';
import { Button } from '../../components/common/Button';
import { api } from '../../services/api';
import type { Order, WalletSummary } from '../../types';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { CustomerHeader } from './Header';

const ACTIVE_STATUSES = new Set(['pending', 'verified', 'processing']);

export const CustomerDashboard: React.FC<{ preview?: boolean }> = ({ preview = false }) => {
  const { user } = useAuth();
  const { success, error } = useNotification();
  const [orders, setOrders] = useState<Order[]>(preview ? [{
    order_id: 'ORD-PREVIEW-01', user_id: 1, dosage_form: 'Tablet', medication_name: 'Vitamin D3',
    prescription_image: null, quantity: 2, delivery_address: '21 Allen Avenue, Ikeja', delivery_fee: 2500,
    total_amount: 2500, status: 'verified', rejection_reason: null,
    created_at: new Date().toISOString(), updated_at: new Date().toISOString(),
  }] : []);
  const [wallet, setWallet] = useState<WalletSummary | null>(preview ? {
    balance: 12500, currency: 'NGN', transactions: [
      { id: 'preview-credit', direction: 'credit', amount: 15000, description: 'Wallet funding via Paystack', created_at: new Date().toISOString() },
      { id: 'preview-debit', direction: 'debit', amount: 2500, description: 'Payment for order ORD-PREVIEW-01', created_at: new Date(Date.now() - 86_400_000).toISOString() },
    ],
  } : null);
  const [isLoading, setIsLoading] = useState(!preview);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isFundingOpen, setIsFundingOpen] = useState(false);
  const [isOrderOpen, setIsOrderOpen] = useState(false);
  const [fundAmount, setFundAmount] = useState('');
  const [isFunding, setIsFunding] = useState(false);
  const [payingOrder, setPayingOrder] = useState<string | null>(null);
  const [medicineName, setMedicineName] = useState('');
  const [dosageForm, setDosageForm] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState(user?.address || '');
  const [quantity, setQuantity] = useState('1');
  const [prescriptionFile, setPrescriptionFile] = useState<File | null>(null);
  const [isSubmittingOrder, setIsSubmittingOrder] = useState(false);

  const refresh = useCallback(async (showSpinner = false) => {
    if (showSpinner) setIsRefreshing(true);
    try {
      const [orderResult, walletResult] = await Promise.allSettled([
        api.getMyOrders(0, 20),
        api.getWallet(),
      ]);
      const failedRequests: string[] = [];

      if (orderResult.status === 'fulfilled') {
        setOrders(orderResult.value.orders || []);
      } else {
        const reason = orderResult.reason;
        failedRequests.push(`orders${reason instanceof Error ? ` (${reason.message})` : ''}`);
      }

      if (walletResult.status === 'fulfilled') {
        setWallet(walletResult.value);
      } else {
        setWallet(null);
        const reason = walletResult.reason;
        failedRequests.push(`wallet${reason instanceof Error ? ` (${reason.message})` : ''}`);
      }

      if (failedRequests.length > 0) {
        error(
          'Some dashboard data could not load',
          `Could not load ${failedRequests.join(' and ')}. Refresh to try again.`,
        );
      }
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [error]);

  useEffect(() => {
    if (!preview) void refresh();
  }, [preview, refresh]);

  // useEffect(() => {
  //   if (preview) return;
  //   const reference = searchParams.get('reference');
  //   if (!reference) return;
  //   let active = true;
  //   api.verifyWalletFunding(reference)
  //     .then((result) => {
  //       if (!active) return;
  //       success('Wallet funded', `₦${result.amount.toLocaleString('en-NG')} has been added to your wallet.`);
  //       void refresh();
  //     })
  //     .catch((err: unknown) => error('Funding not confirmed', err instanceof Error ? err.message : 'Check your wallet activity or try again.'))
  //     .finally(() => {
  //       if (active) setSearchParams({}, { replace: true });
  //     });
  //   return () => { active = false; };
  // }, [error, preview, refresh, searchParams, setSearchParams, success]);

  const activeOrders = useMemo(() => orders.filter((order) => ACTIVE_STATUSES.has(order.status)), [orders]);
  const recentOrders = useMemo(() => orders.slice(0, 4), [orders]);
  const greetingName = preview ? 'Customer' : user?.username?.split(/\s+/)[0] || 'there';

  async function handleCreateOrder(event: React.FormEvent) {
    event.preventDefault();
    if (!medicineName.trim() && !prescriptionFile) {
      error('Add medicine details', 'Enter a medicine name or attach a prescription image.');
      return;
    }
    setIsSubmittingOrder(true);
    try {
      await api.createOrder({
        medicine_name: medicineName.trim() || undefined,
        dosage_form: dosageForm.trim() || undefined,
        quantity: Math.max(1, Number(quantity) || 1),
        delivery_address: deliveryAddress.trim() || undefined,
        uploaded_image: prescriptionFile,
      });
      success('Order request sent', 'Your pharmacy will review the request and update you here.');
      setMedicineName('');
      setDosageForm('');
      setPrescriptionFile(null);
      setIsOrderOpen(false);
      await refresh();
    } catch (err) {
      error('Could not create order', err instanceof Error ? err.message : 'Please try again.');
    } finally {
      setIsSubmittingOrder(false);
    }
  }

  async function handleFundWallet(event: React.FormEvent) {
    event.preventDefault();
    const amount = Number(fundAmount);
    if (!Number.isFinite(amount) || amount < 100) {
      error('Minimum amount is ₦100', 'Enter an amount of ₦100 or more.');
      return;
    }
    setIsFunding(true);
    try {
      const payment = await api.initializeWalletFunding(amount);
      window.location.assign(payment.authorization_url);
    } catch (err) {
      error('Could not start payment', err instanceof Error ? err.message : 'Please try again.');
      setIsFunding(false);
    }
  }

  async function handleWalletPayment(order: Order) {
    setPayingOrder(order.order_id);
    try {
      const result = await api.payOrderWithWallet(order.order_id);
      success('Payment complete', result.message);
      await refresh();
    } catch (err) {
      error('Payment failed', err instanceof Error ? err.message : 'Please check your balance and try again.');
    } finally {
      setPayingOrder(null);
    }
  }

  if (isLoading) {
    return <div className="flex min-h-screen items-center justify-center bg-[#F5F7F6] text-sm font-semibold text-slate-500">Loading your health hub…</div>;
  }

  return (
    <main className="min-h-screen bg-[#F5F7F6] text-[#172321]">
      <CustomerHeader preview={preview} refreshing={isRefreshing} onRefresh={() => void refresh(true)} walletBalance={wallet?.balance} />

      <div className="mx-auto max-w-7xl px-4 pb-12 pt-7 sm:px-8 sm:pt-10 lg:px-12">
        <section className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#0F766E] to-[#115E59] px-6 py-7 text-white shadow-[0_22px_50px_rgba(15,118,110,.17)] sm:px-9 sm:py-9">
          <div className="absolute -right-12 -top-20 h-64 w-64 rounded-full border border-white/10" />
          <div className="absolute -bottom-28 right-24 h-56 w-56 rounded-full border border-white/10" />
          <div className="relative max-w-2xl">
            <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-teal-100">Your health hub</p>
            <h1 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">Hello, {greetingName}.</h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-teal-50/80 sm:text-base">Manage your medicine orders, check their progress, and pay securely from your NetMedika wallet.</p>
          </div>
        </section>

        <section className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="rounded-[22px] border border-slate-100 bg-white p-5 shadow-sm">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E8F5F2] text-[#0F766E]"><PackageCheck size={19} /></span>
              <p className="mt-4 text-2xl font-extrabold">{activeOrders.length}</p>
              <p className="mt-1 text-xs font-semibold text-slate-500">Active orders</p>
            </div>
            <div className="rounded-[22px] border border-slate-100 bg-white p-5 shadow-sm">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600"><ReceiptText size={19} /></span>
              <p className="mt-4 text-2xl font-extrabold">{orders.length}</p>
              <p className="mt-1 text-xs font-semibold text-slate-500">Recent orders</p>
            </div>
            <div className="rounded-[22px] border border-slate-100 bg-white p-5 shadow-sm">
              <div className="flex items-start justify-between gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E8F5F2] text-[#0F766E]"><FlaskConical size={19} /></span><span className="rounded-full bg-amber-50 px-2.5 py-1 text-[9px] font-extrabold uppercase tracking-wide text-amber-700">Coming soon</span></div>
              <p className="mt-4 text-base font-extrabold">Lab tests</p>
              <p className="mt-1 text-xs leading-5 text-slate-500">Book diagnostic tests and manage results from your account.</p>
            </div>
        </section>

        <section className="mt-8">
          <div>
            <div className="mb-4 flex items-center justify-between">
              <div><h2 className="mt-1 text-xl font-extrabold">Recent orders</h2></div>
              <Link to="/customer/orders" className="inline-flex items-center gap-1 text-xs font-bold text-[#0F766E] hover:text-[#115E59]">Track all <ArrowRight size={14} /></Link>
            </div>
            <div className="overflow-hidden rounded-[22px] border border-slate-100 bg-white shadow-sm">
              {recentOrders.length ? recentOrders.map((order, index) => (
                <OrderRow key={order.order_id} order={order} isLast={index === recentOrders.length - 1} isPaying={payingOrder === order.order_id} preview={preview} walletBalance={wallet?.balance || 0} onPay={() => void handleWalletPayment(order)} onFund={() => { setFundAmount(String(Math.max(100, Math.ceil(order.total_amount - (wallet?.balance || 0))))); setIsFundingOpen(true); }} />
              )) : (
                <div className="flex flex-col items-center px-6 py-10 text-center">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E8F5F2] text-[#0F766E]"><PackageCheck size={22} /></span>
                  <h3 className="mt-3 text-sm font-extrabold">Your orders will show here</h3>
                  <p className="mt-1 max-w-xs text-xs leading-5 text-slate-500">Send a medicine request or prescription to get started.</p>
                  <button type="button" onClick={() => setIsOrderOpen(true)} className="mt-4 inline-flex items-center gap-1.5 text-xs font-extrabold text-[#0F766E]">Create your first order <ArrowRight size={14} /></button>
                </div>
              )}
            </div>
          </div>

        </section>
      </div>

      {isOrderOpen && <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#000024]/45 p-4 backdrop-blur-sm" onClick={() => setIsOrderOpen(false)}>
        <div role="dialog" aria-modal="true" aria-labelledby="new-order-title" className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-[26px] bg-white p-6 shadow-2xl sm:p-7" onClick={(event) => event.stopPropagation()}>
          <div className="flex items-start justify-between"><div><span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#E8F5F2] text-[#0F766E]"><PackageCheck size={21} /></span><h2 id="new-order-title" className="mt-4 text-xl font-extrabold">New medicine request</h2><p className="mt-1 text-xs text-slate-500">Your pharmacy will review the request before confirming the cost.</p></div><button type="button" aria-label="Close" onClick={() => setIsOrderOpen(false)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"><X size={18} /></button></div>
          <form onSubmit={handleCreateOrder} className="mt-6 space-y-4">
            <FormField id="medicine-name" label="Medicine name"><input id="medicine-name" value={medicineName} onChange={(event) => setMedicineName(event.target.value)} placeholder="Enter medicine name" className="customer-input" /></FormField>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField id="dosage-form" label="Dosage form"><input id="dosage-form" value={dosageForm} onChange={(event) => setDosageForm(event.target.value)} placeholder="Tablet, syrup…" className="customer-input" /></FormField>
              <FormField id="order-quantity" label="Quantity"><input id="order-quantity" type="number" min="1" max="99" value={quantity} onChange={(event) => setQuantity(event.target.value)} className="customer-input" /></FormField>
            </div>
            <FormField id="delivery-address" label="Delivery address"><textarea id="delivery-address" rows={2} value={deliveryAddress} onChange={(event) => setDeliveryAddress(event.target.value)} placeholder="Where should we deliver?" className="customer-input resize-y" /></FormField>
            <FormField id="prescription-file" label="Prescription image (optional)"><input id="prescription-file" type="file" accept="image/*" onChange={(event) => setPrescriptionFile(event.target.files?.[0] || null)} className="block w-full text-xs text-slate-500 file:mr-3 file:rounded-lg file:border-0 file:bg-[#E8F5F2] file:px-3 file:py-2 file:text-xs file:font-bold file:text-[#0F766E]" /></FormField>
            <Button type="submit" isLoading={isSubmittingOrder} className="h-11 w-full rounded-xl bg-[#0F766E] text-sm font-bold hover:bg-[#115E59]" rightIcon={<ArrowRight size={15} />}>Send for pharmacy review</Button>
          </form>
        </div>
      </div>}

      {isFundingOpen && <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#000024]/45 p-4 backdrop-blur-sm" onClick={() => setIsFundingOpen(false)}>
        <div role="dialog" aria-modal="true" aria-labelledby="fund-wallet-title" className="w-full max-w-md rounded-[26px] bg-white p-6 shadow-2xl sm:p-7" onClick={(event) => event.stopPropagation()}>
          <div className="flex items-start justify-between"><div><span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#E8F5F2] text-[#0F766E]"><WalletCards size={21} /></span><h2 id="fund-wallet-title" className="mt-4 text-xl font-extrabold">Add funds to wallet</h2><p className="mt-1 text-xs text-slate-500">Choose an amount to securely add with Paystack.</p></div><button type="button" aria-label="Close" onClick={() => setIsFundingOpen(false)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"><X size={18} /></button></div>
          <form onSubmit={handleFundWallet} className="mt-6">
            <label htmlFor="fund-amount" className="mb-2 block text-xs font-bold text-slate-600">Amount in Nigerian naira</label>
            <div className="flex items-center rounded-xl border border-slate-200 px-3 focus-within:border-[#0F766E] focus-within:ring-2 focus-within:ring-[#0F766E]/10"><span className="font-bold text-slate-400">₦</span><input id="fund-amount" type="number" min="100" step="1" required value={fundAmount} onChange={(event) => setFundAmount(event.target.value)} placeholder="5,000" className="h-12 w-full bg-transparent px-2 text-sm font-semibold text-slate-800 outline-none" /></div>
            <p className="mt-2 text-[10px] text-slate-400">Minimum top-up: ₦100. Your wallet is credited after Paystack confirms payment.</p>
            <Button type="submit" isLoading={isFunding} className="mt-5 h-11 w-full rounded-xl bg-[#0F766E] text-sm font-bold hover:bg-[#115E59]" rightIcon={<ArrowRight size={15} />}>Continue to Paystack</Button>
          </form>
        </div>
      </div>}
    </main>
  );
};

function OrderRow({ order, isLast, isPaying, preview, walletBalance, onPay, onFund }: { order: Order; isLast: boolean; isPaying: boolean; preview: boolean; walletBalance: number; onPay: () => void; onFund: () => void }) {
  const isVerified = order.status === 'verified';
  const statusTone = ['paid', 'completed', 'delivered'].includes(order.status)
    ? 'bg-emerald-50 text-emerald-700'
    : ['verified', 'processing'].includes(order.status)
      ? 'bg-indigo-50 text-indigo-700'
      : ['rejected', 'cancelled'].includes(order.status)
        ? 'bg-rose-50 text-rose-700'
        : 'bg-amber-50 text-amber-700';

  return (
    <div className={`flex flex-wrap items-center gap-3 px-4 py-4 sm:px-5 ${isLast ? '' : 'border-b border-slate-100'}`}>
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E8F5F2] text-[#0F766E]"><PackageCheck size={19} /></span>
      <span className="min-w-[8rem] flex-1"><span className="block truncate text-xs font-extrabold text-slate-800">{order.medication_name || 'Prescription order'}</span><span className="mt-1 block text-[10px] text-slate-400">#{order.order_id} · {formatDate(order.created_at)}</span></span>
      <span className={`rounded-lg px-2.5 py-1.5 text-[9px] font-extrabold uppercase tracking-wide ${statusTone}`}>{order.status}</span>
      {order.total_amount > 0 && <span className="w-full pl-[3.25rem] text-[11px] font-bold text-slate-600 sm:w-auto sm:pl-0">{formatCurrency(order.total_amount)}</span>}
      {isVerified && order.total_amount > 0 && <button type="button" onClick={walletBalance >= order.total_amount ? onPay : onFund} disabled={isPaying || preview} className="ml-auto inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#0F766E] px-3 text-[10px] font-extrabold text-white transition hover:bg-[#115E59] disabled:opacity-60">{preview ? <WalletCards size={13} /> : isPaying ? <Clock3 size={13} className="animate-spin" /> : walletBalance >= order.total_amount ? <CheckCircle2 size={13} /> : <WalletCards size={13} />}{preview ? 'Preview only' : isPaying ? 'Paying…' : walletBalance >= order.total_amount ? 'Pay with wallet' : 'Top up to pay'}</button>}
      {isVerified && order.total_amount <= 0 && <span className="ml-auto text-[10px] font-semibold text-slate-400">Awaiting price</span>}
    </div>
  );
}

function FormField({ id, label, children }: { id: string; label: string; children: React.ReactNode }) {
  return <div><label htmlFor={id} className="mb-1.5 block text-[11px] font-bold text-slate-600">{label}</label>{children}</div>;
}
