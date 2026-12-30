const { z } = require('zod');
const { DATE_RE, parseISODate, todayISODate } = require('../utils/dateUtils');
const { isValidMobile } = require('../utils/phoneUtils');

const dateStringSchema = z
  .string()
  .trim()
  .regex(DATE_RE, 'Date must be in YYYY-MM-DD format')
  .refine((val) => parseISODate(val) !== null, 'Invalid calendar date');

const TRIP_CATEGORIES = [
  'COLLEGE_TOUR',
  'SCHOOL_TRIP',
  'FAMILY_TRIP',
  'CORPORATE_TRAVEL',
  'WEDDING',
  'PILGRIMAGE',
  'TOURISM',
  'OTHER',
];

const AC_TYPES = ['AC', 'NON_AC', 'BOTH'];

const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

const bookingRequestSchema = z
  .object({
    fullName: z.string().trim().min(2, 'Full name is required').max(140),
    mobileNumber: z
      .string()
      .trim()
      .refine((v) => isValidMobile(v), 'Please enter a valid mobile number (10 digits)'),
    email: z
      .string()
      .trim()
      .email('Please enter a valid email address')
      .max(191)
      .optional()
      .or(z.literal('')),
    pickupLocation: z.string().trim().min(2, 'Pickup location is required').max(255),
    destination: z.string().trim().min(2, 'Destination is required').max(255),
    startDate: dateStringSchema,
    returnDate: dateStringSchema,
    pickupTime: z.string().trim().min(2, 'Pickup time is required').max(20),
    busId: z.coerce.number().int().positive('Please select a coach for your journey'),
    passengerCount: z.coerce
      .number()
      .int('Passenger count must be a whole number')
      .min(1)
      .max(500)
      .optional(),
    tripCategory: z.enum(TRIP_CATEGORIES, {
      errorMap: () => ({ message: 'Please select a valid trip category' }),
    }),
    additionalNotes: z.string().trim().max(1500).optional().or(z.literal('')),
    specialRequirements: z.string().trim().max(1500).optional().or(z.literal('')),
  })
  .superRefine((data, ctx) => {
    const today = todayISODate();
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
        message: 'Return date must be on or after the journey start date',
      });
    }
  });

const trackBookingSchema = z.object({
  bookingReference: z.string().trim().min(5, 'Booking reference is required').max(40),
  mobileNumber: z
    .string()
    .trim()
    .refine((v) => isValidMobile(v), 'Please enter the registered mobile number'),
});

const busUpdateSchema = z
  .object({
    name: z.string().trim().min(2).max(140).optional(),
    registrationNumber: z.string().trim().min(3).max(40).optional(),
    capacity: z.coerce.number().int().min(10).max(80).optional(),
    acType: z.enum(AC_TYPES).optional(),
    shortDescription: z.string().trim().min(5).max(255).optional(),
    description: z.string().trim().min(10).max(5000).optional(),
    facilities: z.array(z.string().trim().min(1).max(120)).max(25).optional(),
    mainImage: z.string().trim().max(500).optional(),
    galleryImages: z.array(z.string().trim().max(500)).max(15).optional(),
    isActive: z.boolean().optional(),
    isManuallyUnavailable: z.boolean().optional(),
    unavailableReason: z.string().trim().max(255).nullable().optional(),
    unavailableFrom: dateStringSchema.nullable().optional().or(z.literal('')),
    unavailableUntil: dateStringSchema.nullable().optional().or(z.literal('')),
  })
  .superRefine((data, ctx) => {
    if (
      data.unavailableFrom &&
      data.unavailableUntil &&
      data.unavailableUntil < data.unavailableFrom
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['unavailableUntil'],
        message: 'Unavailable end date must be on or after start date',
      });
    }
  });

