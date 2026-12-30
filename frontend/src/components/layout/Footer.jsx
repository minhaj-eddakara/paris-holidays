import React from 'react';
import { Link } from 'react-router-dom';
import { MapPin, MessageCircle, Phone, ShieldCheck, ArrowUpRight } from 'lucide-react';
import BrandLogo from '../common/BrandLogo';
import { BUSINESS, getWhatsAppLink } from '../../utils/constants';

export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="bg-paris-dark text-white">
      <div className="border-b border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-4 py-10 sm:px-6 md:flex-row md:items-center lg:px-8">
          <div>
            <p className="font-ui text-xs font-semibold uppercase tracking-[0.26em] text-paris-gold">
              {BUSINESS.secondaryStatement}
            </p>
            <h2 className="mt-2 font-display text-2xl font-semibold text-white sm:text-3xl">
              Planning Your Next Journey?
            </h2>
            <p className="mt-1.5 text-sm text-white/70">
              Speak directly with PARIS HOLIDAYS on WhatsApp for fleet availability and rental arrangements.
            </p>
          </div>
          <a
            href={getWhatsAppLink('Hello PARIS HOLIDAYS, I would like to enquire about private tourist bus rental.')}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-gold w-full md:w-auto shrink-0 !min-h-[48px]"
          >
            <MessageCircle className="h-4 w-4" />
            WhatsApp {BUSINESS.whatsappDisplay}
          </a>
        </div>
      </div>

      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-2 lg:grid-cols-4 lg:px-8">
        <div>
          <BrandLogo variant="light" />
          <p className="mt-4 text-sm leading-relaxed text-white/70">{BUSINESS.description}</p>
          <p className="mt-2 text-xs font-medium text-paris-gold/90">{BUSINESS.fleetDescription}</p>
          <div className="mt-4 flex items-center gap-2 text-xs text-white/70">
            <MapPin className="h-4 w-4 shrink-0 text-paris-gold" />
            <span>{BUSINESS.location}</span>
          </div>
          <div className="mt-3 space-y-1.5 text-xs text-white/80">
            <a
              href={`tel:+${BUSINESS.whatsappNumber}`}
              className="flex items-center gap-2 hover:text-paris-gold transition-colors"
            >
              <Phone className="h-3.5 w-3.5 shrink-0 text-paris-gold" />
              <span>{BUSINESS.whatsappDisplay}</span>
            </a>
            <a
              href={`tel:+${BUSINESS.secondaryPhoneNumber}`}
              className="flex items-center gap-2 hover:text-paris-gold transition-colors"
            >
              <Phone className="h-3.5 w-3.5 shrink-0 text-paris-gold" />
              <span>{BUSINESS.secondaryPhoneDisplay}</span>
            </a>
          </div>
        </div>

        <div>
          <h3 className="font-ui text-xs font-semibold uppercase tracking-[0.2em] text-paris-gold">
            Explore
          </h3>
          <ul className="mt-4 space-y-2.5 text-sm text-white/75">
            <li><Link to="/" className="hover:text-paris-gold transition-colors">Home</Link></li>
            <li><Link to="/fleet" className="hover:text-paris-gold transition-colors">Our Fleet (4 Coaches)</Link></li>
            <li><Link to="/availability" className="hover:text-paris-gold transition-colors">Fleet Availability</Link></li>
            <li><Link to="/services" className="hover:text-paris-gold transition-colors">Our Services</Link></li>
            <li><Link to="/about" className="hover:text-paris-gold transition-colors">About Us</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="font-ui text-xs font-semibold uppercase tracking-[0.2em] text-paris-gold">
            Booking & Support
          </h3>
          <ul className="mt-4 space-y-2.5 text-sm text-white/75">
            <li><Link to="/book" className="hover:text-paris-gold transition-colors">Book Your Journey</Link></li>
            <li><Link to="/status" className="hover:text-paris-gold transition-colors">Track Booking Status</Link></li>
            <li><Link to="/contact" className="hover:text-paris-gold transition-colors">Contact Us</Link></li>
            <li>
              <Link
                to="/admin/login"
                className="inline-flex items-center gap-1.5 text-white/60 hover:text-paris-gold transition-colors"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                Owner Admin Portal
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="font-ui text-xs font-semibold uppercase tracking-[0.2em] text-paris-gold">
            Rental Policy
          </h3>
          <p className="mt-4 text-sm leading-relaxed text-white/70">
            Entire private tourist coaches only — no individual seat booking. No online payments are
            collected on this website; rental pricing and arrangements are finalized directly via
            WhatsApp or phone with the owner.
          </p>
          <a
            href={getWhatsAppLink('Hello PARIS HOLIDAYS, please share rental details.')}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-paris-gold hover:underline"
          >
            Chat on WhatsApp <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-5 text-xs text-white/50 sm:flex-row sm:px-6 lg:px-8">
          <p>© {year} {BUSINESS.name}. All rights reserved.</p>
          <p>Nilambur, Malappuram, Kerala • Private Tourist Coach Hire</p>
        </div>
      </div>
    </footer>
  );
}
