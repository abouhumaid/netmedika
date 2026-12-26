import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDownRight,
  ArrowRight,
  ClipboardCheck,
  HeartPulse,
  Menu,
  PackageCheck,
  X,
} from 'lucide-react';

const SERVICES = [
  {
    icon: ClipboardCheck,
    title: 'Prescription review',
    description: 'A clear review process helps pharmacy teams check prescriptions and follow up on every request.',
  },
  {
    icon: PackageCheck,
    title: 'Order updates',
    description: 'Keep order progress visible from pharmacy review through payment, delivery, and completion.',
  },
  {
    icon: HeartPulse,
    title: 'Care services',
    description: 'Bring medicine orders and health service requests together in one connected experience.',
  },
];

const TESTIMONIALS = [
  { quote: 'It is easier to keep track of a request when each update is clear and in one place.', role: 'Customer experience' },
  { quote: 'A more organized review process helps our team stay focused on the next step.', role: 'Pharmacy workflow' },
  { quote: 'The journey from sending a request to receiving an update feels much clearer.', role: 'Care experience' },
];

const NAV_LINKS = [
  { id: 'home', label: 'Home' },
  { id: 'about', label: 'About Us' },
  { id: 'services', label: 'Services' }
];
const HERO_HEADLINE = 'Care that moves with you.';

