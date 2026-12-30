const prisma = require('../config/db');
const env = require('../config/env');
const AppError = require('../utils/errors');
const {
  bookingRequestSchema,
  trackBookingSchema,
  assignBusSchema,
  statusNoteSchema,
  adminManualBookingSchema,
  rescheduleBookingSchema,
} = require('../validators/schemas');
const { formatISODate, parseISODate, todayISODate } = require('../utils/dateUtils');
const { normalizePhone, formatDisplayPhone } = require('../utils/phoneUtils');
const {
  buildOwnerConfirmationMessage,
  buildCustomerWhatsAppUrl,
  getTripCategoryLabel,
} = require('../utils/whatsapp');
const {
  submitBookingRequest,
  assignAndConfirmBooking,
  createAdminConfirmedBooking,
  updateConfirmedBookingSchedule,
} = require('../services/bookingService');
const { checkRangeAvailability } = require('../services/availabilityService');

function formatRequestForAdmin(reqItem) {
  const confirmationMessage =
    reqItem.status === 'CONFIRMED' && reqItem.booking?.bus
      ? buildOwnerConfirmationMessage({
          bookingReference: reqItem.bookingReference,
          customer: reqItem.customer,
          bus: reqItem.booking.bus,
          bookingRequest: reqItem,
        })
      : null;

  return {
    id: reqItem.id,
    bookingReference: reqItem.bookingReference,
    customer: {
      id: reqItem.customer.id,
      fullName: reqItem.customer.fullName,
      mobileNumber: reqItem.customer.mobileNumber,
      displayMobile: formatDisplayPhone(reqItem.customer.mobileNumber),
      email: reqItem.customer.email,
    },
    pickupLocation: reqItem.pickupLocation,
    destination: reqItem.destination,
    startDate: formatISODate(reqItem.startDate),
    returnDate: formatISODate(reqItem.returnDate),
    pickupTime: reqItem.pickupTime,
    passengerCount: reqItem.passengerCount,
    tripCategory: reqItem.tripCategory,
    tripCategoryLabel: getTripCategoryLabel(reqItem.tripCategory),
    additionalNotes: reqItem.additionalNotes,
    specialRequirements: reqItem.specialRequirements,
    status: reqItem.status,
    ownerNotes: reqItem.ownerNotes,
    rejectionReason: reqItem.rejectionReason,
    whatsappOpenedAt: reqItem.whatsappOpenedAt,
    createdAt: reqItem.createdAt,
    updatedAt: reqItem.updatedAt,
    preferredBus: reqItem.preferredBus
      ? {
          id: reqItem.preferredBus.id,
          code: reqItem.preferredBus.code,
          name: reqItem.preferredBus.name,
          capacity: reqItem.preferredBus.capacity,
          acType: reqItem.preferredBus.acType,
        }
      : null,
    assignedBooking: reqItem.booking
      ? {
          id: reqItem.booking.id,
          status: reqItem.booking.status,
          confirmedAt: reqItem.booking.confirmedAt,
          cancelledAt: reqItem.booking.cancelledAt,
          completedAt: reqItem.booking.completedAt,
          internalNotes: reqItem.booking.internalNotes,
          bus: reqItem.booking.bus
            ? {
                id: reqItem.booking.bus.id,
                code: reqItem.booking.bus.code,
                name: reqItem.booking.bus.name,
                registrationNumber: reqItem.booking.bus.registrationNumber,
                capacity: reqItem.booking.bus.capacity,
                acType: reqItem.booking.bus.acType,
              }
            : null,
        }
      : null,
    whatsappConfirmUrl: confirmationMessage
      ? buildCustomerWhatsAppUrl(reqItem.customer.mobileNumber, confirmationMessage)
      : null,
    confirmationMessage,
  };
}

/** PUBLIC: Submit a new rental enquiry */
async function createBookingRequest(req, res, next) {
  try {
    const validated = bookingRequestSchema.parse(req.body);
    const result = await submitBookingRequest(validated);

    return res.status(201).json({
      success: true,
      message:
        'Your booking enquiry has been saved. Please tap the button below to send the details via WhatsApp for owner confirmation.',
      data: result,
    });
  } catch (err) {
    return next(err);
  }
}

