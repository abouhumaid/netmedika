import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';

export function CustomerBackButton() {
  return <Link to="/customer/dashboard" className="group inline-flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-extrabold text-[#0F766E] transition duration-200 hover:-translate-x-1 hover:bg-[#E8F5F2] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] focus-visible:ring-offset-2">
    <ArrowLeft size={15} className="transition-transform duration-200 group-hover:-translate-x-0.5" />
    <span>Back</span>
  </Link>;
}
