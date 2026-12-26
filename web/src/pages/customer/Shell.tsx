import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { CustomerBackButton } from './BackButton';
import { CustomerHeader } from './Header';

export function CustomerShell({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  const { isLoading } = useAuth();
  if (isLoading) return <div className="flex min-h-screen items-center justify-center bg-[#F5F7F6] text-sm font-semibold text-slate-500">Loading your health hub…</div>;
  return <main className="min-h-screen bg-gradient-to-br from-[#EAF9FB] via-[#F8FAFB] to-[#ECF7F3] text-[#172321]">
    <CustomerHeader />
    <div className="mx-auto max-w-7xl px-4 pb-12 pt-8 sm:px-8 lg:px-12">
      <CustomerBackButton />
      <div className="mt-5"><p className="text-[10px] font-extrabold uppercase tracking-[.18em] text-[#0F766E]">NetMedika</p><h1 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">{title}</h1><p className="mt-2 text-sm text-slate-500">{subtitle}</p></div>
      <div className="mt-7">{children}</div>
    </div>
  </main>;
}
