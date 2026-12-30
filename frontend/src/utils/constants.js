export const BUSINESS = {
  name: 'PARIS HOLIDAYS',
  tagline: 'Travel in Grand Style with PARIS',
  description: 'Safe, Comfortable & Luxury Tourist Bus Services – AC & Non-AC Trips.',
  fleetDescription: '30, 34, 40 & 49 Seater Luxury Tourist Coaches.',
  secondaryStatement: 'YOUR JOURNEY. OUR COMMITMENT.',
  location: 'Nilambur, Malappuram, Kerala, India',
  shortLocation: 'Serving from Nilambur, Kerala.',
  whatsappDisplay: '+91 90614 45958',
  whatsappNumber: '919061445958',
  secondaryPhoneDisplay: '+91 70128 53623',
  secondaryPhoneNumber: '917012853623',
  totalBuses: 2,
  totalCapacity: 89,
  maxBusCapacity: 49,
};

export function getWhatsAppLink(message = '') {
  const base = `https://wa.me/${BUSINESS.whatsappNumber}`;
  if (!message) return base;
  return `${base}?text=${encodeURIComponent(message)}`;
}

export const TRIP_CATEGORIES = [
  { value: 'COLLEGE_TOUR', label: 'College Tour' },
  { value: 'SCHOOL_TRIP', label: 'School Trip' },
  { value: 'FAMILY_TRIP', label: 'Family Trip' },
  { value: 'CORPORATE_TRAVEL', label: 'Corporate Travel' },
  { value: 'WEDDING', label: 'Wedding' },
  { value: 'PILGRIMAGE', label: 'Pilgrimage' },
  { value: 'TOURISM', label: 'Tourism' },
  { value: 'OTHER', label: 'Other' },
];

export const AC_LABELS = {
  AC: 'AC Coach',
  NON_AC: 'Non-AC Coach',
  BOTH: 'AC / Non-AC Options',
};

export const SERVICES = [
  {
    key: 'educational',
    title: 'Educational Tours',
    description: 'Coordinated private coaches for multi-day academic study tours and campus excursions.',
  },
  {
    key: 'college',
    title: 'College Trips',
    description: 'Comfortable group travel from Nilambur & Malappuram to hill stations, beaches and cities.',
  },
  {
    key: 'school',
    title: 'School Excursions',
    description: 'Safe, dependable group transportation planned carefully for student outings and picnics.',
  },
  {
    key: 'family',
    title: 'Family Tours',
    description: 'Travel together in one private coach for reunions, vacations and weekend getaways.',
  },
  {
    key: 'corporate',
    title: 'Corporate Travel',
    description: 'Punctual group transport for team offsites, conferences and company celebrations.',
  },
  {
    key: 'wedding',
    title: 'Wedding Transportation',
    description: 'Dedicated coach coordination to move wedding guests comfortably between venues.',
  },
  {
    key: 'pilgrimage',
    title: 'Pilgrimage Trips',
    description: 'Relaxed private coach journeys for temple visits, church trips and spiritual retreats.',
  },
  {
    key: 'tourism',
    title: 'Group Tourism',
    description: 'Customized South India itineraries with flexible pickup points and return schedules.',
  },
  {
    key: 'events',
    title: 'Special Event Transportation',
    description: 'Reliable private bus hire for festivals, cultural programs and community events.',
  },
];

export const WHY_CHOOSE = [
  {
    title: 'Multiple Bus Capacity Options',
    description: 'Four dedicated coaches in 30, 34, 40 and 49 seater capacities to match your group size.',
  },
  {
    title: 'AC & Non-AC Travel Options',
    description: 'Choose the travel comfort suited to your itinerary and budget when enquiring with us.',
  },
  {
    title: 'Comfortable Group Transportation',
    description: 'Rent the entire private vehicle exclusively for your group — never shared with strangers.',
  },
  {
    title: 'Simple WhatsApp Booking',
    description: 'Submit your journey details online and continue directly with the owner on WhatsApp.',
  },
  {
    title: 'Personalized Booking Assistance',
    description: 'Every route, timing and rental arrangement is coordinated directly with our team.',
  },
  {
    title: 'Owner-Managed Fleet Coordination',
    description: 'The owner reviews every request personally and assigns the best-fit available coach.',
  },
];

export const BOOKING_STEPS = [
  {
    step: '01',
    title: 'Choose Journey Dates',
    description: 'Explore our live fleet availability calendar for your preferred start and return dates.',
  },
  {
    step: '02',
    title: 'Select Bus & Details',
    description: 'Choose your preferred coach and share pickup, destination and trip category.',
  },
  {
    step: '03',
    title: 'Connect Through WhatsApp',
    description: 'Send your pre-filled enquiry reference directly to +91 90614 45958 on WhatsApp.',
  },
  {
    step: '04',
    title: 'Receive Owner Confirmation',
    description: 'The owner confirms availability, finalizes arrangements and assigns your coach.',
  },
];

export const AVAILABILITY_LEGEND = [
  { key: 'available', label: 'Available', dotClass: 'bg-emerald-500', bgClass: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  { key: 'limited', label: 'Limited Availability', dotClass: 'bg-amber-500', bgClass: 'bg-amber-50 text-amber-800 border-amber-200' },
  { key: 'booked', label: 'Fully Booked', dotClass: 'bg-rose-500', bgClass: 'bg-rose-50 text-rose-800 border-rose-200' },
  { key: 'maintenance', label: 'Maintenance / Unavailable', dotClass: 'bg-slate-400', bgClass: 'bg-slate-100 text-slate-700 border-slate-200' },
];