/** PUBLIC: Mark that customer clicked retry/open WhatsApp */
async function markWhatsAppOpened(req, res, next) {
  try {
    const { bookingReference } = req.params;
    const { mobileNumber } = req.body || {};
    if (!bookingReference || !mobileNumber) {
      return res.json({ success: true });
    }
    const normalized = normalizePhone(mobileNumber);
    const request = await prisma.bookingRequest.findUnique({
      where: { bookingReference: bookingReference.trim().toUpperCase() },
      include: { customer: true },
    });
    if (request && normalizePhone(request.customer.mobileNumber) === normalized) {
      await prisma.bookingRequest.update({
        where: { id: request.id },
        data: { whatsappOpenedAt: new Date() },
      });
    }
    return res.json({ success: true });
  } catch (err) {
    return next(err);
  }
}

/** PUBLIC (Verified): Track booking status by Reference + Mobile Number */
async function trackBooking(req, res, next) {
  try {
    const parsed = trackBookingSchema.parse(req.body);
    const ref = parsed.bookingReference.trim().toUpperCase();
    const normalizedMobile = normalizePhone(parsed.mobileNumber);

    const request = await prisma.bookingRequest.findUnique({
      where: { bookingReference: ref },
      include: {
        customer: true,
        preferredBus: {
          select: {
            id: true,
            name: true,
            capacity: true,
            acType: true,
            mainImage: true,
          },
        },
        booking: {
          include: {
            bus: {
              select: {
                name: true,
                capacity: true,
                acType: true,
                mainImage: true,
              },
            },
          },
        },
      },
    });

    // Generic error to prevent reference enumeration
    if (!request || normalizePhone(request.customer.mobileNumber) !== normalizedMobile) {
      throw new AppError(
        'No matching booking was found. Please verify both your Booking Reference and registered Mobile Number.',
        404,
        'BOOKING_NOT_FOUND'
      );
    }

    const isConfirmedOrDone = ['CONFIRMED', 'COMPLETED'].includes(request.status);

    return res.json({
      success: true,
      data: {
        bookingReference: request.bookingReference,
        status: request.status,
        pickupLocation: request.pickupLocation,
        destination: request.destination,
        startDate: formatISODate(request.startDate),
        returnDate: formatISODate(request.returnDate),
        pickupTime: request.pickupTime,
        passengerCount: request.passengerCount,
        tripCategory: request.tripCategory,
        tripCategoryLabel: getTripCategoryLabel(request.tripCategory),
        submittedAt: request.createdAt,
        confirmedAt: isConfirmedOrDone ? request.booking?.confirmedAt || null : null,
        completedAt: request.status === 'COMPLETED' ? request.booking?.completedAt || null : null,
        assignedBus:
          isConfirmedOrDone && request.booking?.bus
            ? {
                name: request.booking.bus.name,
                capacity: request.booking.bus.capacity,
                acType: request.booking.bus.acType,
                mainImage: request.booking.bus.mainImage,
              }
            : null,
        selectedBus: request.preferredBus
          ? {
              name: request.preferredBus.name,
              capacity: request.preferredBus.capacity,
              acType: request.preferredBus.acType,
              mainImage: request.preferredBus.mainImage,
            }
          : null,
        businessWhatsApp: {
          number: env.whatsappBusinessNumber,
          display: '+91 90614 45958',
          url: `https://wa.me/${env.whatsappBusinessNumber}?text=${encodeURIComponent(
            `Hello PARIS HOLIDAYS, I am checking on Booking Reference: ${request.bookingReference}`
          )}`,
        },
      },
    });
  } catch (err) {
    return next(err);
  }
}

