import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  RefreshCw,
  ShoppingCart,
  UserRound,
  WalletCards,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { resolveMediaUrl } from '../../utils/formatters';

const navItems = [
  { label: 'Dashboard', to: '/customer/dashboard', icon: LayoutDashboard },
  { label: 'New order', to: '/customer/orders/new', icon: Plus },
  { label: 'Track orders', to: '/customer/orders', icon: ClipboardList },
  { label: 'Wallet · Coming soon', to: '/customer/wallet', icon: WalletCards },
  { label: 'Notifications', to: '/customer/notifications', icon: Bell },
];

type CustomerHeaderProps = {
  preview?: boolean;
  refreshing?: boolean;
  onRefresh?: () => void;
};

export function CustomerHeader({ preview = false, refreshing = false, onRefresh }: CustomerHeaderProps) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    setMobileMenuOpen(false);
    setAccountMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!mobileMenuOpen && !accountMenuOpen) return;
    const closeIfOutside = (event: MouseEvent) => {
      if (!headerRef.current?.contains(event.target as Node)) {
        setMobileMenuOpen(false);
        setAccountMenuOpen(false);
      }
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileMenuOpen(false);
        setAccountMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', closeIfOutside);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('mousedown', closeIfOutside);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [mobileMenuOpen, accountMenuOpen]);

  async function signOut() {
    setMobileMenuOpen(false);
    setAccountMenuOpen(false);
    await logout();
    navigate('/login', { replace: true });
  }

  const linkClass = (to: string) => {
    const active = location.pathname === to || location.pathname.startsWith(`${to}/`);
    return `flex items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-bold transition ${active ? 'bg-[#E8F5F2] text-[#0F766E]' : 'text-slate-600 hover:bg-slate-50 hover:text-[#0F766E]'}`;
  };

  return (
    <header ref={headerRef} className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur">
      <div className="relative mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3.5 sm:px-8 lg:px-12">
        <Link to="/customer/dashboard" className="flex shrink-0 items-center gap-3" aria-label="NetMedika customer dashboard">
          <img src="/netmedika-logo.png" alt="NetMedika" className="h-9 w-auto" />
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {navItems.slice(0, 4).map((item) => (
            <Link key={item.to} to={item.to} className={`${linkClass(item.to)} uppercase tracking-wide`}>{item.label}</Link>
          ))}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          {onRefresh && <button type="button" onClick={onRefresh} disabled={refreshing || preview} className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold text-[#0F766E] transition hover:bg-[#E8F5F2] disabled:opacity-50"><RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} /><span>{preview ? 'Preview' : 'Refresh'}</span></button>}
          {preview && <span className="rounded-full bg-amber-100 px-2.5 py-1 text-[9px] font-extrabold uppercase tracking-wide text-amber-800">Preview</span>}
          <Link to="/customer/notifications" aria-label="Notifications" title="Notifications" className={linkClass('/customer/notifications')}><Bell size={17} /></Link>
          <Link to="/customer/orders" aria-label="Track orders" title="Track orders" className={linkClass('/customer/orders')}><ShoppingCart size={17} /></Link>
          <div className="relative">
            <button type="button" aria-haspopup="menu" aria-expanded={accountMenuOpen} aria-label="Open account menu" onClick={() => setAccountMenuOpen((open) => !open)} className="flex items-center gap-1.5 rounded-full p-1 transition hover:bg-slate-100">
              {user?.profile_picture ? <img src={resolveMediaUrl(user.profile_picture)} alt="" className="h-9 w-9 rounded-full object-cover" /> : <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#E8F5F2] text-sm font-extrabold text-[#0F766E]">{user?.username?.[0]?.toUpperCase() || 'C'}</span>}
            </button>
            {accountMenuOpen && <div role="menu" className="absolute right-0 top-full z-50 mt-2 w-56 overflow-hidden rounded-2xl border border-slate-100 bg-white p-1.5 shadow-xl">
              <AccountDetails username={user?.username} email={user?.email} />
              <Link role="menuitem" to="/customer/profile" className="mt-1 flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-bold text-slate-600 hover:bg-[#F2F8F6] hover:text-[#0F766E]"><UserRound size={15} />Profile</Link>
              <Link role="menuitem" to="/customer/change-password" className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-bold text-slate-600 hover:bg-[#F2F8F6] hover:text-[#0F766E]">Change password</Link>
              <button role="menuitem" type="button" onClick={() => void signOut()} className="mt-1 flex w-full items-center gap-2.5 rounded-xl border-t border-slate-100 px-3 py-2.5 text-left text-xs font-bold text-rose-600 hover:bg-rose-50"><LogOut size={15} />Log out</button>
            </div>}
          </div>
        </div>

        <button type="button" aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'} aria-expanded={mobileMenuOpen} onClick={() => setMobileMenuOpen((open) => !open)} className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#E8F5F2] text-[#0F766E] transition hover:bg-[#D8EEE9] md:hidden">
          {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>

        {mobileMenuOpen && <nav className="absolute left-3 right-3 top-full z-50 mt-2 max-h-[calc(100vh-5rem)] overflow-y-auto rounded-2xl border border-slate-100 bg-white p-2 shadow-xl md:hidden">
          <AccountDetails username={user?.username} email={user?.email} />
          <div className="space-y-1 py-1">
            {navItems.map((item) => <Link key={item.to} to={item.to} className={linkClass(item.to)}><item.icon size={16} />{item.label}</Link>)}
          </div>
          {onRefresh && <button type="button" onClick={() => { setMobileMenuOpen(false); onRefresh(); }} disabled={refreshing || preview} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-50 disabled:opacity-50"><RefreshCw size={16} className={refreshing ? 'animate-spin' : ''} />{preview ? 'Preview data' : 'Refresh dashboard'}</button>}
          <div className="mt-1 border-t border-slate-100 pt-1">
            <Link to="/customer/profile" className={linkClass('/customer/profile')}><UserRound size={16} />Profile</Link>
            <Link to="/customer/change-password" className={linkClass('/customer/change-password')}><UserRound size={16} />Change password</Link>
            <button type="button" onClick={() => void signOut()} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-xs font-bold text-rose-600 hover:bg-rose-50"><LogOut size={16} />Log out</button>
          </div>
        </nav>}
      </div>
    </header>
  );
}

function AccountDetails({ username, email }: { username?: string; email?: string }) {
  return <div className="border-b border-slate-100 px-3 py-2.5"><p className="truncate text-xs font-extrabold text-slate-800">{username || 'Customer account'}</p><p className="truncate text-[10px] text-slate-500">{email || 'Account menu'}</p></div>;
}
