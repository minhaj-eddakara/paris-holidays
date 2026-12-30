import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import dayjs from 'dayjs';
import {
  User,
  MapPin,
  Calendar,
  Tag,
  ClipboardList,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  ArrowLeft,
  MessageCircle,
  Loader2,
  Copy,
  Check,
  Bus,
  Info,
  Snowflake,
} from 'lucide-react';
import api from '../api/client';
import SeoHead from '../components/common/SeoHead';
import { AC_LABELS, TRIP_CATEGORIES } from '../utils/constants';

const bookingFormSchema = z
  .object({
    fullName: z.string().trim().min(2, 'Please enter your full name'),
    mobileNumber: z
      .string()
      .trim()
      .refine((v) => v.replace(/\D/g, '').length >= 10 && v.replace(/\D/g, '').length <= 15, {
        message: 'Please enter a valid 10-digit mobile number',
      }),
    email: z.string().trim().email('Please enter a valid email').optional().or(z.literal('')),
    pickupLocation: z.string().trim().min(2, 'Pickup location is required'),
    destination: z.string().trim().min(2, 'Destination is required'),
    startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Please select a journey start date'),
    returnDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Please select a return date'),
    pickupTime: z.string().trim().min(2, 'Pickup time is required'),
    busId: z.string().min(1, 'Please select a bus for your journey'),
    tripCategory: z.enum(TRIP_CATEGORIES.map((t) => t.value)),
    additionalNotes: z.string().trim().max(1500).optional().or(z.literal('')),
    specialRequirements: z.string().trim().max(1500).optional().or(z.literal('')),
  })
  .superRefine((data, ctx) => {
    const today = dayjs().format('YYYY-MM-DD');
    if (data.startDate < today) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['startDate'],
        message: 'Journey start date cannot be in the past',
      });
    }
    if (data.returnDate < data.startDate) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['returnDate'],
        message: 'Return date must be on or after the start date',
      });
    }
  });

const STEPS = [
  { id: 1, title: 'Customer', icon: User, fields: ['fullName', 'mobileNumber', 'email'] },
  {
    id: 2,
    title: 'Journey & Bus',
    icon: MapPin,
    fields: ['pickupLocation', 'destination', 'startDate', 'returnDate', 'pickupTime', 'busId'],
  },
  { id: 3, title: 'Category', icon: Tag, fields: ['tripCategory'] },
  { id: 4, title: 'Requirements', icon: ClipboardList, fields: ['additionalNotes', 'specialRequirements'] },
  { id: 5, title: 'Review', icon: CheckCircle2, fields: [] },
];

