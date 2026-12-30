import React from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { CalendarCheck, MessageCircle } from 'lucide-react';
import SeoHead from '../components/common/SeoHead';
import PublicAvailabilityCalendar from '../components/calendar/PublicAvailabilityCalendar';
import { getWhatsAppLink } from '../utils/constants';

export default function AvailabilityPage() {
  const [searchParams] = useSearchParams();
  const initialCapacity = searchParams.get('capacity') || searchParams.get('passengers') || '';

  return (
    <>
      <SeoHead
        title="Fleet Availability Calendar"
        description="Check live multi-day tourist coach availability across PARIS HOLIDAYS' 30, 34, 40 and 49 seater fleet in Nilambur, Kerala."
      />

      <section className="bg-paris-dark pt-24 pb-10 sm:pt-28 sm:pb-16 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="font-ui text-xs font-semibold uppercase tracking-[0.24em] text-paris-gold">
            Real-Time Fleet Schedule
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold sm:text-5xl">
            Fleet Availability Calendar
          </h1>
          <p className="mt-4 max-w-2xl text-sm text-white/75 sm:text-base">
            Select your journey start date and return date below to check real-time availability
            across all four PARIS HOLIDAYS coaches. A bus is counted available only when it is free
            for <strong className="text-white">every single day</strong> of your selected range.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
        <PublicAvailabilityCalendar initialPassengers={initialCapacity} />

        <div className="card-luxury flex flex-col items-start justify-between gap-4 p-6 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-display text-xl font-bold text-paris-navy">
              Ready to enquire for your journey?
            </h2>
            <p className="mt-1 text-sm text-paris-muted">
              No online payment is required. Submit your travel details and confirm directly with
              the owner on WhatsApp.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link to="/book" className="btn-gold !text-xs">
              <CalendarCheck className="h-4 w-4" />
              Book Your Journey
            </Link>
            <a
              href={getWhatsAppLink('Hello PARIS HOLIDAYS, I would like to confirm fleet availability.')}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-navy !text-xs"
            >
              <MessageCircle className="h-4 w-4" />
              WhatsApp Us
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