/** ADMIN: Dashboard Overview KPIs */
async function getDashboardOverview(req, res, next) {
  try {
    const todayIso = todayISODate();
    const todayObj = parseISODate(todayIso);

    const [
      totalFleet,
      todayAvailability,
      pendingCount,
      confirmedCount,
      upcomingCount,
      completedCount,
      unreadNotifications,
      recentRequests,
    ] = await Promise.all([
      prisma.bus.count(),
      checkRangeAvailability(todayIso, todayIso, null, { includePrivate: true }),
      prisma.bookingRequest.count({ where: { status: 'PENDING' } }),
      prisma.bookingRequest.count({ where: { status: 'CONFIRMED' } }),
      prisma.booking.count({
        where: {
          status: 'CONFIRMED',
          confirmedEndDate: { gte: todayObj },
        },
      }),
      prisma.bookingRequest.count({ where: { status: 'COMPLETED' } }),
      prisma.notification.count({ where: { isRead: false } }),
      prisma.bookingRequest.findMany({
        take: 6,
        orderBy: { createdAt: 'desc' },
        include: {
          customer: true,
          preferredBus: true,
          booking: { include: { bus: true } },
        },
      }),
    ]);

    return res.json({
      success: true,
      data: {
        stats: {
          totalFleet: todayAvailability.totalFleet,
          totalOptions: totalFleet,
          availableToday: todayAvailability.availableCount,
          pendingRequests: pendingCount,
          confirmedBookings: confirmedCount,
          upcomingJourneys: upcomingCount,
          completedTrips: completedCount,
          unreadNotifications,
          totalCapacity: todayAvailability.physicalCoaches
            ? todayAvailability.physicalCoaches.reduce((s, c) => s + c.maxCapacity, 0)
            : todayAvailability.buses.reduce((s, b) => s + b.capacity, 0),
        },
        physicalCoaches: todayAvailability.physicalCoaches || [],
        todayFleetStatus: todayAvailability.buses,
        recentRequests: recentRequests.map(formatRequestForAdmin),
      },
    });
  } catch (err) {
    return next(err);
  }
}

/** ADMIN: List & filter all booking requests */
async function listBookingRequests(req, res, next) {
  try {
    const { status, search, startDate, endDate, page = '1', limit = '25' } = req.query;
    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(100, Math.max(1, Number(limit) || 25));

    const where = {};
    if (status && status !== 'ALL') {
      where.status = status;
    }
    if (startDate && parseISODate(startDate)) {
      where.returnDate = { gte: parseISODate(startDate) };
    }
    if (endDate && parseISODate(endDate)) {
      where.startDate = { lte: parseISODate(endDate) };
    }
    if (search && String(search).trim()) {
      const q = String(search).trim();
      where.OR = [
        { bookingReference: { contains: q } },
        { pickupLocation: { contains: q } },
        { destination: { contains: q } },
        { customer: { fullName: { contains: q } } },
        { customer: { mobileNumber: { contains: q } } },
      ];
    }

    const [total, items] = await Promise.all([
      prisma.bookingRequest.count({ where }),
      prisma.bookingRequest.findMany({
        where,
        skip: (pageNum - 1) * limitNum,
        take: limitNum,
        orderBy: { createdAt: 'desc' },
        include: {
          customer: true,
          preferredBus: true,
          booking: { include: { bus: true } },
        },
      }),
    ]);

    return res.json({
      success: true,
      data: {
        items: items.map(formatRequestForAdmin),
        pagination: {
          total,
          page: pageNum,
          limit: limitNum,
          totalPages: Math.ceil(total / limitNum) || 1,
        },
      },
    });
  } catch (err) {
    return next(err);
  }
}

/** ADMIN: Single booking request detail + all 4 buses availability & eligibility */
async function getBookingDetail(req, res, next) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      throw new AppError('Invalid booking ID.', 400, 'INVALID_ID');
    }

    const request = await prisma.bookingRequest.findUnique({
      where: { id },
      include: {
        customer: true,
        preferredBus: true,
        booking: { include: { bus: true } },
      },
    });

    if (!request) {
      throw new AppError('Booking request not found.', 404, 'BOOKING_NOT_FOUND');
    }

    const fleetEvaluation = await checkRangeAvailability(
      formatISODate(request.startDate),
      formatISODate(request.returnDate),
      request.passengerCount,
      { includePrivate: true }
    );

    return res.json({
      success: true,
      data: {
        booking: formatRequestForAdmin(request),
        fleetEvaluation,
      },
    });
  } catch (err) {
    return next(err);
  }
}

