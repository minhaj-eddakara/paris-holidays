require('dotenv').config();
const bcrypt = require('bcryptjs');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

// PARIS HOLIDAYS physically operates 2 tourist coaches:
//   - COACH_A: One convertible coach bookable in 3 configurations (30, 34, or 40 seats)
//   - COACH_B: One dedicated 49-seater coach
// Booking any one of BUS-01 (30), BUS-02 (34), or BUS-03 (40) automatically blocks
// all three configurations for those dates.
const FLEET_DATA = [
  {
    code: 'BUS-01',
    vehicleGroup: 'COACH_A',
    name: 'Paris Classic 30',
    slug: 'paris-classic-30',
    registrationNumber: 'DEMO-KL-01-30',
    capacity: 30,
    acType: 'BOTH',
    shortDescription:
      'Compact 30-seater private tourist coach ideal for family tours, pilgrimage trips and small group journeys.',
    description:
      'Editable demonstration profile for the 30-seater coach in the PARIS HOLIDAYS fleet. Well suited for hill-station itineraries around Nilambur, Wayanad, Ooty and Munnar as well as intimate wedding shuttles and small group outings. Please verify actual vehicle specifications and AC/Non-AC options with the owner during WhatsApp enquiry.',
    facilities: [
      'Pushback Seating (Editable Demo)',
      'AC / Non-AC Configurable (Confirm on Enquiry)',
      'Music System (Editable Demo)',
      'Luggage Storage (Editable Demo)',
      'First Aid Kit (Editable Demo)',
    ],
    mainImage: '/images/hero-coach.jpg',
    galleryImages: ['/images/hero-coach.jpg', '/images/coach-interior.jpg'],
    isActive: true,
    isManuallyUnavailable: false,
    displayOrder: 1,
  },
  {
    code: 'BUS-02',
    vehicleGroup: 'COACH_A',
    name: 'Paris Executive 34',
    slug: 'paris-executive-34',
    registrationNumber: 'DEMO-KL-02-34',
    capacity: 34,
    acType: 'BOTH',
    shortDescription:
      'Balanced 34-seater luxury tourist coach crafted for corporate outings, family retreats and mid-size group travel.',
    description:
      'Editable demonstration profile for the 34-seater coach in the PARIS HOLIDAYS fleet. A versatile choice for groups needing extra seating comfort without stepping up to a full-size coach. Ideal for multi-day Kerala tours, wedding guest transfers and college department trips. Actual onboard facilities can be updated anytime from the Owner Admin Dashboard.',
    facilities: [
      'Reclining Pushback Seats (Editable Demo)',
      'AC / Non-AC Configurable (Confirm on Enquiry)',
      'Audio & PA System (Editable Demo)',
      'Underbody Luggage Bay (Editable Demo)',
      'Curtained Panoramic Windows (Editable Demo)',
    ],
    mainImage: '/images/coach-interior.jpg',
    galleryImages: ['/images/coach-interior.jpg', '/images/hero-coach.jpg'],
    isActive: true,
    isManuallyUnavailable: false,
    displayOrder: 2,
  },
  {
    code: 'BUS-03',
    vehicleGroup: 'COACH_A',
    name: 'Paris Grand 40',
    slug: 'paris-grand-40',
    registrationNumber: 'DEMO-KL-03-40',
    capacity: 40,
    acType: 'BOTH',
    shortDescription:
      'Spacious 40-seater tourist coach tailored for school excursions, college tours and large family celebrations.',
    description:
      'Editable demonstration profile for the 40-seater coach in the PARIS HOLIDAYS fleet. Designed for larger student groups, pilgrimage tours and multi-day sightseeing routes across South India. The owner manages final coach assignment after verifying passenger count and trip dates. All listed features are demonstration placeholders.',
    facilities: [
      'Wide Pushback Seating (Editable Demo)',
      'AC / Non-AC Configurable (Confirm on Enquiry)',
      'Microphone & Audio Setup (Editable Demo)',
      'Ample Luggage Compartment (Editable Demo)',
      'Reading Lights (Editable Demo)',
    ],
    mainImage: '/images/hero-coach.jpg',
    galleryImages: ['/images/hero-coach.jpg', '/images/coach-interior.jpg'],
    isActive: true,
    isManuallyUnavailable: false,
    displayOrder: 3,
  },
  {
    code: 'BUS-04',
    vehicleGroup: 'COACH_B',
    name: 'Paris Royal 49',
    slug: 'paris-royal-49',
    registrationNumber: 'DEMO-KL-04-49',
    capacity: 49,
    acType: 'BOTH',
    shortDescription:
      'Flagship 49-seater luxury tourist coach offering maximum single-vehicle capacity for grand group journeys.',
    description:
      'Editable demonstration profile for the 49-seater flagship coach in the PARIS HOLIDAYS fleet. Built to carry up to 49 passengers together in one vehicle for educational tours, corporate conferences, wedding convoys and long-distance group expeditions. All specifications and facilities shown here are editable demonstration values.',
    facilities: [
      'Executive Reclining Seats (Editable Demo)',
      'AC / Non-AC Configurable (Confirm on Enquiry)',
      'Entertainment System (Editable Demo)',
      'Large Under-Floor Luggage Bay (Editable Demo)',
      'Emergency Exit & First Aid (Editable Demo)',
    ],
    mainImage: '/images/coach-interior.jpg',
    galleryImages: ['/images/coach-interior.jpg', '/images/hero-coach.jpg'],
    isActive: true,
    isManuallyUnavailable: false,
    displayOrder: 4,
  },
];

async function main() {
  console.log('Seeding PARIS HOLIDAYS database...');

  const adminEmail = process.env.SEED_ADMIN_EMAIL || 'owner@parisholidays.example';
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'ChangeMe@Paris2026';
  const adminName = process.env.SEED_ADMIN_NAME || 'Paris Holidays Owner';

  const existingAdmin = await prisma.admin.findUnique({ where: { email: adminEmail } });
  if (!existingAdmin) {
    const passwordHash = await bcrypt.hash(adminPassword, 12);
    await prisma.admin.create({
      data: {
        name: adminName,
        email: adminEmail,
        passwordHash,
        role: 'OWNER',
        isActive: true,
      },
    });
    console.log(`Created owner admin account: ${adminEmail}`);
  } else {
    console.log(`Owner admin account already exists: ${adminEmail}`);
  }

  // Upsert strictly the 4 fleet buses
  for (const bus of FLEET_DATA) {
    await prisma.bus.upsert({
      where: { code: bus.code },
      update: {}, // preserve owner edits on re-seed
      create: bus,
    });
    console.log(`Ensured fleet record: ${bus.code} (${bus.capacity} seater)`);
  }

  const busCount = await prisma.bus.count();
  const distinctGroups = await prisma.bus.findMany({
    distinct: ['vehicleGroup'],
    select: { vehicleGroup: true },
  });
  console.log(
    `Total seating options in DB: ${busCount} | Physical coaches: ${distinctGroups.length} (30/34/40 shared + 49)`
  );
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