export const Landing: React.FC = () => {
  const [activeSection, setActiveSection] = useState('home');
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const sections = NAV_LINKS.map(({ id }) => document.getElementById(id)).filter(
      (section): section is HTMLElement => section !== null,
    );
    const observer = new IntersectionObserver(
      (entries) => {
        const visibleSections = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visibleSections[0]) setActiveSection(visibleSections[0].target.id);
      },
      { rootMargin: '-20% 0px -65% 0px', threshold: [0, 0.2, 0.5, 1] },
    );

    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  const renderNavLinks = () => NAV_LINKS.map(({ id, label }) => (
    <a
      key={id}
      href={`#${id}`}
      aria-current={activeSection === id ? 'location' : undefined}
      onClick={() => setMenuOpen(false)}
      className="landing-nav-link shrink-0"
    >
      {label}
    </a>
  ));

  return (
  <main className="bg-[#F0FAF5] text-[#000024]">
    <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white text-[#000024] shadow-sm">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-3 sm:px-8 sm:py-4 lg:px-12">
        <a href="#home" aria-label="NetMedika home" className="flex min-w-0 shrink items-center">
          <img src="/netmedika-logo.png" alt="NetMedika" className="h-9 w-auto max-w-full object-contain sm:h-12" />
        </a>
        <nav aria-label="Main navigation" className="hidden items-center gap-5 text-[12px] font-bold uppercase tracking-[0.12em] text-slate-700 lg:flex xl:gap-8">
          {renderNavLinks()}
        </nav>
        <Link to="/login" className="hidden shrink-0 items-center gap-2 rounded-xl bg-[#0F766E] px-5 py-2.5 text-sm font-extrabold text-white transition duration-200 hover:-translate-y-0.5 hover:bg-[#115E59] hover:text-white lg:inline-flex">
          Login <ArrowRight size={15} />
        </Link>
        <button
          type="button"
          aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={menuOpen}
          aria-controls="landing-navigation"
          onClick={() => setMenuOpen((open) => !open)}
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-700 transition hover:border-teal-200 hover:bg-teal-50 hover:text-teal-800 lg:hidden"
        >
          {menuOpen ? <X size={19} /> : <Menu size={19} />}
        </button>
        </div>
      {menuOpen && <nav id="landing-navigation" aria-label="Main navigation" className="absolute inset-x-0 top-full border-b border-slate-200 bg-white px-4 py-3 shadow-lg sm:px-8 lg:hidden">
        <div className="mx-auto flex max-w-7xl flex-col gap-1 text-xs font-bold uppercase tracking-[0.12em] text-slate-700">
          {renderNavLinks()}
          <Link to="/login" onClick={() => setMenuOpen(false)} className="mt-2 inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-[#0F766E] px-4 text-xs font-extrabold text-white transition hover:bg-[#115E59]">
            Login <ArrowRight size={15} />
          </Link>
        </div>
      </nav>}
    </header>

    <section id="home" className="relative isolate overflow-hidden bg-[#000024] text-white">
      <div className="absolute inset-0 -z-10 opacity-25" style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, rgba(255,255,255,.35) 1px, transparent 0)', backgroundSize: '28px 28px' }} />
      <div className="absolute -right-32 top-8 -z-10 h-[440px] w-[440px] rounded-full border border-teal-100/10 sm:right-[-8rem] sm:h-[580px] sm:w-[580px]" />
      <div className="absolute -right-20 top-20 -z-10 h-[330px] w-[330px] rounded-full border border-teal-100/10 sm:right-[-4rem] sm:h-[450px] sm:w-[450px]" />

      <div className="mx-auto grid max-w-7xl grid-cols-1 justify-items-center px-5 pb-24 pt-20 sm:px-8 sm:pb-28 sm:pt-24 lg:px-12 lg:pb-32 lg:pt-28">
        <div className="hero-copy w-full max-w-3xl text-center">
          <h1 className="hero-headline text-[42px] font-extrabold leading-[1.06] tracking-[-0.045em] sm:text-6xl lg:text-[68px]">
            <span className="sr-only">{HERO_HEADLINE}</span>
            <span aria-hidden="true">
              {Array.from(HERO_HEADLINE).map((character, index) => (
                character === ' '
                  ? <React.Fragment key={`space-${index}`}>{' '}</React.Fragment>
                  : <span
                      key={`${character}-${index}`}
                      className={`hero-letter ${index >= 16 ? 'text-[#0F766E]' : ''}`}
                      style={{ animationDelay: `${index * 65}ms` }}
                    >
                      {character}
                    </span>
              ))}
              <span className="hero-caret" />
            </span>
          </h1>
          <p className="mx-auto mt-6 max-w-xl text-[15px] leading-7 text-teal-50/75 sm:text-[17px] sm:leading-8">
            NetMedika is a medicine order platform that connects customers with medicine sourcing, prescription review, and clear order updates.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link to="/login" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#0F766E] px-5 text-sm font-extrabold text-white shadow-lg shadow-black/10 transition duration-200 hover:-translate-y-1 hover:bg-[#99F6E4] hover:shadow-xl">
              Open pharmacy portal <ArrowRight size={16} />
            </Link>
            <a href="#testimonials" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-white/20 px-5 text-sm font-bold text-white transition duration-200 hover:-translate-y-1 hover:border-[#99F6E4]/60 hover:bg-white/10">
              What people say <ArrowDownRight size={16} />
            </a>
          </div>
        </div>
      </div>
      <div className="absolute bottom-0 left-0 right-0 h-8 bg-gradient-to-b from-transparent to-[#F0FAF5]" />
    </section>

    <section id="about" className="mx-auto max-w-7xl scroll-mt-24 px-5 py-14 sm:px-8 sm:py-16 lg:px-12 lg:py-20">
      <div className="section-heading mb-8"><span>About</span></div>
      <div className="grid items-center gap-10 lg:grid-cols-[.92fr_1.08fr] lg:gap-16">
        <div className="relative mx-auto w-full max-w-lg overflow-hidden rounded-[30px] bg-[#D9E4E5] shadow-[0_24px_55px_rgba(0,0,36,.13)]">
          <div className="aspect-[4/4.5] overflow-hidden">
            <img src="/netmedika-about-brand.jpg" alt="NetMedika healthcare branding with a stethoscope" className="h-full w-full scale-[1.5] object-cover object-[85%_5%]" />
          </div>
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#000024]/85 via-[#000024]/45 to-transparent px-6 pb-6 pt-20 sm:px-8 sm:pb-8">
            <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#99F6E4]">Care, connected</p>
            <p className="mt-2 text-xl font-bold text-white sm:text-2xl">Healthcare at your fingertips.</p>
          </div>
        </div>
        <div className="max-w-2xl">
          <p className="text-[10px] font-extrabold uppercase tracking-[0.19em] text-[#0F766E]">Healthcare at your fingertips</p>
          <h2 className="mt-3 text-3xl font-extrabold leading-tight tracking-tight text-[#000024] sm:text-4xl lg:text-[42px]">NetMedika &ndash; Your Trusted Partner in Online Medicine Ordering</h2>
          <p className="mt-6 text-justify text-sm leading-7 text-slate-600 sm:text-base sm:leading-8">NetMedika is a modern digital healthcare platform designed to make accessing medicines and healthcare essentials easier, faster, and more convenient. Through our user-friendly mobile application, customers can explore available medicines, place orders, and enjoy a seamless online medicine ordering experience from the comfort of their homes.</p>
          <p className="mt-4 text-justify text-sm leading-7 text-slate-600 sm:text-base sm:leading-8">Our mission is to simplify access to healthcare products by connecting customers with convenient, reliable, and accessible medicine ordering services through technology.</p>
          <p className="mt-4 text-justify text-sm leading-7 text-slate-600 sm:text-base sm:leading-8">With NetMedika, we are building a smarter healthcare experience where convenience, accessibility, and customer satisfaction come together.</p>
          <p className="mt-6 border-l-2 border-[#0F766E] pl-4 text-base font-extrabold text-[#115E59] sm:text-lg">NetMedika &ndash; Healthcare at Your Fingertips.</p>
        </div>
      </div>
    </section>

    <section id="services" className="mx-auto max-w-7xl scroll-mt-24 px-5 py-16 sm:px-8 sm:py-20 lg:px-12 lg:py-24">
      <div className="mx-auto mb-10 max-w-2xl text-center lg:mb-14">
        <div className="section-heading mb-5"><span>Services</span></div>
        <h2 className="text-3xl font-extrabold tracking-tight text-[#000024] sm:text-4xl">Medicine orders, easier to follow.</h2>
        <p className="mt-4 text-sm leading-6 text-slate-500 sm:text-base">A simple platform for customers to request medicines and follow every order update.</p>
      </div>
      <div className="grid gap-5 md:grid-cols-3">
        {SERVICES.map(({ icon: Icon, title, description }, index) => (
          <article key={title} className={`service-card group relative overflow-hidden rounded-[26px] border p-6 transition duration-300 hover:-translate-y-2 hover:shadow-[0_22px_50px_rgba(0,0,36,.12)] sm:p-7 ${index === 1 ? 'border-[#0F766E] bg-[#000024] text-white shadow-[0_18px_40px_rgba(0,0,36,.12)]' : 'border-[#99F6E4]/60 bg-white text-[#000024] shadow-[0_10px_30px_rgba(0,0,36,.05)]'}`}>
            <div className="absolute -right-12 -top-14 h-36 w-36 rounded-full border border-current opacity-[0.08] transition duration-500 group-hover:scale-125" />
            <div className="relative flex items-start justify-between">
              <span className={`flex h-14 w-14 items-center justify-center rounded-2xl ${index === 1 ? 'bg-[#0F766E] text-white' : 'bg-[#F0FAF5] text-[#0F766E]'}`}><Icon size={25} strokeWidth={1.8} /></span>
              <span className={`text-xs font-extrabold tracking-[0.18em] ${index === 1 ? 'text-[#99F6E4]' : 'text-slate-300'}`}>0{index + 1}</span>
            </div>
            <h3 className={`relative mt-8 text-xl font-extrabold ${index === 1 ? 'text-white' : 'text-[#000024]'}`}>{title}</h3>
            <p className={`relative mt-3 min-h-[5rem] text-sm leading-6 ${index === 1 ? 'text-slate-300' : 'text-slate-500'}`}>{description}</p>
            <a href="#testimonials" className={`relative mt-6 inline-flex items-center gap-2 text-xs font-extrabold transition group-hover:gap-3 ${index === 1 ? 'text-[#99F6E4]' : 'text-[#0F766E]'}`}>Learn more <ArrowRight size={14} /></a>
          </article>
        ))}
      </div>
    </section>

    <section id="testimonials" className="scroll-mt-24 border-y border-[#99F6E4]/40 bg-white">
      <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-20 lg:px-12 lg:py-24">
        <div className="mx-auto mb-10 max-w-2xl text-center lg:mb-14">
          <div className="section-heading mb-5"><span>What people say</span></div>
          <h2 className="text-3xl font-extrabold tracking-tight text-[#000024] sm:text-4xl">A clearer experience at every step.</h2>
          <p className="mt-4 text-sm leading-6 text-slate-500 sm:text-base">Sample feedback that reflects the experience NetMedika is designed to support.</p>
        </div>
        <div className="grid gap-5 md:grid-cols-3">
          {TESTIMONIALS.map(({ quote, role }, index) => (
            <figure key={role} className="group rounded-[24px] border border-slate-100 bg-[#F0FAF5] p-6 transition duration-300 hover:-translate-y-1 hover:border-[#99F6E4] hover:shadow-lg sm:p-7">
              <div aria-hidden="true" className="text-4xl font-black leading-none text-[#0F766E]">“</div>
              <blockquote className="mt-5 text-base font-semibold leading-7 text-[#000024]">“{quote}”</blockquote>
              <figcaption className="mt-6 flex items-center gap-3 border-t border-[#000024]/10 pt-5">
                <span className={`flex h-10 w-10 items-center justify-center rounded-full text-sm font-extrabold ${index === 1 ? 'bg-[#000024] text-white' : 'bg-white text-[#0F766E]'}`}>{role[0]}</span>
                <span className="text-xs font-bold text-slate-600">{role} <span className="ml-1 font-medium text-slate-400">· Sample</span></span>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>

    <footer className="bg-[#000024] text-white">
      <div className="mx-auto grid max-w-7xl gap-10 px-5 py-12 sm:px-8 lg:grid-cols-[1fr_auto] lg:items-center lg:px-12 lg:py-14">
        <div>
          <a href="#home" aria-label="NetMedika home" className="inline-flex rounded-lg bg-white px-3 py-1.5">
            <img src="/netmedika-logo.png" alt="NetMedika" className="h-9 w-auto object-contain" />
          </a>
          <p className="mt-4 max-w-md text-sm leading-6 text-slate-300">Supporting clearer medicine orders, one request at a time.</p>
          <Link to="/login" className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-[#99F6E4] transition hover:gap-3 hover:text-white">Login to your workspace <ArrowRight size={15} /></Link>
        </div>
        <div>
          <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-slate-300">Follow NetMedika</p>
          <div className="mt-4 flex gap-3">
            <a href="https://www.facebook.com/" target="_blank" rel="noreferrer" aria-label="Facebook" className="social-link"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.5 21v-8.2h2.8l.4-3.2h-3.2v-2c0-.9.3-1.5 1.6-1.5h1.7V3.2c-.3 0-1.3-.2-2.5-.2-2.5 0-4.2 1.5-4.2 4.3v2.3H7.3v3.2h2.8V21h3.4Z" /></svg></a>
            <a href="https://x.com/" target="_blank" rel="noreferrer" aria-label="X" className="social-link"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18.9 2H22l-6.8 7.8L23.2 22h-6.3L12 14.6 5.6 22H2.4l7.3-8.4L1.8 2h6.4l4.5 6.8L18.9 2Zm-1.1 17.8h1.7L7.3 4.1H5.5l12.3 15.7Z" /></svg></a>
            <a href="https://www.instagram.com/" target="_blank" rel="noreferrer" aria-label="Instagram" className="social-link"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle className="instagram-dot" cx="17.5" cy="6.8" r="1" /></svg></a>
            <a href="https://www.youtube.com/" target="_blank" rel="noreferrer" aria-label="YouTube" className="social-link"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M23 7.1a3 3 0 0 0-2.1-2.2C19 4.4 12 4.4 12 4.4s-7 0-8.9.5A3 3 0 0 0 1 7.1a31 31 0 0 0-.5 4.9A31 31 0 0 0 1 17a3 3 0 0 0 2.1 2.2c1.9.5 8.9.5 8.9.5s7 0 8.9-.5A3 3 0 0 0 23 17a31 31 0 0 0 .5-5 31 31 0 0 0-.5-4.9ZM9.6 15.7V8.3l6.3 3.7-6.3 3.7Z" /></svg></a>
          </div>
        </div>
      </div>
      <div className="border-t border-white/10 px-5 py-4 text-center text-xs text-slate-400 sm:px-8 lg:px-12">© {new Date().getFullYear()} NetMedika. All rights reserved.</div>
    </footer>
  </main>
  );
};
