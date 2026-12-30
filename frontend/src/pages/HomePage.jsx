import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  MapPin,
  ArrowRight,
  MessageCircle,
  Users,
  ShieldCheck,
  Sparkles,
  CheckCircle2,
  Bus,
  GraduationCap,
  Heart,
  Briefcase,
  Compass,
  Calendar,
} from 'lucide-react';
import api from '../api/client';
import BusCard from '../components/fleet/BusCard';
import SeoHead from '../components/common/SeoHead';
import HomeAvailabilityPreview from '../components/calendar/HomeAvailabilityPreview';
import {
  BUSINESS,
  SERVICES,
  WHY_CHOOSE,
  BOOKING_STEPS,
  getWhatsAppLink,
} from '../utils/constants';

const SERVICE_ICONS = {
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

export default function HomePage() {
  const [buses, setBuses] = useState([]);
  const [loadingFleet, setLoadingFleet] = useState(true);

  useEffect(() => {
    let active = true;
    api
      .get('/buses')
      .then((res) => {
        if (active) setBuses(res.data?.data?.buses || []);
      })
      .catch(() => {
        if (active) setBuses([]);
      })
      .finally(() => {
        if (active) setLoadingFleet(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <>
      <SeoHead
        title="Travel in Grand Style with PARIS"
        description="PARIS HOLIDAYS — Safe, comfortable & luxury AC & Non-AC private tourist bus rental in Nilambur, Malappuram, Kerala. 30, 34, 40 & 49 seater coaches."
      />

      {/* Cinematic Hero Section */}
      <section className="relative flex min-h-[100svh] sm:min-h-[92vh] items-center overflow-hidden bg-paris-dark pt-20">
        <img
          src="/images/hero-paris-real.jpg"
          alt="PARIS HOLIDAYS luxury tourist coaches at twilight in Kerala"
          className="absolute inset-0 h-full w-full object-cover object-[58%_center] sm:object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-paris-dark/75 via-paris-dark/55 to-paris-dark/92 sm:bg-gradient-to-r sm:from-paris-dark/90 sm:via-paris-dark/55 sm:to-paris-dark/10" />
        <div className="hidden sm:block absolute inset-0 bg-gradient-to-t from-paris-dark/80 via-transparent to-paris-dark/25" />

        <div className="relative z-10 mx-auto max-w-7xl px-5 py-12 sm:px-6 sm:py-20 lg:px-8 w-full">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-paris-gold/45 bg-paris-dark/70 px-3.5 py-1.5 font-ui text-[11px] sm:text-xs font-medium text-paris-gold backdrop-blur-sm">
              <MapPin className="h-3.5 w-3.5 shrink-0" />
              {BUSINESS.shortLocation}
            </div>

            <h1 className="mt-5 font-display text-[2.2rem] font-bold leading-[1.12] tracking-tight text-white sm:text-5xl lg:text-6xl">
              Travel in <span className="text-paris-gold italic">Grand Style</span> with PARIS
            </h1>

            <p className="mt-4 sm:mt-6 text-base leading-relaxed text-white/95 sm:text-xl">
              Safe, Comfortable &amp; Luxury Tourist Bus Services for Every Journey.
            </p>
            <p className="mt-2.5 text-sm leading-relaxed text-white/80 sm:text-base">
              Explore our premium AC &amp; Non-AC tourist coaches, designed for comfortable group
              travel and memorable journeys.
            </p>

            <div className="mt-7 sm:mt-9 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:gap-4">
              <a
                href="#live-availability"
                className="btn-gold w-full sm:w-auto !min-h-[48px] !px-7 !py-3.5"
              >
                <Calendar className="h-4 w-4" />
                Check Live Availability
              </a>
              <Link to="/fleet" className="btn-outline-light w-full sm:w-auto !min-h-[48px] !px-7 !py-3.5">
                Explore Our Fleet
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            {/* Fleet Strip */}
            <div className="mt-9 sm:mt-12 grid grid-cols-2 gap-3 sm:gap-4 rounded-2xl border border-white/15 bg-paris-dark/55 p-4 backdrop-blur-md sm:rounded-none sm:border-0 sm:border-t sm:border-white/15 sm:bg-transparent sm:p-0 sm:pt-7 sm:backdrop-blur-none sm:grid-cols-4">
              <div>
                <p className="font-display text-xl sm:text-2xl font-bold text-paris-gold">2</p>
                <p className="mt-0.5 text-[11px] sm:text-xs text-white/75">Luxury Coaches</p>
              </div>
              <div>
                <p className="font-display text-xl sm:text-2xl font-bold text-white">30 / 34 / 40</p>
                <p className="mt-0.5 text-[11px] sm:text-xs text-white/75">Convertible Coach</p>
              </div>
              <div>
                <p className="font-display text-xl sm:text-2xl font-bold text-white">49</p>
                <p className="mt-0.5 text-[11px] sm:text-xs text-white/75">Flagship Coach</p>
              </div>
              <div>
                <p className="font-display text-xl sm:text-2xl font-bold text-paris-gold">AC / Non-AC</p>
                <p className="mt-0.5 text-[11px] sm:text-xs text-white/75">Private Hire Trips</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Live Availability Mini-Calendar */}
      <HomeAvailabilityPreview />

      {/* Fleet Highlights */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-4 md:flex-row md:items-end">
          <div>
            <span className="section-eyebrow">Our Exclusive Fleet</span>
            <h2 className="mt-2 font-display text-3xl font-bold text-paris-navy sm:text-4xl">
              Two Coaches. Four Seating Options.
            </h2>
            <p className="mt-2 max-w-xl text-sm text-paris-muted sm:text-base">
              Our <strong>30, 34 &amp; 40 seater</strong> options are three seating modes of{' '}
              <strong>one convertible coach</strong>, alongside our dedicated{' '}
              <strong>49 seater</strong> flagship coach.
            </p>
          </div>
          <Link
            to="/availability"
            className="btn-gold !text-xs shrink-0 w-full sm:w-auto !min-h-[44px]"
          >
            <Calendar className="h-4 w-4" />
            Check Full Availability Calendar
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {loadingFleet ? (
            Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="card-luxury h-96 animate-pulse bg-white p-4">
                <div className="h-44 rounded-xl bg-slate-200" />
                <div className="mt-4 h-5 w-2/3 rounded bg-slate-200" />
                <div className="mt-3 h-4 w-full rounded bg-slate-100" />
                <div className="mt-2 h-4 w-4/5 rounded bg-slate-100" />
              </div>
            ))
          ) : buses.length > 0 ? (
            buses.map((bus) => <BusCard key={bus.id} bus={bus} compact />)
          ) : (
            <div className="col-span-full card-luxury p-8 text-center">
              <Bus className="mx-auto h-10 w-10 text-paris-gold-dark" />
              <p className="mt-3 text-sm font-medium text-paris-navy">
                Fleet details are loading from the database. Please ensure the backend server and
                MySQL database are running.
              </p>
            </div>
          )}
        </div>
      </section>

      {/* About Section */}
      <section className="bg-white py-20 border-y border-slate-200/70">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
          <div className="relative">
            <div className="overflow-hidden rounded-3xl shadow-luxury">
              <img
                src="/images/about-paris-buses.jpg"
                alt="PARIS HOLIDAYS luxury tourist coaches in Kerala hills"
                loading="lazy"
                className="aspect-[16/11] w-full object-cover object-center"
              />
            </div>
            <div className="absolute -bottom-3 right-3 rounded-2xl border border-paris-gold/40 bg-paris-dark px-4 py-3 text-white shadow-luxury sm:-bottom-5 sm:-right-6 sm:p-5">
              <p className="font-ui text-[9px] sm:text-[10px] font-semibold uppercase tracking-[0.22em] text-paris-gold">
                {BUSINESS.secondaryStatement}
              </p>
              <p className="mt-0.5 font-display text-base sm:text-lg font-bold">Nilambur, Kerala</p>
            </div>
          </div>

          <div>
            <span className="section-eyebrow">About PARIS HOLIDAYS</span>
            <h2 className="mt-2 font-display text-3xl font-bold text-paris-navy sm:text-4xl">
              Travel Beyond Expectations.
            </h2>
            <p className="mt-5 text-base leading-relaxed text-paris-muted">
              PARIS HOLIDAYS provides private tourist transportation solutions for group journeys,
              family trips, educational tours, corporate travel, celebrations and special occasions.
            </p>
            <p className="mt-4 text-sm leading-relaxed text-paris-muted">
              Operating from Nilambur in Malappuram district, Kerala, we maintain an owner-managed
              fleet of four luxury tourist coaches — giving every group direct communication,
              transparent availability checks and personalized coordination from enquiry to return.
            </p>

            <div className="mt-7 grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-4">
              {['30 Seater Coach', '34 Seater Coach', '40 Seater Coach', '49 Seater Coach'].map(
                (label) => (
                  <div
                    key={label}
                    className="flex items-center gap-2.5 rounded-xl bg-paris-light px-4 py-3 text-sm font-medium text-paris-navy"
                  >
                    <CheckCircle2 className="h-4 w-4 text-paris-gold-dark shrink-0" />
                    {label}
                  </div>
                )
              )}
            </div>

            <div className="mt-8">
              <Link to="/about" className="btn-navy">
                Learn More About Us
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Services Section */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto">
          <span className="section-eyebrow justify-center">Tailored Group Travel</span>
          <h2 className="mt-2 font-display text-3xl font-bold text-paris-navy sm:text-4xl">
            Services Crafted for Every Occasion
          </h2>
          <p className="mt-3 text-sm text-paris-muted sm:text-base">
            From academic excursions to grand weddings, hire the right coach exclusively for your
            group.
          </p>
        </div>

        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {SERVICES.map((service) => {
            const Icon = SERVICE_ICONS[service.key] || Compass;
            return (
              <div
                key={service.key}
                className="card-luxury p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-paris-gold/50"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-paris-navy text-paris-gold">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 font-display text-xl font-bold text-paris-navy">
                  {service.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-paris-muted">
                  {service.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Why Choose Us */}
      <section className="bg-paris-dark py-20 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto">
            <span className="font-ui text-xs font-semibold uppercase tracking-[0.24em] text-paris-gold">
              Why Choose Us
            </span>
            <h2 className="mt-2 font-display text-3xl font-bold text-white sm:text-4xl">
              Why Choose PARIS HOLIDAYS?
            </h2>
          </div>

          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {WHY_CHOOSE.map((item, idx) => (
              <div
                key={item.title}
                className="rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur-sm transition hover:border-paris-gold/45"
              >
                <span className="font-display text-lg font-bold text-paris-gold">
                  0{idx + 1}
                </span>
                <h3 className="mt-2 font-display text-xl font-semibold text-white">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-white/70">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4-Step Booking Process */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto">
          <span className="section-eyebrow justify-center">Simple Process</span>
          <h2 className="mt-2 font-display text-3xl font-bold text-paris-navy sm:text-4xl">
            Book Your Coach in Four Easy Steps
          </h2>
          <p className="mt-2 text-sm text-paris-muted">
            No online payment required. Pricing and trip arrangements are coordinated directly on
            WhatsApp with the owner.
          </p>
        </div>

        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {BOOKING_STEPS.map((item) => (
            <div key={item.step} className="relative card-luxury p-6">
              <div className="font-display text-4xl font-bold text-paris-gold/45">{item.step}</div>
              <h3 className="mt-2 font-display text-xl font-bold text-paris-navy">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-paris-muted">{item.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Contact CTA */}
      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-paris-navy via-paris-midnight to-paris-dark px-6 py-14 text-center text-white shadow-luxury sm:px-12">
          <p className="font-ui text-xs font-semibold uppercase tracking-[0.26em] text-paris-gold">
            {BUSINESS.secondaryStatement}
          </p>
          <h2 className="mt-3 font-display text-3xl font-bold sm:text-4xl">
            Planning Your Next Journey?
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm text-white/80 sm:text-base">
            Let PARIS HOLIDAYS make your group travel simple and comfortable.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <a
              href={getWhatsAppLink(
                'Hello PARIS HOLIDAYS, I am planning a group trip and would like to check bus availability and rental details.'
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-gold !px-7 !py-3.5"
            >
              <MessageCircle className="h-4 w-4" />
              Contact Us on WhatsApp
            </a>
            <Link to="/book" className="btn-outline-light !px-7 !py-3.5">
              Submit Travel Enquiry
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
