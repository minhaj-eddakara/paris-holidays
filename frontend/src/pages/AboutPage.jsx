import React from 'react';
import { Link } from 'react-router-dom';
import { MapPin, ShieldCheck, Users, MessageCircle, ArrowRight } from 'lucide-react';
import SeoHead from '../components/common/SeoHead';
import { BUSINESS, WHY_CHOOSE, getWhatsAppLink } from '../utils/constants';

export default function AboutPage() {
  return (
    <>
      <SeoHead
        title="About Us"
        description="Learn about PARIS HOLIDAYS, an owner-managed private tourist bus rental business based in Nilambur, Malappuram, Kerala."
      />

      <section className="bg-paris-dark pt-24 pb-10 sm:pt-28 sm:pb-16 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="font-ui text-xs font-semibold uppercase tracking-[0.24em] text-paris-gold">
            {BUSINESS.secondaryStatement}
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold sm:text-5xl">
            About PARIS HOLIDAYS
          </h1>
          <p className="mt-4 max-w-2xl text-sm text-white/75 sm:text-base">
            {BUSINESS.description} Serving group travelers from {BUSINESS.location}.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 space-y-16">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <div>
            <span className="section-eyebrow">Our Commitment</span>
            <h2 className="mt-2 font-display text-3xl font-bold text-paris-navy sm:text-4xl">
              Travel Beyond Expectations.
            </h2>
            <p className="mt-4 text-base leading-relaxed text-paris-muted">
              PARIS HOLIDAYS provides private tourist transportation solutions for group journeys,
              family trips, educational tours, corporate travel, celebrations and special occasions.
            </p>
            <p className="mt-4 text-sm leading-relaxed text-paris-muted">
              Unlike crowded ticket aggregators, we focus purely on dedicated private coach hire.
              With a well-coordinated fleet of exactly four coaches — 30, 34, 40 and 49 seater —
              every trip receives direct owner attention from initial WhatsApp enquiry to safe
              return to Nilambur.
            </p>
            <div className="mt-8 grid gap-4 sm:grid-cols-3">
              <div className="rounded-2xl bg-white p-4 border border-slate-200/70">
                <Users className="h-5 w-5 text-paris-gold-dark" />
                <p className="mt-2 font-display text-2xl font-bold text-paris-navy">89</p>
                <p className="text-xs text-paris-muted">Max Simultaneous Seats</p>
              </div>
              <div className="rounded-2xl bg-white p-4 border border-slate-200/70">
                <ShieldCheck className="h-5 w-5 text-paris-gold-dark" />
                <p className="mt-2 font-display text-2xl font-bold text-paris-navy">2</p>
                <p className="text-xs text-paris-muted">Luxury Coaches (4 Options)</p>
              </div>
              <div className="rounded-2xl bg-white p-4 border border-slate-200/70">
                <MapPin className="h-5 w-5 text-paris-gold-dark" />
                <p className="mt-2 font-display text-lg font-bold text-paris-navy">Nilambur</p>
                <p className="text-xs text-paris-muted">Malappuram, Kerala</p>
              </div>
            </div>
          </div>

          <div className="overflow-hidden rounded-3xl shadow-luxury">
            <img
              src="/images/coach-interior.jpg"
              alt="PARIS HOLIDAYS luxury coach interior"
              className="aspect-[16/11] w-full object-cover"
            />
          </div>
        </div>

        <div>
          <h2 className="font-display text-3xl font-bold text-paris-navy">
            Why Groups Choose PARIS HOLIDAYS
          </h2>
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {WHY_CHOOSE.map((item) => (
              <div key={item.title} className="card-luxury p-6">
                <h3 className="font-display text-xl font-bold text-paris-navy">{item.title}</h3>
                <p className="mt-2 text-sm text-paris-muted">{item.description}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="card-luxury flex flex-col items-start justify-between gap-4 bg-paris-navy p-8 text-white sm:flex-row sm:items-center">
          <div>
            <h3 className="font-display text-2xl font-bold">Ready to plan your next trip?</h3>
            <p className="mt-1 text-sm text-white/75">
              Explore our fleet or speak directly with the owner on WhatsApp.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link to="/fleet" className="btn-gold !text-xs">
              Explore Fleet <ArrowRight className="h-4 w-4" />
            </Link>
            <a
              href={getWhatsAppLink('Hello PARIS HOLIDAYS, I would like to know more about your tourist bus services.')}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-outline-light !text-xs"
            >
              <MessageCircle className="h-4 w-4" /> WhatsApp
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