export default function BookPage() {
  const [searchParams] = useSearchParams();
  const [step, setStep] = useState(1);
  const [buses, setBuses] = useState([]);
  const [loadingBuses, setLoadingBuses] = useState(true);
  const [availCheck, setAvailCheck] = useState(null);
  const [checkingAvail, setCheckingAvail] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submitted, setSubmitted] = useState(null);
  const [copiedRef, setCopiedRef] = useState(false);

  const initialBusParam = searchParams.get('busId') || '';
  const initialCapacityParam = searchParams.get('capacity') || '';

  const {
    register,
    handleSubmit,
    watch,
    trigger,
    setValue,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(bookingFormSchema),
    mode: 'onTouched',
    defaultValues: {
      fullName: '',
      mobileNumber: '',
      email: '',
      pickupLocation: '',
      destination: '',
      startDate: searchParams.get('startDate') || '',
      returnDate: searchParams.get('endDate') || '',
      pickupTime: '06:00 AM',
      busId: initialBusParam,
      tripCategory: 'TOURISM',
      additionalNotes: '',
      specialRequirements: '',
    },
  });

  // Load fleet options from backend DB
  useEffect(() => {
    let active = true;
    api
      .get('/buses')
      .then((res) => {
        if (!active) return;
        const list = res.data?.data?.buses || [];
        setBuses(list);
        if (!initialBusParam && initialCapacityParam) {
          const match = list.find((b) => String(b.capacity) === String(initialCapacityParam));
          if (match) setValue('busId', String(match.id), { shouldValidate: true });
        }
      })
      .catch(() => {
        if (active) setBuses([]);
      })
      .finally(() => {
        if (active) setLoadingBuses(false);
      });
    return () => {
      active = false;
    };
  }, [initialBusParam, initialCapacityParam, setValue]);

  const formValues = watch();
  const { startDate, returnDate, busId } = formValues;

  const verifyAvailability = useCallback(async (sDate, eDate) => {
    if (!sDate || !eDate || eDate < sDate) {
      setAvailCheck(null);
      return null;
    }
    setCheckingAvail(true);
    try {
      const res = await api.get('/availability/check', {
        params: { startDate: sDate, endDate: eDate },
      });
      setAvailCheck(res.data.data);
      return res.data.data;
    } catch {
      setAvailCheck(null);
      return null;
    } finally {
      setCheckingAvail(false);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      verifyAvailability(startDate, returnDate);
    }, 300);
    return () => clearTimeout(t);
  }, [startDate, returnDate, verifyAvailability]);

  const availMap = useMemo(() => {
    const map = new Map();
    if (availCheck?.buses) {
      for (const b of availCheck.buses) {
        map.set(String(b.busId), b);
      }
    }
    return map;
  }, [availCheck]);

  const selectedBusObj = useMemo(
    () => buses.find((b) => String(b.id) === String(busId)) || null,
    [buses, busId]
  );

  const selectedBusAvail = busId ? availMap.get(String(busId)) : null;

  const handleNext = async () => {
    setSubmitError('');
    const currentStep = STEPS[step - 1];
    const valid = await trigger(currentStep.fields);
    if (!valid) return;

    if (step === 2) {
      const check = await verifyAvailability(startDate, returnDate);
      const busStatus = check?.buses?.find((b) => String(b.busId) === String(busId));
      if (busStatus && !busStatus.isAvailable) {
        setSubmitError(
          `${selectedBusObj?.name || 'Selected bus'} is not available for all dates from ${startDate} to ${returnDate}. Please pick another available bus or change your dates.`
        );
        return;
      }
    }

    setStep((s) => Math.min(5, s + 1));
    window.scrollTo({ top: 180, behavior: 'smooth' });
  };

  const handleBack = () => {
    setSubmitError('');
    setStep((s) => Math.max(1, s - 1));
  };

  const onSubmit = async (data) => {
    setSubmitError('');
    setSubmitting(true);
    try {
      // 1. Save enquiry to MySQL FIRST and generate booking reference
      const res = await api.post('/bookings/requests', {
        ...data,
        busId: Number(data.busId),
      });
      const result = res.data.data;
      setSubmitted({
        ...result,
        mobileNumber: data.mobileNumber,
      });

      // 2. Attempt to open WhatsApp Click-to-Chat (user must manually click Send)
      try {
        const opened = window.open(result.whatsappUrl, '_blank', 'noopener,noreferrer');
        if (opened) {
          api
            .post(`/bookings/requests/${result.bookingReference}/whatsapp-opened`, {
              mobileNumber: data.mobileNumber,
            })
            .catch(() => {});
        }
      } catch {
        // Popup blocked — user has explicit button below
      }
    } catch (err) {
      setSubmitError(err.message || 'Could not submit your booking enquiry. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const copyReference = async () => {
    if (!submitted?.bookingReference) return;
    try {
      await navigator.clipboard.writeText(submitted.bookingReference);
      setCopiedRef(true);
      setTimeout(() => setCopiedRef(false), 2000);
    } catch {
      // ignore
    }
  };

  const categoryLabel =
    TRIP_CATEGORIES.find((t) => t.value === formValues.tripCategory)?.label || 'Tourism';

  if (submitted) {
    return (
      <>
        <SeoHead title="Booking Enquiry Saved" />
        <section className="bg-paris-dark pt-24 pb-12 sm:pt-28 sm:pb-14 text-white">
          <div className="mx-auto max-w-3xl px-4 text-center sm:px-6">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-400/40">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <h1 className="mt-5 font-display text-3xl font-bold sm:text-4xl">
              Enquiry Saved Successfully!
            </h1>
            <p className="mt-3 text-sm text-white/75 sm:text-base">
              Your private bus rental enquiry has been saved with status{' '}
              <strong className="text-paris-gold">Pending Owner Confirmation</strong>.
            </p>
          </div>
        </section>

        <section className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
          <div className="card-luxury p-6 sm:p-8 space-y-6">
            <div className="flex flex-col items-center justify-between gap-4 rounded-2xl border border-paris-gold/40 bg-paris-gold/10 p-5 sm:flex-row">
              <div>
                <p className="font-ui text-xs font-semibold uppercase tracking-[0.2em] text-paris-gold-dark">
                  Your Booking Reference
                </p>
                <p className="mt-1 font-display text-2xl font-bold tracking-wider text-paris-navy sm:text-3xl">
                  {submitted.bookingReference}
                </p>
              </div>
              <button
                type="button"
                onClick={copyReference}
                className="inline-flex items-center gap-2 rounded-full border border-paris-navy/20 bg-white px-4 py-2 text-xs font-semibold text-paris-navy hover:bg-slate-50"
              >
                {copiedRef ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
                {copiedRef ? 'Copied!' : 'Copy Reference'}
              </button>
            </div>

            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs leading-relaxed text-amber-900 sm:text-sm">
              <strong>Important:</strong> WhatsApp does not automatically send messages. Please tap
              the green button below to open WhatsApp with your pre-filled enquiry and press{' '}
              <strong>Send</strong>. If WhatsApp did not open automatically, you can retry anytime
              using your Booking Reference above.
            </div>

            <div className="grid gap-3 rounded-2xl bg-paris-light p-5 text-sm sm:grid-cols-2">
              <div>
                <span className="text-xs text-paris-muted block">Selected Bus</span>
                <strong className="text-paris-navy">
                  {submitted.selectedBus
                    ? `${submitted.selectedBus.name} (${submitted.selectedBus.capacity} Seater)`
                    : `${submitted.passengerCount} Seater`}
                </strong>
              </div>
              <div>
                <span className="text-xs text-paris-muted block">Route</span>
                <strong className="text-paris-navy">
                  {submitted.pickupLocation} → {submitted.destination}
                </strong>
              </div>
              <div>
                <span className="text-xs text-paris-muted block">Dates</span>
                <strong className="text-paris-navy">
                  {dayjs(submitted.startDate).format('DD MMM YYYY')} to{' '}
                  {dayjs(submitted.returnDate).format('DD MMM YYYY')}
                </strong>
              </div>
              <div>
                <span className="text-xs text-paris-muted block">Pickup Time</span>
                <strong className="text-paris-navy">{submitted.pickupTime}</strong>
              </div>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <a
                href={submitted.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => {
                  api
                    .post(`/bookings/requests/${submitted.bookingReference}/whatsapp-opened`, {
                      mobileNumber: submitted.mobileNumber,
                    })
                    .catch(() => {});
                }}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-emerald-600 px-6 py-3.5 text-sm font-semibold text-white shadow-md transition hover:bg-emerald-500"
              >
                <MessageCircle className="h-5 w-5" />
                Open WhatsApp &amp; Send Enquiry
              </a>
              <Link
                to={`/status?ref=${encodeURIComponent(submitted.bookingReference)}`}
                className="btn-navy !py-3.5"
              >
                Track Booking Status
              </Link>
            </div>

            <p className="text-center text-xs text-paris-muted">
              No online payment is collected on this website. Pricing, advance amount and final
              booking confirmation will be discussed directly with the owner on WhatsApp.
            </p>
          </div>
        </section>
      </>
    );
  }

  return (
    <>
      <SeoHead
        title="Book Your Journey — Private Bus Rental Enquiry"
        description="Choose your preferred luxury tourist coach from PARIS HOLIDAYS, Nilambur. Select journey dates and connect directly via WhatsApp."
      />

      <section className="bg-paris-dark pt-24 pb-10 sm:pt-28 sm:pb-14 text-white">
        <div className="mx-auto max-w-4xl px-4 sm:px-6">
          <p className="font-ui text-xs font-semibold uppercase tracking-[0.24em] text-paris-gold">
            Private Bus Rental Enquiry
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold sm:text-5xl">Book Your Journey</h1>
          <p className="mt-3 max-w-2xl text-sm text-white/75 sm:text-base">
            Pick your journey dates and select your preferred coach below. No online payment is
            required — your enquiry is saved first and shared directly with the owner on WhatsApp.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-4 py-8 sm:py-10 sm:px-6">
        {/* Progress Stepper */}
        <div className="mb-6 sm:mb-8 grid grid-cols-5 gap-1.5 sm:gap-2">
          {STEPS.map((item) => {
            const Icon = item.icon;
            const active = step === item.id;
            const done = step > item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (done) setStep(item.id);
                }}
                disabled={!done && !active}
                className={`flex flex-col items-center justify-center gap-1 rounded-xl sm:rounded-2xl border px-1 py-2.5 sm:px-2 sm:py-3 text-center transition min-h-[54px] ${
                  active
                    ? 'border-paris-gold bg-paris-navy text-white shadow-md'
                    : done
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-800 cursor-pointer'
                    : 'border-slate-200 bg-white text-slate-400'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="font-ui text-[9px] sm:text-xs font-semibold leading-tight truncate max-w-full">
                  <span className="sm:hidden">{item.id}</span>
                  <span className="hidden sm:inline">{item.title}</span>
                </span>
              </button>
            );
          })}
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="card-luxury p-5 sm:p-8 space-y-6">
          {submitError && (
            <div className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
              <p className="break-words">{submitError}</p>
            </div>
          )}

          {/* Step 1: Customer Information */}
          {step === 1 && (
            <div className="space-y-5">
              <div>
                <h2 className="font-display text-2xl font-bold text-paris-navy">
                  Step 1: Customer Information
                </h2>
                <p className="mt-1 text-sm text-paris-muted">
                  Tell us who we should contact regarding availability and rental confirmation.
                </p>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label htmlFor="fullName" className="label-luxury">Full Name *</label>
                  <input
                    id="fullName"
                    type="text"
                    placeholder="e.g. Arjun Nair"
                    className="input-luxury"
                    {...register('fullName')}
                  />
                  {errors.fullName && (
                    <p className="mt-1 text-xs text-rose-600">{errors.fullName.message}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="mobileNumber" className="label-luxury">Mobile Number *</label>
                  <input
                    id="mobileNumber"
                    type="tel"
                    placeholder="e.g. 9876543210"
                    className="input-luxury"
                    {...register('mobileNumber')}
                  />
                  {errors.mobileNumber && (
                    <p className="mt-1 text-xs text-rose-600">{errors.mobileNumber.message}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="email" className="label-luxury">Email Address (Optional)</label>
                  <input
                    id="email"
                    type="email"
                    placeholder="you@example.com"
                    className="input-luxury"
                    {...register('email')}
                  />
                  {errors.email && (
                    <p className="mt-1 text-xs text-rose-600">{errors.email.message}</p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Step 2: Journey Details & Customer Bus Selection */}
          {step === 2 && (
            <div className="space-y-6">
              <div>
                <h2 className="font-display text-2xl font-bold text-paris-navy">
                  Step 2: Journey Details &amp; Select Your Bus
                </h2>
                <p className="mt-1 text-sm text-paris-muted">
                  Enter your route and travel dates, then pick the coach you would like to book.
                </p>
              </div>

              <div className="grid gap-4 sm:gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="pickupLocation" className="label-luxury">Pickup Location *</label>
                  <input
                    id="pickupLocation"
                    type="text"
                    placeholder="e.g. Nilambur Town"
                    className="input-luxury"
                    {...register('pickupLocation')}
                  />
                  {errors.pickupLocation && (
                    <p className="mt-1 text-xs text-rose-600">{errors.pickupLocation.message}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="destination" className="label-luxury">Destination *</label>
                  <input
                    id="destination"
                    type="text"
                    placeholder="e.g. Ooty / Wayanad / Munnar"
                    className="input-luxury"
                    {...register('destination')}
                  />
                  {errors.destination && (
                    <p className="mt-1 text-xs text-rose-600">{errors.destination.message}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="startDate" className="label-luxury">Journey Start Date *</label>
                  <input
                    id="startDate"
                    type="date"
                    min={dayjs().format('YYYY-MM-DD')}
                    className="input-luxury"
                    {...register('startDate')}
                  />
                  {errors.startDate && (
                    <p className="mt-1 text-xs text-rose-600">{errors.startDate.message}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="returnDate" className="label-luxury">Return Date *</label>
                  <input
                    id="returnDate"
                    type="date"
                    min={startDate || dayjs().format('YYYY-MM-DD')}
                    className="input-luxury"
                    {...register('returnDate')}
                  />
                  {errors.returnDate && (
                    <p className="mt-1 text-xs text-rose-600">{errors.returnDate.message}</p>
                  )}
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="pickupTime" className="label-luxury">Pickup Time *</label>
                  <input
                    id="pickupTime"
                    type="text"
                    placeholder="e.g. 06:00 AM"
                    className="input-luxury sm:max-w-xs"
                    {...register('pickupTime')}
                  />
                  {errors.pickupTime && (
                    <p className="mt-1 text-xs text-rose-600">{errors.pickupTime.message}</p>
                  )}
                </div>
              </div>

              {/* Customer Bus Selector */}
              <div className="border-t border-slate-100 pt-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="label-luxury !mb-0 inline-flex items-center gap-1.5">
                    <Bus className="h-4 w-4 text-paris-gold-dark" />
                    Select Your Coach *
                  </label>
                  {checkingAvail && (
                    <span className="inline-flex items-center gap-1.5 text-xs text-paris-muted">
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-paris-gold-dark" />
                      Checking availability...
                    </span>
                  )}
                </div>

                {loadingBuses ? (
                  <div className="flex h-28 items-center justify-center gap-2 text-xs text-paris-muted">
                    <Loader2 className="h-5 w-5 animate-spin text-paris-gold-dark" />
                    Loading available coaches...
                  </div>
                ) : (
                  <div className="grid gap-3 sm:grid-cols-2">
                    {buses.map((bus) => {
                      const isSelected = String(busId) === String(bus.id);
                      const avail = availMap.get(String(bus.id));
                      const isUnavailable = Boolean(avail && !avail.isAvailable);

                      return (
                        <button
                          key={bus.id}
                          type="button"
                          disabled={isUnavailable}
                          onClick={() => {
                            setSubmitError('');
                            setValue('busId', String(bus.id), { shouldValidate: true });
                          }}
                          className={`group flex items-center gap-3 rounded-2xl border p-3 text-left transition ${
                            isUnavailable
                              ? 'cursor-not-allowed border-slate-200 bg-slate-50 opacity-65'
                              : isSelected
                              ? 'border-paris-gold bg-paris-navy text-white shadow-md ring-2 ring-paris-gold/40'
                              : 'border-slate-200 bg-white text-paris-navy hover:border-paris-gold hover:bg-paris-light/60'
                          }`}
                        >
                          <img
                            src={bus.mainImage || '/images/hero-coach.jpg'}
                            alt={bus.name}
                            className="h-16 w-20 sm:h-18 sm:w-24 shrink-0 rounded-xl object-cover"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-1.5">
                              <span
                                className={`font-ui text-[10px] font-bold uppercase tracking-wider ${
                                  isSelected ? 'text-paris-gold' : 'text-paris-gold-dark'
                                }`}
                              >
                                {bus.capacity} Seater
                              </span>
                              {avail && (
                                <span
                                  className={`rounded-full px-2 py-0.5 text-[9px] font-bold uppercase ${
                                    avail.isAvailable
                                      ? isSelected
                                        ? 'bg-emerald-500 text-white'
                                        : 'bg-emerald-100 text-emerald-800'
                                      : avail.status === 'BOOKED'
                                      ? 'bg-rose-100 text-rose-700'
                                      : 'bg-slate-200 text-slate-700'
                                  }`}
                                >
                                  {avail.isAvailable
                                    ? 'Available'
                                    : avail.status === 'BOOKED'
                                    ? 'Booked'
                                    : 'Maint.'}
                                </span>
                              )}
                            </div>
                            <p className="mt-0.5 font-display text-sm sm:text-base font-bold leading-tight truncate">
                              {bus.name}
                            </p>
                            <p
                              className={`mt-0.5 inline-flex items-center gap-1 text-[11px] ${
                                isSelected ? 'text-white/75' : 'text-paris-muted'
                              }`}
                            >
                              <Snowflake className="h-3 w-3" />
                              {AC_LABELS[bus.acType] || 'AC / Non-AC'}
                            </p>
                            {bus.vehicleGroup === 'COACH_A' && (
                              <span
                                className={`mt-1 block text-[9px] font-semibold ${
                                  isSelected ? 'text-paris-gold/90' : 'text-amber-700'
                                }`}
                              >
                                30 / 34 / 40 Seater (Same Coach)
                              </span>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}

                {errors.busId && (
                  <p className="text-xs text-rose-600">{errors.busId.message}</p>
                )}

                {selectedBusObj && selectedBusAvail?.isAvailable && (
                  <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-emerald-900">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                    <span>
                      <strong>{selectedBusObj.name}</strong> ({selectedBusObj.capacity} Seater) is
                      available for all selected dates from{' '}
                      <strong>{dayjs(startDate).format('DD MMM YYYY')}</strong> to{' '}
                      <strong>{dayjs(returnDate).format('DD MMM YYYY')}</strong>.
                    </span>
                  </div>
                )}

                <div className="flex items-start gap-2 rounded-xl bg-paris-light p-3.5 text-xs text-paris-slate">
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-paris-navy" />
                  <span>
                    Note: <strong>30, 34 &amp; 40 Seater</strong> are three seating options of the
                    same physical coach. Your selected bus request is saved as Pending until owner
                    confirmation on WhatsApp.
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Step 3: Trip Category */}
          {step === 3 && (
            <div className="space-y-5">
              <div>
                <h2 className="font-display text-2xl font-bold text-paris-navy">
                  Step 3: Trip Category
                </h2>
                <p className="mt-1 text-sm text-paris-muted">
                  Choose the category that best describes your group journey.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {TRIP_CATEGORIES.map((cat) => {
                  const selected = formValues.tripCategory === cat.value;
                  return (
                    <button
                      key={cat.value}
                      type="button"
                      onClick={() => setValue('tripCategory', cat.value, { shouldValidate: true })}
                      className={`rounded-2xl border px-4 py-4 text-center text-sm font-semibold transition ${
                        selected
                          ? 'border-paris-gold bg-paris-navy text-white shadow-md'
                          : 'border-slate-200 bg-white text-paris-navy hover:border-paris-gold/60 hover:bg-paris-light'
                      }`}
                    >
                      {cat.label}
                    </button>
                  );
                })}
              </div>
              {errors.tripCategory && (
                <p className="text-xs text-rose-600">{errors.tripCategory.message}</p>
              )}
            </div>
          )}

          {/* Step 4: Additional Requirements */}
          {step === 4 && (
            <div className="space-y-5">
              <div>
                <h2 className="font-display text-2xl font-bold text-paris-navy">
                  Step 4: Additional Requirements
                </h2>
                <p className="mt-1 text-sm text-paris-muted">
                  Share any AC/Non-AC preference, stops, luggage needs or special instructions.
                </p>
              </div>

              <div>
                <label htmlFor="additionalNotes" className="label-luxury">
                  Additional Notes (Optional)
                </label>
                <textarea
                  id="additionalNotes"
                  rows="3"
                  placeholder="e.g. Prefer AC coach, planning night travel, multiple pickup stops..."
                  className="input-luxury"
                  {...register('additionalNotes')}
                />
              </div>

              <div>
                <label htmlFor="specialRequirements" className="label-luxury">
                  Special Requirements (Optional)
                </label>
                <textarea
                  id="specialRequirements"
                  rows="3"
                  placeholder="e.g. Senior citizens travelling, extra luggage space, wedding banner..."
                  className="input-luxury"
                  {...register('specialRequirements')}
                />
              </div>
            </div>
          )}

          {/* Step 5: Review */}
          {step === 5 && (
            <div className="space-y-5">
              <div>
                <h2 className="font-display text-2xl font-bold text-paris-navy">
                  Step 5: Review Your Booking Enquiry
                </h2>
                <p className="mt-1 text-sm text-paris-muted">
                  Please double-check every detail before saving your enquiry and opening WhatsApp.
                </p>
              </div>

              <div className="grid gap-4 rounded-2xl border border-slate-200 bg-paris-light p-5 text-sm sm:grid-cols-2">
                <div>
                  <span className="text-xs text-paris-muted block">Full Name</span>
                  <strong className="text-paris-navy">{formValues.fullName}</strong>
                </div>
                <div>
                  <span className="text-xs text-paris-muted block">Mobile Number</span>
                  <strong className="text-paris-navy">{formValues.mobileNumber}</strong>
                </div>
                <div>
                  <span className="text-xs text-paris-muted block">Email</span>
                  <strong className="text-paris-navy">{formValues.email || 'Not provided'}</strong>
                </div>
                <div>
                  <span className="text-xs text-paris-muted block">Trip Category</span>
                  <strong className="text-paris-navy">{categoryLabel}</strong>
                </div>
                <div className="sm:col-span-2 rounded-xl border border-paris-gold/40 bg-white p-3.5 flex items-center gap-3">
                  {selectedBusObj?.mainImage && (
                    <img
                      src={selectedBusObj.mainImage}
                      alt={selectedBusObj.name}
                      className="h-12 w-16 rounded-lg object-cover shrink-0"
                    />
                  )}
                  <div>
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-paris-gold-dark block">
                      Selected Coach
                    </span>
                    <strong className="text-paris-navy">
                      {selectedBusObj
                        ? `${selectedBusObj.name} (${selectedBusObj.capacity} Seater)`
                        : 'Not selected'}
                    </strong>
                  </div>
                </div>
                <div>
                  <span className="text-xs text-paris-muted block">Pickup Location</span>
                  <strong className="text-paris-navy">{formValues.pickupLocation}</strong>
                </div>
                <div>
                  <span className="text-xs text-paris-muted block">Destination</span>
                  <strong className="text-paris-navy">{formValues.destination}</strong>
                </div>
                <div>
                  <span className="text-xs text-paris-muted block">Journey Dates</span>
                  <strong className="text-paris-navy inline-flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-paris-gold-dark" />
                    {dayjs(formValues.startDate).format('DD MMM YYYY')} –{' '}
                    {dayjs(formValues.returnDate).format('DD MMM YYYY')}
                  </strong>
                </div>
                <div>
                  <span className="text-xs text-paris-muted block">Pickup Time</span>
                  <strong className="text-paris-navy">{formValues.pickupTime}</strong>
                </div>
                {(formValues.additionalNotes || formValues.specialRequirements) && (
                  <div className="sm:col-span-2 border-t border-slate-200 pt-3">
                    <span className="text-xs text-paris-muted block">Notes &amp; Requirements</span>
                    <p className="mt-0.5 text-paris-navy">
                      {[formValues.additionalNotes, formValues.specialRequirements]
                        .filter(Boolean)
                        .join(' | ')}
                    </p>
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-paris-gold/35 bg-paris-gold/10 p-4 text-xs leading-relaxed text-paris-navy">
                <strong>No Online Payment:</strong> Rental charges, advance and payment schedule are
                discussed directly with PARIS HOLIDAYS via WhatsApp or phone call. Your enquiry will
                be saved with status <strong>Pending</strong> until the owner confirms it.
              </div>
            </div>
          )}

          {/* Navigation Controls */}
          <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
            {step > 1 ? (
              <button
                type="button"
                onClick={handleBack}
                className="inline-flex items-center justify-center gap-2 rounded-full border border-slate-200 px-6 py-3 text-sm font-semibold text-paris-navy hover:bg-slate-50"
              >
                <ArrowLeft className="h-4 w-4" />
                Back
              </button>
            ) : (
              <span />
            )}

            {step < 5 ? (
              <button
                type="button"
                onClick={handleNext}
                className="btn-navy w-full sm:w-auto !min-h-[48px] !px-7"
              >
                Continue
                <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex w-full sm:w-auto min-h-[50px] items-center justify-center gap-2 rounded-full bg-emerald-600 px-6 sm:px-7 py-3.5 text-xs sm:text-sm font-semibold text-white shadow-lg transition hover:bg-emerald-500 disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Saving Enquiry...
                  </>
                ) : (
                  <>
                    <MessageCircle className="h-5 w-5" />
                    SUBMIT BOOKING VIA WHATSAPP
                  </>
                )}
              </button>
            )}
          </div>
        </form>
      </section>
    </>
  );
}
