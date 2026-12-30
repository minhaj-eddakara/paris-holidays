import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bus, Users, Info, Loader2, ArrowRight } from 'lucide-react';
import api from '../api/client';
import BusCard from '../components/fleet/BusCard';
import SeoHead from '../components/common/SeoHead';
import { BUSINESS } from '../utils/constants';

export default function FleetPage() {
  const [data, setData] = useState({ buses: [], totalFleet: 2, totalOptions: 4, totalCapacity: 89 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    api
      .get('/buses')
      .then((res) => {
        if (active) setData(res.data.data);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Unable to fetch fleet records.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <>
      <SeoHead
        title="Our Fleet — 30, 34, 40 & 49 Seater Coaches"
        description="Explore the four private luxury tourist coaches operated by PARIS HOLIDAYS in Nilambur, Kerala: 30, 34, 40 and 49 seater AC & Non-AC coaches."
      />

      <section className="bg-paris-dark pt-24 pb-10 sm:pt-28 sm:pb-16 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="font-ui text-xs font-semibold uppercase tracking-[0.24em] text-paris-gold">
            Exclusive Private Fleet
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold sm:text-5xl">Our Luxury Fleet</h1>
          <p className="mt-4 max-w-2xl text-sm text-white/75 sm:text-base">
            {BUSINESS.name} operates <strong>{data.totalFleet}</strong> physical luxury tourist
            coaches offering <strong>4 seating options</strong> (30, 34 &amp; 40 seater convertible
            coach + 49 seater flagship coach) with up to <strong>{data.totalCapacity}</strong>{' '}
            simultaneous passengers.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col gap-3 rounded-2xl border border-paris-gold/35 bg-paris-gold/10 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <Info className="mt-0.5 h-5 w-5 shrink-0 text-paris-gold-dark" />
            <p className="text-xs leading-relaxed text-paris-navy sm:text-sm">
              <strong>Choose Your Coach:</strong> Pick the exact seating option that fits your trip
              and check live dates. Note that 30, 34 &amp; 40 seater are three seating options of
              the same physical coach.
            </p>
          </div>
          <Link to="/book" className="btn-navy !py-2.5 !px-5 !text-xs shrink-0">
            Book Now <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {loading ? (
          <div className="flex h-64 flex-col items-center justify-center gap-3 text-paris-muted">
            <Loader2 className="h-7 w-7 animate-spin text-paris-gold-dark" />
            <p className="text-sm">Loading our fleet from the database...</p>
          </div>
        ) : error ? (
          <div className="card-luxury p-8 text-center">
            <Bus className="mx-auto h-10 w-10 text-rose-500" />
            <p className="mt-3 text-sm font-medium text-paris-navy">{error}</p>
          </div>
        ) : (
          <div className="grid gap-7 md:grid-cols-2">
            {data.buses.map((bus) => (
              <BusCard key={bus.id} bus={bus} />
            ))}
          </div>
        )}

        {/* Fleet Summary Strip */}
        <div className="mt-14 grid gap-4 sm:grid-cols-3">
          <div className="card-luxury p-6 text-center">
            <Bus className="mx-auto h-6 w-6 text-paris-gold-dark" />
            <p className="mt-2 font-display text-3xl font-bold text-paris-navy">{data.totalFleet}</p>
            <p className="mt-1 text-xs uppercase tracking-wider text-paris-muted">Total Coaches</p>
          </div>
          <div className="card-luxury p-6 text-center">
            <Users className="mx-auto h-6 w-6 text-paris-gold-dark" />
            <p className="mt-2 font-display text-3xl font-bold text-paris-navy">
              {data.totalCapacity}
            </p>
            <p className="mt-1 text-xs uppercase tracking-wider text-paris-muted">
              Combined Passenger Capacity
            </p>
          </div>
          <div className="card-luxury p-6 text-center">
            <p className="font-display text-2xl font-bold text-paris-navy mt-2">
              30 · 34 · 40 · 49
            </p>
            <p className="mt-2 text-xs uppercase tracking-wider text-paris-muted">
              Available Seater Tiers
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
