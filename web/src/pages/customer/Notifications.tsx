import { useCallback, useEffect, useState } from 'react';
import { Bell } from 'lucide-react';
import { useNotification } from '../../context/NotificationContext';
import { api } from '../../services/api';
import type { NotificationItem } from '../../types';
import { formatRelativeTime } from '../../utils/formatters';
import { CustomerShell } from './Shell';

export function CustomerNotificationsPage() {
  const { success, error } = useNotification();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const [refreshing, setRefreshing] = useState(false);
  const load = useCallback(async (manual = false) => {
    manual ? setRefreshing(true) : setLoading(true);
    try { const result = await api.getNotifications(100); setNotifications(result.notifications || []); }
    catch (err) { error('Could not load notifications', err instanceof Error ? err.message : 'Please try again.'); }
    finally { setLoading(false); setRefreshing(false); }
  }, [error]);
  useEffect(() => { void load(); }, [load]);
  const visible = filter === 'unread' ? notifications.filter((item) => !item.read_at) : notifications;
  async function markRead(item: NotificationItem) {
    if (item.read_at) return;
    try { const updated = await api.markNotificationRead(item.id); setNotifications((items) => items.map((current) => current.id === item.id ? updated : current)); }
    catch (err) { error('Could not update notification', err instanceof Error ? err.message : 'Please try again.'); }
  }
  async function markAllRead() {
    try { await api.markAllNotificationsRead(); const now = new Date().toISOString(); setNotifications((items) => items.map((item) => item.read_at ? item : { ...item, read_at: now })); success('Notifications cleared', 'All notifications are marked as read.'); }
    catch (err) { error('Could not update notifications', err instanceof Error ? err.message : 'Please try again.'); }
  }
  return <CustomerShell title="Notifications" subtitle="Updates about your medicine orders and account.">
    <section className="overflow-hidden rounded-3xl border border-slate-100 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4 sm:p-5"><div className="flex gap-2"><button onClick={() => setFilter('all')} className={`rounded-full px-3.5 py-2 text-[10px] font-extrabold ${filter === 'all' ? 'bg-[#0F766E] text-white' : 'bg-slate-100 text-slate-500'}`}>All ({notifications.length})</button><button onClick={() => setFilter('unread')} className={`rounded-full px-3.5 py-2 text-[10px] font-extrabold ${filter === 'unread' ? 'bg-[#0F766E] text-white' : 'bg-slate-100 text-slate-500'}`}>Unread ({notifications.filter((item) => !item.read_at).length})</button></div><div className="flex gap-2"><button onClick={() => void load(true)} disabled={refreshing} className="rounded-lg px-3 py-2 text-xs font-bold text-[#0F766E] hover:bg-[#E8F5F2] disabled:opacity-50">{refreshing ? 'Refreshing…' : 'Refresh'}</button><button onClick={() => void markAllRead()} disabled={!notifications.some((item) => !item.read_at)} className="rounded-lg px-3 py-2 text-xs font-bold text-slate-500 hover:bg-slate-100 disabled:opacity-40">Mark all read</button></div></div>
      {loading ? <div className="p-12 text-center text-xs font-semibold text-slate-400">Loading notifications…</div> : visible.length ? <div className="divide-y divide-slate-100">{visible.map((item) => <button key={item.id} onClick={() => void markRead(item)} className={`flex w-full items-start gap-3 p-4 text-left transition hover:bg-slate-50 sm:p-5 ${item.read_at ? '' : 'bg-[#F7FBFA]'}`}><span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#E8F5F2] text-[#0F766E]"><Bell size={16} /></span><span className="min-w-0 flex-1"><span className="flex items-center gap-2 text-xs font-extrabold text-slate-800">{item.title}{!item.read_at && <span className="h-2 w-2 rounded-full bg-[#0F766E]" />}</span><span className="mt-1 block text-xs leading-5 text-slate-500">{item.message}</span><span className="mt-1.5 block text-[10px] text-slate-400">{formatRelativeTime(item.created_at)}</span></span></button>)}</div> : <div className="px-5 py-14 text-center"><span className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-[#E8F5F2] text-[#0F766E]"><Bell size={18} /></span><h2 className="mt-3 text-sm font-extrabold">{filter === 'unread' ? 'You’re all caught up' : 'No notifications yet'}</h2><p className="mt-1 text-xs text-slate-500">Order and account updates will show here.</p></div>}
    </section>
  </CustomerShell>;
}