/** ADMIN: Assign eligible bus & confirm booking safely in transaction */
async function assignAndConfirm(req, res, next) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      throw new AppError('Invalid booking ID.', 400, 'INVALID_ID');
    }
    const { busId, internalNotes } = assignBusSchema.parse(req.body);
    const result = await assignAndConfirmBooking(id, busId, req.admin.id, internalNotes || '');

    return res.json({
      success: true,
      message: 'Bus assigned and booking confirmed successfully.',
      data: {
        booking: formatRequestForAdmin(result.bookingRequest),
        confirmationMessage: result.confirmationMessage,
        whatsappConfirmUrl: result.whatsappConfirmUrl,
      },
    });
  } catch (err) {
    return next(err);
  }
}

/** ADMIN: Reject pending booking request */
async function rejectBooking(req, res, next) {
  try {
    const id = Number(req.params.id);
    const { reason, ownerNotes } = statusNoteSchema.parse(req.body || {});

    const existing = await prisma.bookingRequest.findUnique({
      where: { id },
      include: { customer: true },
    });
    if (!existing) throw new AppError('Booking request not found.', 404, 'BOOKING_NOT_FOUND');
    if (existing.status !== 'PENDING') {
      throw new AppError('Only pending enquiries can be rejected.', 400, 'INVALID_STATUS');
    }

    const updated = await prisma.$transaction(async (tx) => {
      const reqUpdated = await tx.bookingRequest.update({
        where: { id },
        data: {
          status: 'REJECTED',
          rejectionReason: reason || null,
          ownerNotes: ownerNotes || existing.ownerNotes,
        },
        include: { customer: true, booking: { include: { bus: true } } },
      });

      await tx.notification.create({
        data: {
          adminId: req.admin.id,
          bookingRequestId: id,
          type: 'BOOKING_REJECTED',
          title: `Rejected: ${existing.bookingReference}`,
          message: `Enquiry from ${existing.customer.fullName} was rejected.`,
        },
      });
      return reqUpdated;
    });

    return res.json({
      success: true,
      message: 'Booking enquiry rejected.',
      data: { booking: formatRequestForAdmin(updated) },
    });
  } catch (err) {
    return next(err);
  }
}

/** ADMIN: Cancel booking (releases assigned bus dates immediately) */
async function cancelBooking(req, res, next) {
  try {
    const id = Number(req.params.id);
    const { reason, ownerNotes } = statusNoteSchema.parse(req.body || {});

    const existing = await prisma.bookingRequest.findUnique({
      where: { id },
      include: { customer: true, booking: true },
    });
    if (!existing) throw new AppError('Booking request not found.', 404, 'BOOKING_NOT_FOUND');
    if (['CANCELLED', 'COMPLETED'].includes(existing.status)) {
      throw new AppError(`Booking is already ${existing.status}.`, 400, 'INVALID_STATUS');
    }

    const updated = await prisma.$transaction(async (tx) => {
      if (existing.booking && existing.booking.status === 'CONFIRMED') {
        await tx.booking.update({
          where: { id: existing.booking.id },
          data: { status: 'CANCELLED', cancelledAt: new Date() },
        });
      }

      const reqUpdated = await tx.bookingRequest.update({
        where: { id },
        data: {
          status: 'CANCELLED',
          rejectionReason: reason || existing.rejectionReason,
          ownerNotes: ownerNotes || existing.ownerNotes,
        },
        include: { customer: true, booking: { include: { bus: true } } },
      });

      await tx.notification.create({
        data: {
          adminId: req.admin.id,
          bookingRequestId: id,
          type: 'BOOKING_CANCELLED',
          title: `Cancelled: ${existing.bookingReference}`,
          message: `Booking for ${existing.customer.fullName} was cancelled and assigned bus dates were released.`,
        },
      });

      return reqUpdated;
    });

    return res.json({
      success: true,
      message: 'Booking cancelled and bus dates released.',
      data: { booking: formatRequestForAdmin(updated) },
    });
  } catch (err) {
    return next(err);
  }
}

