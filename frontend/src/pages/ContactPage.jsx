import React from 'react';
import { Link } from 'react-router-dom';
import { MapPin, MessageCircle, Phone, Clock, CalendarCheck } from 'lucide-react';
import SeoHead from '../components/common/SeoHead';
import { BUSINESS, getWhatsAppLink } from '../utils/constants';

export default function ContactPage() {
  return (
    <>
      <SeoHead
        title="Contact Us — Nilambur, Kerala"
        description="Contact PARIS HOLIDAYS in Nilambur, Malappuram, Kerala on WhatsApp +91 90614 45958 for luxury private tourist bus hire enquiries."
      />

      <section className="bg-paris-dark pt-24 pb-10 sm:pt-28 sm:pb-16 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="font-ui text-xs font-semibold uppercase tracking-[0.24em] text-paris-gold">
            Direct Communication
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold sm:text-5xl">Contact Us</h1>
          <p className="mt-4 max-w-2xl text-sm text-white/75 sm:text-base">
            Connect directly with PARIS HOLIDAYS for availability checks, route discussions and
            rental arrangements.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-2">
          <div className="space-y-5">
            <div className="card-luxury p-6 flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
                <MessageCircle className="h-6 w-6" />
              </div>
              <div>
                <h2 className="font-display text-xl font-bold text-paris-navy">
                  Business WhatsApp (Primary)
                </h2>
                <p className="mt-1 text-lg font-semibold text-paris-slate">
                  {BUSINESS.whatsappDisplay}
                </p>
                <p className="mt-1 text-xs text-paris-muted">
                  Fastest way to discuss availability, AC/Non-AC preferences and rental terms.
                </p>
                <a
                  href={getWhatsAppLink(
                    'Hello PARIS HOLIDAYS, I would like to enquire about private tourist bus hire.'
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3 inline-flex items-center gap-2 rounded-full bg-emerald-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-emerald-500"
                >
                  <MessageCircle className="h-4 w-4" /> Chat on WhatsApp
                </a>
              </div>
            </div>

            <div className="card-luxury p-6 flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-paris-light text-paris-navy">
                <Phone className="h-6 w-6" />
              </div>
              <div>
                <h2 className="font-display text-xl font-bold text-paris-navy">Phone Enquiries</h2>
                <div className="mt-1.5 space-y-1.5">
                  <a
                    href={`tel:+${BUSINESS.whatsappNumber}`}
                    className="block text-lg font-semibold text-paris-slate hover:text-paris-gold-dark"
                  >
                    {BUSINESS.whatsappDisplay}
                  </a>
                  <a
                    href={`tel:+${BUSINESS.secondaryPhoneNumber}`}
                    className="block text-lg font-semibold text-paris-slate hover:text-paris-gold-dark"
                  >
                    {BUSINESS.secondaryPhoneDisplay}
                  </a>
                </div>
                <p className="mt-1.5 text-xs text-paris-muted">
                  Call directly on either number to speak with the owner regarding group travel
                  bookings. (WhatsApp is available on {BUSINESS.whatsappDisplay} only.)
                </p>
              </div>
            </div>

            <div className="card-luxury p-6 flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-paris-light text-paris-navy">
                <MapPin className="h-6 w-6" />
              </div>
              <div>
                <h2 className="font-display text-xl font-bold text-paris-navy">Business Location</h2>
                <p className="mt-1 text-sm font-medium text-paris-slate">{BUSINESS.location}</p>
                <p className="mt-1 text-xs text-paris-muted">
                  Serving Malappuram, Wayanad, Kozhikode, Palakkad and group destinations across
                  South India.
                </p>
              </div>
            </div>

            <div className="card-luxury p-6 flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-paris-light text-paris-navy">
                <Clock className="h-6 w-6" />
              </div>
              <div>
                <h2 className="font-display text-xl font-bold text-paris-navy">
                  Pricing &amp; Payment Policy
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-paris-muted">
                  We do not accept online payments on this website. Rental charges, advance amounts
                  and payment schedules are communicated directly by the owner over WhatsApp or
                  phone.
                </p>
              </div>
            </div>
          </div>

          <div className="card-luxury flex flex-col justify-between bg-paris-navy p-8 text-white">
            <div>
              <p className="font-ui text-xs font-semibold uppercase tracking-[0.24em] text-paris-gold">
                {BUSINESS.secondaryStatement}
              </p>
              <h2 className="mt-3 font-display text-3xl font-bold">
                Planning Your Next Journey?
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-white/80">
                Save time by checking real-time availability on our calendar and submitting your
                complete journey details before opening WhatsApp.
              </p>

              <div className="mt-8 overflow-hidden rounded-2xl border border-white/15">
                <img
                  src="/images/hero-paris-real.jpg"
                  alt="PARIS HOLIDAYS luxury coaches"
                  className="aspect-[16/9] w-full object-cover"
                />
              </div>
            </div>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/book" className="btn-gold">
                <CalendarCheck className="h-4 w-4" />
                Submit Rental Enquiry
              </Link>
              <Link to="/availability" className="btn-outline-light">
                Check Availability
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
