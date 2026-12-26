import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Clock3, CreditCard, PackageCheck, Plus, RefreshCw } from 'lucide-react';
import { useNotification } from '../../context/NotificationContext';
import { api } from '../../services/api';
import type { Order } from '../../types';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { QuantityStepper } from '../../components/customer/QuantityStepper';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { Button } from '../../components/common/Button';
import { Modal } from '../../components/common/Modal';
import { CustomerShell } from './Shell';

const PAYMENT_ACCOUNT_NAME = 'Netmedika Health Solutions';
const PAYMENT_ACCOUNT_NUMBER = '3001966464';
const statusNames: Record<string,string> = { pending:'Pending review', verified:'Awaiting payment', processing:'Processing', paid:'Paid', delivered:'Delivered', completed:'Completed', rejected:'Rejected', cancelled:'Cancelled' };
const statusTone: Record<string,string> = { pending:'bg-amber-50 text-amber-700', verified:'bg-indigo-50 text-indigo-700', processing:'bg-blue-50 text-blue-700', paid:'bg-emerald-50 text-emerald-700', delivered:'bg-teal-50 text-teal-700', completed:'bg-emerald-50 text-emerald-700', rejected:'bg-rose-50 text-rose-700', cancelled:'bg-slate-100 text-slate-600' };
function progressIndex(status: string) { if (status === 'pending') return 0; if (status === 'verified') return 1; if (status === 'processing' || status === 'paid') return 2; if (status === 'delivered' || status === 'completed') return 3; return -1; }
export function CustomerOrdersPage() {
  const { error, success } = useNotification();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);
  const [paymentOrderId, setPaymentOrderId] = useState<string | null>(null);
  const [confirmingPayment, setConfirmingPayment] = useState(false);
  const [filter, setFilter] = useState('all');
  const refresh = useCallback(async (manual = false) => { manual ? setRefreshing(true) : setLoading(true); try { const result = await api.getMyOrders(0, 50); setOrders(result.orders || []); } catch (err) { error('Could not load orders', err instanceof Error ? err.message : 'Please try again.'); } finally { setLoading(false); setRefreshing(false); } }, [error]);
  useEffect(() => { void refresh(); }, [refresh]);
  const updateQuantity = useCallback(async (order: Order, quantity: number) => {
    setUpdatingOrderId(order.order_id);
    try {
      const result = await api.updateOrderQuantity(order.order_id, quantity);
      setOrders((current) => current.map((item) => item.order_id === order.order_id
        ? { ...item, quantity: result.new_quantity }
        : item));
      success('Quantity updated', `Your order quantity is now ${result.new_quantity}.`);
    } catch (err) {
      error('Could not update quantity', err instanceof Error ? err.message : 'Please try again.');
    } finally {
      setUpdatingOrderId(null);
    }
  }, [error, success]);
  const shown = useMemo(() => filter === 'all' ? orders : orders.filter((o) => o.status === filter), [filter, orders]);
  const paymentOrder = orders.find((order) => order.order_id === paymentOrderId) ?? null;
  const confirmPayment = async () => {
    if (!paymentOrder) return;
    setConfirmingPayment(true);
    try {
      const result = await api.confirmOrderPayment(paymentOrder.order_id);
      setOrders((current) => current.map((order) => order.order_id === paymentOrder.order_id
        ? { ...order, status: result.status }
        : order));
      setPaymentOrderId(null);
      success('Payment reported', 'NetMedika will verify the transfer and update your order.');
    } catch (err) {
      error('Could not report payment', err instanceof Error ? err.message : 'Please try again.');
    } finally {
      setConfirmingPayment(false);
    }
  };
  return <CustomerShell title="Track your orders" subtitle="Follow each request from pharmacy review through delivery.">
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><div className="flex gap-2 overflow-x-auto">{[['all','All'],['pending','Pending'],['verified','Awaiting payment'],['paid','Paid'],['delivered','Delivered']].map(([value,label]) => <button key={value} onClick={() => setFilter(value)} className={`whitespace-nowrap rounded-full px-3.5 py-2 text-[10px] font-extrabold transition ${filter === value ? 'bg-[#0F766E] text-white' : 'bg-white text-slate-500 hover:bg-[#E8F5F2]'}`}>{label}</button>)}</div><button onClick={() => void refresh(true)} disabled={refreshing} className="inline-flex items-center gap-2 rounded-xl bg-white px-3.5 py-2.5 text-xs font-bold text-[#0F766E] shadow-sm disabled:opacity-50"><RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} />Refresh</button></div>
    {loading ? <div className="rounded-3xl bg-white p-12 text-center text-sm text-slate-500"><LoadingSpinner size="md" className="mx-auto mb-2" />Loading your orders…</div> : shown.length ? <div className="space-y-4">{shown.map((order) => <OrderCard key={order.order_id} order={order} updating={updatingOrderId === order.order_id} onQuantityChange={(quantity) => void updateQuantity(order, quantity)} onPay={() => setPaymentOrderId(order.order_id)} />)}</div> : <div className="rounded-3xl border border-slate-100 bg-white px-6 py-14 text-center shadow-sm"><span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E8F5F2] text-[#0F766E]"><PackageCheck size={22} /></span><h2 className="mt-4 text-lg font-extrabold">{orders.length ? 'No orders in this category' : 'No orders yet'}</h2><p className="mt-1 text-xs text-slate-500">{orders.length ? 'Try another status filter.' : 'Create a medicine request to get started.'}</p>{!orders.length && <Link to="/customer/orders/new" className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#0F766E] px-4 py-3 text-xs font-extrabold text-white"><Plus size={15} />Place an order</Link>}</div>}
    <Modal isOpen={Boolean(paymentOrder)} onClose={() => setPaymentOrderId(null)} title="Bank transfer details" subtitle={paymentOrder ? `Payment for order ${paymentOrder.order_id}` : undefined} maxWidth="sm" footer={<><Button variant="secondary" onClick={() => setPaymentOrderId(null)} disabled={confirmingPayment}>Cancel</Button><Button onClick={() => void confirmPayment()} isLoading={confirmingPayment} disabled={confirmingPayment} className="bg-[#0F766E] text-white hover:bg-[#115E59]">I have paid</Button></>}>
      {paymentOrder && <div className="space-y-4">
        <div className="rounded-xl bg-gradient-to-r from-[#E8F5F2] via-[#F0FAF7] to-[#F3FAF7] p-4"><p className="text-[10px] font-extrabold uppercase tracking-wider text-[#115E59]">Amount due</p><p className="mt-1 text-2xl font-extrabold text-[#000024]">{formatCurrency(paymentOrder.total_amount)}</p></div>
        <div className="rounded-xl border border-[#DCEBED] bg-gradient-to-br from-white via-white to-[#F0FAFC] p-4">
          <div className="flex items-center gap-2 text-sm font-extrabold text-slate-800"><CreditCard size={17} className="text-[#115E59]" />NetMedika account</div>
          <div className="mt-4 grid gap-3">
            <div><p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Account name</p><p className="mt-1 text-sm font-bold text-slate-800">{PAYMENT_ACCOUNT_NAME}</p></div>
            <div><p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Account number</p><p className="mt-1 font-mono text-lg font-extrabold tracking-wider text-slate-900">{PAYMENT_ACCOUNT_NUMBER}</p></div>
            <div><p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Bank name</p><p className="mt-1 text-sm font-bold text-slate-800">Moniepoint</p></div>
          </div>
        </div>
        <p className="text-xs leading-5 text-slate-500">After transferring the amount above, select “I have paid”. Your order will move to payment verification while NetMedika checks the transfer.</p>
      </div>}
    </Modal>
  </CustomerShell>;
}
function OrderCard({ order, updating, onQuantityChange, onPay }: { order: Order; updating: boolean; onQuantityChange: (quantity: number) => void; onPay: () => void }) {
  const index = progressIndex(order.status);
  return <article className="rounded-3xl border border-white bg-gradient-to-br from-white via-white to-[#EFFAFC] p-5 shadow-sm sm:p-6"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-[10px] font-extrabold uppercase tracking-widest text-slate-400">Order {order.order_id}</p><h2 className="mt-1 text-lg font-extrabold">{order.medication_name || 'Prescription order'}</h2><p className="mt-1 text-xs text-slate-500">{order.dosage_form || 'Details under pharmacy review'}{order.quantity ? ` · Qty ${order.quantity}` : ''}</p></div><span className={`rounded-full px-3 py-1.5 text-[10px] font-extrabold ${statusTone[order.status] || 'bg-slate-100 text-slate-600'}`}>{statusNames[order.status] || order.status}</span></div>
    {index >= 0 && <div className="my-6 grid grid-cols-4">{['Received','Reviewed','Payment','Delivery'].map((label, i) => <div key={label} className="relative text-center"><div className={`mx-auto flex h-7 w-7 items-center justify-center rounded-full text-[10px] font-extrabold ${i <= index ? 'bg-[#0F766E] text-white' : 'bg-slate-100 text-slate-400'}`}>{i < index ? <Check size={14} /> : i + 1}</div>{i < 3 && <span className={`absolute left-1/2 top-3.5 -z-0 h-px w-full ${i < index ? 'bg-[#0F766E]' : 'bg-slate-200'}`} />}<p className={`relative mt-2 text-[9px] font-bold ${i <= index ? 'text-[#0F766E]' : 'text-slate-400'}`}>{label}</p></div>)}</div>}
    {order.status === 'pending' && <div className="mt-4 flex items-center justify-between rounded-xl bg-[#F7FBFA] px-3 py-2.5"><span className="text-[11px] font-bold text-slate-600">Adjust quantity while awaiting review</span><QuantityStepper value={order.quantity} onChange={onQuantityChange} disabled={updating} /></div>}
    {order.status === 'verified' && <div className="mt-4 rounded-xl border border-[#BBF7D0] bg-gradient-to-br from-[#E8F5F2] via-[#F3FAF7] to-[#F0FAF7] p-4"><p className="text-xs font-bold text-slate-800">Your order is approved. Complete the bank transfer to continue.</p><button type="button" onClick={onPay} className="mt-3 inline-flex min-h-10 items-center gap-2 rounded-xl bg-gradient-to-r from-[#0F766E] to-[#115E59] px-4 py-2 text-xs font-extrabold text-white shadow-sm transition hover:from-[#115E59] hover:to-[#14B8A6]"><CreditCard size={15} />View payment details</button></div>}
    {order.status === 'rejected' && order.rejection_reason && <p className="mt-4 rounded-xl bg-rose-50 p-3 text-xs text-rose-700">{order.rejection_reason}</p>}
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 text-[10px] text-slate-500"><span className="inline-flex items-center gap-1.5"><Clock3 size={13} />{formatDate(order.created_at)}</span><span className="font-bold text-slate-700">{order.total_amount ? formatCurrency(order.total_amount) : 'Cost pending review'}</span></div></article>;
}
