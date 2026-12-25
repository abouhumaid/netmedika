import { Clock3, WalletCards } from 'lucide-react';
import { CustomerShell } from './Shell';

export function CustomerWalletPage() {
  return (
    <CustomerShell title="Wallet" subtitle="Wallet payments will be available in a future update.">
      <section className="mx-auto max-w-2xl rounded-3xl border border-slate-100 bg-white px-6 py-12 text-center shadow-sm sm:px-10">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#E8F5F2] text-[#0F766E]">
          <WalletCards size={26} />
        </span>
        <p className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-wide text-amber-700">
          <Clock3 size={13} /> Coming soon
        </p>
        <h2 className="mt-3 text-xl font-extrabold text-slate-900">Wallet features are on the way</h2>
        <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
          You can still place orders and track pharmacy updates. Wallet balances, top-ups, and wallet payments are not available yet.
        </p>
      </section>
    </CustomerShell>
  );
}
