import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Bell, LogOut, RefreshCw, ShoppingCart, UserRound, WalletCards } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import { formatCurrency, resolveMediaUrl } from '../../utils/formatters';

const navItems = [
  { label: 'Dashboard', to: '/customer/dashboard' },
  { label: 'New order', to: '/customer/orders/new' },
  { label: 'Track orders', to: '/customer/orders' },
  { label: 'Wallet', to: '/customer/wallet' },
];

export function CustomerHeader({ preview = false, refreshing = false, onRefresh, walletBalance }: { preview?: boolean; refreshing?: boolean; onRefresh?: () => void; walletBalance?: number }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [loadedBalance, setLoadedBalance] = useState<number | null>(preview ? 12500 : null);
  const menuRef = useRef<HTMLDivElement>(null);
  const balance = walletBalance ?? loadedBalance;

  useEffect(() => {
    if (walletBalance != null || preview) return;
    let active = true;
    api.getWallet().then((wallet) => { if (active) setLoadedBalance(wallet.balance); }).catch(() => { if (active) setLoadedBalance(null); });
    return () => { active = false; };
  }, [preview, walletBalance]);

  useEffect(() => {
    if (!menuOpen) return;
    const closeIfOutside = (event: MouseEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setMenuOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === 'Escape') setMenuOpen(false); };
    document.addEventListener('mousedown', closeIfOutside);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('mousedown', closeIfOutside);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [menuOpen]);

  async function signOut() {
    setMenuOpen(false);
    await logout();
    navigate('/login', { replace: true });
  }

  return <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur">
    <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-8 lg:px-12">
      <Link to="/customer/dashboard" className="flex items-center gap-3" aria-label="NetMedika customer dashboard">
        <img src="/netmedika-logo.png" alt="NetMedika" className="h-9 w-auto" />
      </Link>
      <nav className="order-3 flex w-full items-center gap-1 overflow-x-auto sm:order-none sm:w-auto">
        {navItems.map((item) => {
          const active = location.pathname === item.to || location.pathname.startsWith(`${item.to}/`);
          return <Link key={item.to} to={item.to} className={`whitespace-nowrap rounded-lg px-3 py-2 text-xs font-bold transition hover:bg-[#E8F5F2] hover:text-[#0F766E] ${active ? 'bg-[#E8F5F2] text-[#0F766E]' : 'text-slate-500'}`}>{item.label}</Link>;
        })}
      </nav>
      <div className="flex items-center gap-2">
        {onRefresh && <button type="button" onClick={onRefresh} disabled={refreshing || preview} className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold text-[#0F766E] transition hover:bg-[#E8F5F2] disabled:opacity-50"><RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} /><span className="hidden sm:inline">{preview ? 'Sample data' : 'Refresh'}</span></button>}
        {preview && <span className="hidden rounded-full bg-amber-100 px-2.5 py-1 text-[9px] font-extrabold uppercase tracking-wide text-amber-800 sm:inline-flex">Preview</span>}
        <Link to="/customer/wallet" aria-label="Wallet balance" title="Wallet balance" className="inline-flex items-center gap-1.5 rounded-xl bg-[#E8F5F2] px-2.5 py-2 text-[10px] font-extrabold text-[#0F766E] transition hover:bg-[#D8EEE9] sm:px-3"><WalletCards size={15} /><span>{balance == null ? '₦—' : formatCurrency(balance)}</span></Link>
        <Link to="/customer/notifications" aria-label="Notifications" title="Notifications" className={`relative rounded-xl p-2 transition hover:bg-[#E8F5F2] hover:text-[#0F766E] ${location.pathname === '/customer/notifications' ? 'bg-[#E8F5F2] text-[#0F766E]' : 'text-slate-500'}`}><Bell size={18} /></Link>
        <Link to="/customer/orders" aria-label="Orders" title="Orders" className={`rounded-xl p-2 transition hover:bg-[#E8F5F2] hover:text-[#0F766E] ${location.pathname.startsWith('/customer/orders') ? 'bg-[#E8F5F2] text-[#0F766E]' : 'text-slate-500'}`}><ShoppingCart size={18} /></Link>
        <div className="relative" ref={menuRef}>
          <button type="button" aria-haspopup="menu" aria-expanded={menuOpen} aria-label="Open account menu" onClick={() => setMenuOpen((open) => !open)} className="flex items-center gap-1.5 rounded-full p-1 transition hover:bg-slate-100">
            {user?.profile_picture ? <img src={resolveMediaUrl(user.profile_picture)} alt="" className="h-9 w-9 rounded-full object-cover" /> : <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#E8F5F2] text-sm font-extrabold text-[#0F766E]">{user?.username?.[0]?.toUpperCase() || 'C'}</span>}
          </button>
          {menuOpen && <div role="menu" className="absolute right-0 top-full z-50 mt-2 w-56 overflow-hidden rounded-2xl border border-slate-100 bg-white p-1.5 shadow-xl">
            <div className="border-b border-slate-100 px-3 py-2.5"><p className="truncate text-xs font-extrabold text-slate-800">{user?.username || 'Customer account'}</p><p className="truncate text-[10px] text-slate-500">{user?.email || 'Account menu'}</p></div>
            <Link role="menuitem" to="/customer/profile" onClick={() => setMenuOpen(false)} className="mt-1 flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-bold text-slate-600 hover:bg-[#F2F8F6] hover:text-[#0F766E]"><UserRound size={15} />Profile</Link>
            <Link role="menuitem" to="/customer/wallet" onClick={() => setMenuOpen(false)} className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-bold text-slate-600 hover:bg-[#F2F8F6] hover:text-[#0F766E]">Wallet</Link>
            <Link role="menuitem" to="/customer/change-password" onClick={() => setMenuOpen(false)} className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-bold text-slate-600 hover:bg-[#F2F8F6] hover:text-[#0F766E]">Change password</Link>
            <button role="menuitem" type="button" onClick={() => void signOut()} className="mt-1 flex w-full items-center gap-2.5 rounded-xl border-t border-slate-100 px-3 py-2.5 text-left text-xs font-bold text-rose-600 hover:bg-rose-50"><LogOut size={15} />Log out</button>
          </div>}
        </div>
      </div>
    </div>
  </header>;
}
