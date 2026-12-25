import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArrowDownToLine, ArrowUpFromLine, LoaderCircle, Minus, Plus, RefreshCw, WalletCards, X } from 'lucide-react';
import { useNotification } from '../../context/NotificationContext';
import { api } from '../../services/api';
import type { WalletSummary } from '../../types';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { CustomerShell } from './Shell';

const bankOptions = ['Access Bank', 'Ecobank', 'Fidelity Bank', 'First Bank', 'FCMB', 'GTBank', 'Keystone Bank', 'Polaris Bank', 'Stanbic IBTC', 'Sterling Bank', 'Union Bank', 'UBA', 'Wema Bank', 'Zenith Bank'];

export function CustomerWalletPage() {
  const { success, error } = useNotification();
  const [searchParams, setSearchParams] = useSearchParams();
  const [wallet, setWallet] = useState<WalletSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [amount, setAmount] = useState('');
  const [funding, setFunding] = useState(false);
  const [fundingOpen, setFundingOpen] = useState(false);
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const [bank, setBank] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const refresh = useCallback(async (manual = false) => {
    manual ? setRefreshing(true) : setLoading(true);
    try { setWallet(await api.getWallet()); }
    catch (err) { error('Could not load wallet', err instanceof Error ? err.message : 'Please try again.'); }
    finally { setLoading(false); setRefreshing(false); }
  }, [error]);

  useEffect(() => { void refresh(); }, [refresh]);
  useEffect(() => {
    const reference = searchParams.get('reference');
    if (!reference) return;
    let active = true;
    api.verifyWalletFunding(reference)
      .then((result) => { if (active) { success('Wallet funded', `${formatCurrency(result.amount)} has been added to your wallet.`); void refresh(); } })
      .catch((err: unknown) => error('Funding not confirmed', err instanceof Error ? err.message : 'Check your wallet activity or try again.'))
      .finally(() => { if (active) setSearchParams({}, { replace: true }); });
    return () => { active = false; };
  }, [error, refresh, searchParams, setSearchParams, success]);

  async function fund(event: React.FormEvent) {
    event.preventDefault();
    const value = Number(amount);
    if (!Number.isFinite(value) || value < 100) { error('Minimum amount is ₦100', 'Enter an amount of ₦100 or more.'); return; }
    setFunding(true);
    try {
      const result = await api.initializeWalletFunding(value);
      window.location.assign(result.authorization_url);
    } catch (err) {
      error('Could not start payment', err instanceof Error ? err.message : 'Please try again.');
      setFunding(false);
    }
  }

  function requestWithdrawal(event: React.FormEvent) {
    event.preventDefault();
    error('Withdrawals unavailable', 'Automated bank transfers are not configured yet. No funds have been withdrawn.');
  }

  return <CustomerShell title="Wallet management" subtitle="Add funds for approved orders and review your wallet activity.">
    {loading ? <div className="rounded-3xl bg-white p-12 text-center text-sm text-slate-500"><LoaderCircle className="mx-auto mb-2 animate-spin" size={22} />Loading your wallet…</div> : <div className="grid gap-6 lg:grid-cols-2">
      <section className="rounded-3xl bg-gradient-to-br from-[#0F766E] to-[#115E59] p-6 text-white shadow-sm sm:col-span-2 sm:p-8">
        <span className="ml-auto flex w-fit items-center gap-2 rounded-full bg-white/15 px-3 py-1.5 text-[10px] font-extrabold"><WalletCards size={14} /> NGN WALLET</span>
        <div className="mt-6 flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15"><WalletCards size={24} /></div>
        <p className="mt-5 text-xs font-bold text-teal-100">Available balance</p>
        <h2 className="mt-2 text-4xl font-extrabold tracking-tight">{formatCurrency(wallet?.balance || 0)}</h2>
        <div className="mt-6 grid max-w-xl gap-3 sm:grid-cols-2">
          <button type="button" onClick={() => setFundingOpen(true)} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-white px-3 py-2 text-[11px] font-extrabold text-[#0F766E] transition hover:-translate-y-0.5 hover:bg-teal-50"><Plus size={15} />Add money</button>
          <button type="button" onClick={() => setWithdrawOpen(true)} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-white/30 bg-white/10 px-3 py-2 text-[11px] font-extrabold text-white transition hover:-translate-y-0.5 hover:bg-white/20"><Minus size={15} />Withdraw funds</button>
        </div>
      </section>

      <section className="rounded-3xl border border-slate-100 bg-white p-5 shadow-sm sm:col-span-2 sm:p-6">
        <div className="mb-4 flex items-center justify-between"><div><h2 className="text-lg font-extrabold">Wallet activity</h2><p className="mt-1 text-xs text-slate-500">Recent funding and order payments</p></div><button onClick={() => void refresh(true)} disabled={refreshing} aria-label="Refresh wallet activity" className="rounded-xl p-2 text-[#0F766E] hover:bg-[#E8F5F2] disabled:opacity-50"><RefreshCw size={16} className={refreshing ? 'animate-spin' : ''} /></button></div>
        {wallet?.transactions.length ? <div className="divide-y divide-slate-100">{wallet.transactions.map((item) => <div key={item.id} className="flex items-center gap-3 py-3"><span className={`flex h-9 w-9 items-center justify-center rounded-xl ${item.direction === 'credit' ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-100 text-slate-500'}`}>{item.direction === 'credit' ? <ArrowDownToLine size={16} /> : <ArrowUpFromLine size={16} />}</span><div className="min-w-0 flex-1"><p className="truncate text-xs font-extrabold text-slate-700">{item.description}</p><p className="mt-1 text-[10px] text-slate-400">{formatDate(item.created_at)}</p></div><span className={`text-xs font-extrabold ${item.direction === 'credit' ? 'text-emerald-600' : 'text-slate-700'}`}>{item.direction === 'credit' ? '+' : '−'}{formatCurrency(item.amount)}</span></div>)}</div> : <div className="rounded-2xl bg-[#F7FBFA] px-5 py-9 text-center"><span className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-[#E8F5F2] text-[#0F766E]"><WalletCards size={19} /></span><p className="mt-3 text-xs font-extrabold">No wallet activity yet</p><p className="mt-1 text-[10px] text-slate-500">Your transactions will appear here.</p></div>}
      </section>
    </div>}

    {fundingOpen && <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#000024]/45 p-4 backdrop-blur-sm" onClick={() => setFundingOpen(false)}><div role="dialog" aria-modal="true" aria-labelledby="fund-wallet-title" className="w-full max-w-md rounded-[26px] bg-white p-6 text-slate-800 shadow-2xl sm:p-7" onClick={(event) => event.stopPropagation()}><div className="flex items-start justify-between"><div><span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#E8F5F2] text-[#0F766E]"><WalletCards size={21} /></span><h2 id="fund-wallet-title" className="mt-4 text-xl font-extrabold">Add money to wallet</h2><p className="mt-1 text-xs text-slate-500">Use secure Paystack checkout to fund your wallet.</p></div><button type="button" aria-label="Close" onClick={() => setFundingOpen(false)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"><X size={18} /></button></div><div className="mt-5 grid grid-cols-2 gap-3"><div className="rounded-xl bg-slate-50 p-3"><p className="text-[10px] font-bold text-slate-400">Account name</p><p className="mt-1 text-xs font-extrabold text-slate-700">NetMedika Wallet</p></div><div className="rounded-xl bg-slate-50 p-3"><p className="text-[10px] font-bold text-slate-400">Account number</p><p className="mt-1 text-xs font-extrabold text-slate-700">Not configured</p></div></div><p className="mt-2 text-[10px] leading-4 text-slate-400">A static bank account number is not configured. Funding completes securely through Paystack.</p><form onSubmit={fund} className="mt-5"><label htmlFor="fund-amount" className="mb-2 block text-xs font-bold text-slate-600">Amount in Nigerian naira</label><div className="flex items-center rounded-xl border border-slate-200 px-3 focus-within:border-[#0F766E] focus-within:ring-2 focus-within:ring-[#0F766E]/10"><span className="font-bold text-slate-400">₦</span><input id="fund-amount" type="number" min="100" step="1" required value={amount} onChange={(event) => setAmount(event.target.value)} placeholder="5,000" className="h-12 w-full bg-transparent px-2 text-sm font-semibold text-slate-800 outline-none" /></div><p className="mt-2 text-[10px] text-slate-400">Minimum top-up: ₦100. Your wallet is credited after Paystack confirms payment.</p><button type="submit" disabled={funding} className="mt-5 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#0F766E] text-sm font-bold text-white hover:bg-[#115E59] disabled:opacity-60">{funding && <LoaderCircle size={15} className="animate-spin" />}Continue to Paystack</button></form></div></div>}

    {withdrawOpen && <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#000024]/45 p-4 backdrop-blur-sm" onClick={() => setWithdrawOpen(false)}><div role="dialog" aria-modal="true" aria-labelledby="withdraw-title" className="w-full max-w-md rounded-[26px] bg-white p-6 text-slate-800 shadow-2xl sm:p-7" onClick={(event) => event.stopPropagation()}><div className="flex items-start justify-between"><div><span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#E8F5F2] text-[#0F766E]"><ArrowUpFromLine size={20} /></span><h2 id="withdraw-title" className="mt-4 text-xl font-extrabold">Withdraw funds</h2><p className="mt-1 text-xs text-slate-500">Enter the bank account and amount for your withdrawal.</p></div><button type="button" aria-label="Close" onClick={() => setWithdrawOpen(false)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"><X size={18} /></button></div><form onSubmit={requestWithdrawal} className="mt-6 space-y-4"><label className="block"><span className="mb-2 block text-xs font-bold text-slate-600">Account number</span><input required inputMode="numeric" pattern="[0-9]{10}" maxLength={10} value={accountNumber} onChange={(event) => setAccountNumber(event.target.value.replace(/\D/g, '').slice(0, 10))} placeholder="10-digit account number" className="customer-input w-full" /></label><label className="block"><span className="mb-2 block text-xs font-bold text-slate-600">Bank</span><select required value={bank} onChange={(event) => setBank(event.target.value)} className="customer-input w-full"><option value="">Select a bank</option>{bankOptions.map((name) => <option key={name} value={name}>{name}</option>)}</select></label><label className="block"><span className="mb-2 block text-xs font-bold text-slate-600">Amount</span><div className="relative"><span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">₦</span><input required type="number" min="100" max={wallet?.balance || 0} value={withdrawAmount} onChange={(event) => setWithdrawAmount(event.target.value)} placeholder="Amount to withdraw" className="customer-input w-full pl-7" /></div></label><p className="rounded-xl bg-amber-50 p-3 text-[10px] leading-4 text-amber-800">Bank transfers are not configured yet. Submitting will not move funds.</p><button type="submit" className="inline-flex h-11 w-full items-center justify-center rounded-xl bg-[#0F766E] text-xs font-extrabold text-white hover:bg-[#115E59]">Continue</button></form></div></div>}
  </CustomerShell>;
}
