import React from 'react';
import { Link } from 'react-router-dom';
import {
  GraduationCap,
  Users,
  ShieldCheck,
  Heart,
  Briefcase,
  Sparkles,
  Compass,
  MapPin,
  Calendar,
  ArrowRight,
  MessageCircle,
} from 'lucide-react';
import SeoHead from '../components/common/SeoHead';
import { SERVICES, BOOKING_STEPS, getWhatsAppLink } from '../utils/constants';

const ICONS = {
  educational: GraduationCap,
  college: Users,
  school: ShieldCheck,
  family: Heart,
  corporate: Briefcase,
  wedding: Sparkles,
  pilgrimage: Compass,
  tourism: MapPin,
  events: Calendar,
};

export default function ServicesPage() {
  return (
    <>
      <SeoHead
        title="Our Services — Group Travel & Private Coach Hire"
        description="Private tourist bus hire in Nilambur, Malappuram for educational tours, college trips, school excursions, weddings, family tours, corporate travel and pilgrimages."
      />

      <section className="bg-paris-dark pt-24 pb-10 sm:pt-28 sm:pb-16 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="font-ui text-xs font-semibold uppercase tracking-[0.24em] text-paris-gold">
            Private Group Transportation
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold sm:text-5xl">Our Services</h1>
          <p className="mt-4 max-w-2xl text-sm text-white/75 sm:text-base">
            AC &amp; Non-AC private tourist coach hire tailored for every group occasion from
            Nilambur, Malappuram, Kerala.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 space-y-16">
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {SERVICES.map((service) => {
            const Icon = ICONS[service.key] || Compass;
            return (
              <div key={service.key} className="card-luxury p-7 flex flex-col">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-paris-navy text-paris-gold">
                  <Icon className="h-6 w-6" />
                </div>
                <h2 className="mt-5 font-display text-2xl font-bold text-paris-navy">
                  {service.title}
                </h2>
                <p className="mt-2.5 text-sm leading-relaxed text-paris-muted flex-1">
                  {service.description}
                </p>
                <Link
                  to="/book"
                  className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-paris-gold-dark hover:underline"
                >
                  Enquire for this trip <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            );
          })}
        </div>

        <div>
          <h2 className="font-display text-3xl font-bold text-paris-navy text-center">
            How Booking Works
          </h2>
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {BOOKING_STEPS.map((s) => (
              <div key={s.step} className="card-luxury p-6">
                <p className="font-display text-3xl font-bold text-paris-gold/60">{s.step}</p>
                <h3 className="mt-2 font-display text-lg font-bold text-paris-navy">{s.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-paris-muted">{s.description}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="text-center">
          <a
            href={getWhatsAppLink('Hello PARIS HOLIDAYS, I would like to discuss a custom group travel itinerary.')}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-gold !px-8 !py-3.5"
          >
            <MessageCircle className="h-4 w-4" />
            Discuss Your Trip on WhatsApp
          </a>
        </div>
      </section>
    </>
  );
}