const maintenanceCreateSchema = z
  .object({
    busId: z.coerce.number().int().positive('Please select a valid bus'),
    startDate: dateStringSchema,
    endDate: dateStringSchema,
    reason: z.string().trim().min(2, 'Maintenance reason is required').max(255),
    notes: z.string().trim().max(2000).optional().or(z.literal('')),
  })
  .superRefine((data, ctx) => {
    if (data.endDate < data.startDate) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['endDate'],
        message: 'End date must be on or after start date',
      });
    }
  });

const maintenanceUpdateSchema = z
  .object({
    busId: z.coerce.number().int().positive().optional(),
    startDate: dateStringSchema.optional(),
    endDate: dateStringSchema.optional(),
    reason: z.string().trim().min(2).max(255).optional(),
    notes: z.string().trim().max(2000).nullable().optional().or(z.literal('')),
  })
  .superRefine((data, ctx) => {
    if (data.startDate && data.endDate && data.endDate < data.startDate) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['endDate'],
        message: 'End date must be on or after start date',
      });
    }
  });

const assignBusSchema = z.object({
  busId: z.coerce.number().int().positive('Please select a valid bus'),
  internalNotes: z.string().trim().max(2000).optional().or(z.literal('')),
});

const statusNoteSchema = z.object({
  reason: z.string().trim().max(1000).optional().or(z.literal('')),
  ownerNotes: z.string().trim().max(2000).optional().or(z.literal('')),
});

const adminManualBookingSchema = z
  .object({
    status: z.enum(['CONFIRMED', 'PENDING']).default('CONFIRMED'),
    busId: z.coerce.number().int().positive('Please select a valid coach').optional().nullable(),
    fullName: z.string().trim().min(2, 'Customer name is required').max(140),
    mobileNumber: z
      .string()
      .trim()
      .refine((v) => isValidMobile(v), 'Please enter a valid mobile number (10 digits)'),
    email: z
      .string()
      .trim()
      .email('Please enter a valid email address')
      .max(191)
      .optional()
      .or(z.literal('')),
    pickupLocation: z.string().trim().min(2, 'Pickup location is required').max(255),
    destination: z.string().trim().min(2, 'Destination is required').max(255),
    startDate: dateStringSchema,
    returnDate: dateStringSchema,
    pickupTime: z.string().trim().min(2, 'Pickup time is required').max(20),
    passengerCount: z.coerce.number().int().min(1).max(80),
    tripCategory: z.enum(TRIP_CATEGORIES).default('TOURISM'),
    internalNotes: z.string().trim().max(2000).optional().or(z.literal('')),
  })
  .superRefine((data, ctx) => {
    if (data.returnDate < data.startDate) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['returnDate'],
        message: 'Return date must be on or after the start date',
      });
    }
    if (data.status === 'CONFIRMED' && !data.busId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['busId'],
        message: 'Please select a coach for a confirmed booking',
      });
    }
  });

const rescheduleBookingSchema = z
  .object({
    busId: z.coerce.number().int().positive().optional(),
    startDate: dateStringSchema.optional(),
    returnDate: dateStringSchema.optional(),
    pickupLocation: z.string().trim().min(2).max(255).optional(),
    destination: z.string().trim().min(2).max(255).optional(),
    pickupTime: z.string().trim().min(2).max(20).optional(),
    passengerCount: z.coerce.number().int().min(1).max(80).optional(),
    internalNotes: z.string().trim().max(2000).optional().or(z.literal('')),
  })
  .superRefine((data, ctx) => {
    if (data.startDate && data.returnDate && data.returnDate < data.startDate) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['returnDate'],
        message: 'Return date must be on or after the start date',
      });
    }
  });

module.exports = {
  TRIP_CATEGORIES,
  AC_TYPES,
  dateStringSchema,
  loginSchema,
  bookingRequestSchema,
  trackBookingSchema,
  busUpdateSchema,
  maintenanceCreateSchema,
  maintenanceUpdateSchema,
  assignBusSchema,
  statusNoteSchema,
  adminManualBookingSchema,
  rescheduleBookingSchema,
};