/** ADMIN: Mark confirmed booking as Completed */
async function completeBooking(req, res, next) {
  try {
    const id = Number(req.params.id);
    const { ownerNotes } = statusNoteSchema.parse(req.body || {});

    const existing = await prisma.bookingRequest.findUnique({
      where: { id },
      include: { customer: true, booking: true },
    });
    if (!existing) throw new AppError('Booking request not found.', 404, 'BOOKING_NOT_FOUND');
    if (existing.status !== 'CONFIRMED') {
      throw new AppError('Only confirmed bookings can be marked as completed.', 400, 'INVALID_STATUS');
    }

    const updated = await prisma.$transaction(async (tx) => {
      if (existing.booking) {
        await tx.booking.update({
          where: { id: existing.booking.id },
          data: { status: 'COMPLETED', completedAt: new Date() },
        });
      }

      const reqUpdated = await tx.bookingRequest.update({
        where: { id },
        data: {
          status: 'COMPLETED',
          ownerNotes: ownerNotes || existing.ownerNotes,
        },
        include: { customer: true, booking: { include: { bus: true } } },
      });

      await tx.notification.create({
        data: {
          adminId: req.admin.id,
          bookingRequestId: id,
          type: 'BOOKING_COMPLETED',
          title: `Completed: ${existing.bookingReference}`,
          message: `Trip for ${existing.customer.fullName} was marked completed.`,
        },
      });

      return reqUpdated;
    });

    return res.json({
      success: true,
      message: 'Booking marked as completed.',
      data: { booking: formatRequestForAdmin(updated) },
    });
  } catch (err) {
    return next(err);
  }
}

/** ADMIN: List notifications */
async function listNotifications(req, res, next) {
  try {
    const notifications = await prisma.notification.findMany({
      take: 30,
      orderBy: { createdAt: 'desc' },
    });
    return res.json({ success: true, data: { notifications } });
  } catch (err) {
    return next(err);
  }
}

async function markNotificationsRead(req, res, next) {
  try {
    await prisma.notification.updateMany({
      where: { isRead: false },
      data: { isRead: true },
    });
    return res.json({ success: true, message: 'All notifications marked as read.' });
  } catch (err) {
    return next(err);
  }
}

/** ADMIN: Create a confirmed or pending booking directly from Fleet Calendar */
async function createManualBooking(req, res, next) {
  try {
    const parsed = adminManualBookingSchema.parse(req.body);
    const result = await createAdminConfirmedBooking(parsed, req.admin.id);
    const isPending = parsed.status === 'PENDING';
    return res.status(201).json({
      success: true,
      message: isPending
        ? 'Pending booking added to calendar (dates are not blocked yet).'
        : 'Confirmed booking added to calendar and public availability updated.',
      data: {
        booking: formatRequestForAdmin(result.bookingRequest),
        confirmationMessage: result.confirmationMessage,
        whatsappConfirmUrl: result.whatsappConfirmUrl,
      },
    });
  } catch (err) {
    return next(err);
  }
}

/** ADMIN: Edit / reschedule / reassign a confirmed booking from Fleet Calendar */
async function rescheduleBooking(req, res, next) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      throw new AppError('Invalid booking ID.', 400, 'INVALID_ID');
    }
    const parsed = rescheduleBookingSchema.parse(req.body);
    const updated = await updateConfirmedBookingSchedule(id, parsed, req.admin.id);
    return res.json({
      success: true,
      message: 'Booking schedule updated successfully.',
      data: { booking: formatRequestForAdmin(updated) },
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  createBookingRequest,
  markWhatsAppOpened,
  trackBooking,
  getDashboardOverview,
  listBookingRequests,
  getBookingDetail,
  assignAndConfirm,
  createManualBooking,
  rescheduleBooking,
  rejectBooking,
  cancelBooking,
  completeBooking,
  listNotifications,
  markNotificationsRead,
};
