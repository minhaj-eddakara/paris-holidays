const prisma = require('../config/db');
const AppError = require('../utils/errors');
const { parseISODate, formatISODate, todayISODate, monthBounds } = require('../utils/dateUtils');
const {
  getMonthlyAvailability,
  checkRangeAvailability,
  checkIndividualBusAvailability,
} = require('../services/availabilityService');

async function getFleetMonthlyAvailability(req, res, next) {
  try {
    const now = todayISODate();
    const year = Number(req.query.year) || Number(now.slice(0, 4));
    const month = Number(req.query.month) || Number(now.slice(5, 7));

    if (!Number.isInteger(year) || year < 2020 || year > 2050) {
      throw new AppError('Invalid year parameter.', 400, 'INVALID_YEAR');
    }
    if (!Number.isInteger(month) || month < 1 || month > 12) {
      throw new AppError('Month must be between 1 and 12.', 400, 'INVALID_MONTH');
    }

    const result = await getMonthlyAvailability(year, month);
    res.set('Cache-Control', 'no-store');
    return res.json({ success: true, data: result });
  } catch (err) {
    return next(err);
  }
}

async function checkDateRange(req, res, next) {
  try {
    const { startDate, endDate, passengers } = req.query;
    const startObj = parseISODate(startDate);
    const endObj = parseISODate(endDate);

    if (!startObj || !endObj) {
      throw new AppError('Both startDate and endDate (YYYY-MM-DD) are required.', 400, 'INVALID_DATES');
    }
    const startIso = formatISODate(startObj);
    const endIso = formatISODate(endObj);

    if (endIso < startIso) {
      throw new AppError('Return date must be on or after the journey start date.', 400, 'INVALID_RANGE');
    }

    let passengerCount = null;
    if (passengers !== undefined && passengers !== '') {
      passengerCount = Number(passengers);
      if (!Number.isInteger(passengerCount) || passengerCount < 1 || passengerCount > 500) {
        throw new AppError('Passenger count must be a valid positive number.', 400, 'INVALID_PASSENGERS');
      }
    }

    const result = await checkRangeAvailability(startIso, endIso, passengerCount, {
      includePrivate: false,
    });

    res.set('Cache-Control', 'no-store');
    return res.json({ success: true, data: result });
  } catch (err) {
    return next(err);
  }
}

async function getBusAvailability(req, res, next) {
  try {
    const busId = Number(req.params.busId);
    if (!Number.isInteger(busId) || busId <= 0) {
      throw new AppError('Invalid bus ID.', 400, 'INVALID_BUS_ID');
    }

    const now = todayISODate();
    let startIso;
    let endIso;

    if (req.query.startDate && req.query.endDate) {
      const s = parseISODate(req.query.startDate);
      const e = parseISODate(req.query.endDate);
      if (!s || !e || formatISODate(e) < formatISODate(s)) {
        throw new AppError('Invalid date range.', 400, 'INVALID_RANGE');
      }
      startIso = formatISODate(s);
      endIso = formatISODate(e);
    } else {
      const year = Number(req.query.year) || Number(now.slice(0, 4));
      const month = Number(req.query.month) || Number(now.slice(5, 7));
      const bounds = monthBounds(year, month);
      startIso = bounds.startIso;
      endIso = bounds.endIso;
    }

    const result = await checkIndividualBusAvailability(busId, startIso, endIso);
    if (!result) {
      throw new AppError('Bus not found.', 404, 'BUS_NOT_FOUND');
    }

    return res.json({ success: true, data: result });
  } catch (err) {
    return next(err);
  }
}

/**
 * Admin-only fleet schedule feed for FullCalendar (bookings, pending requests, maintenance).
 */
async function getAdminCalendarFeed(req, res, next) {
  try {
    const now = todayISODate();
    const year = Number(req.query.year) || Number(now.slice(0, 4));
    const month = Number(req.query.month) || Number(now.slice(5, 7));
    const defaultBounds = monthBounds(year, month);

    const startObj = req.query.startDate ? parseISODate(req.query.startDate) : defaultBounds.startDate;
    const endObj = req.query.endDate ? parseISODate(req.query.endDate) : defaultBounds.endDate;

    if (!startObj || !endObj) {
      throw new AppError('Invalid calendar date bounds.', 400, 'INVALID_DATES');
    }

    const busFilterId = req.query.busId ? Number(req.query.busId) : null;

    const [buses, confirmedBookings, pendingRequests, maintenance] = await Promise.all([
      prisma.bus.findMany({
        orderBy: { displayOrder: 'asc' },
        select: {
          id: true,
          code: true,
          name: true,
          capacity: true,
          acType: true,
          isActive: true,
          isManuallyUnavailable: true,
          unavailableReason: true,
          unavailableFrom: true,
          unavailableUntil: true,
        },
      }),
      prisma.booking.findMany({
        where: {
          ...(busFilterId ? { busId: busFilterId } : {}),
          status: { in: ['CONFIRMED', 'COMPLETED'] },
          confirmedStartDate: { lte: endObj },
          confirmedEndDate: { gte: startObj },
        },
        include: {
          bus: { select: { id: true, code: true, name: true, capacity: true } },
          bookingRequest: {
            include: { customer: { select: { fullName: true, mobileNumber: true } } },
          },
        },
      }),
      prisma.bookingRequest.findMany({
        where: {
          status: 'PENDING',
          startDate: { lte: endObj },
          returnDate: { gte: startObj },
        },
        include: { customer: { select: { fullName: true, mobileNumber: true } } },
      }),
      prisma.maintenance.findMany({
        where: {
          ...(busFilterId ? { busId: busFilterId } : {}),
          startDate: { lte: endObj },
          endDate: { gte: startObj },
        },
        include: { bus: { select: { id: true, code: true, name: true } } },
      }),
    ]);

    return res.json({
      success: true,
      data: {
        buses: buses.map((b) => ({
          ...b,
          unavailableFrom: formatISODate(b.unavailableFrom),
          unavailableUntil: formatISODate(b.unavailableUntil),
        })),
        confirmedBookings: confirmedBookings.map((b) => ({
          id: b.id,
          bookingRequestId: b.bookingRequestId,
          bookingReference: b.bookingRequest.bookingReference,
          busId: b.busId,
          busCode: b.bus.code,
          busName: b.bus.name,
          capacity: b.bus.capacity,
          customerName: b.bookingRequest.customer.fullName,
          mobileNumber: b.bookingRequest.customer.mobileNumber,
          pickupLocation: b.bookingRequest.pickupLocation,
          destination: b.bookingRequest.destination,
          passengerCount: b.bookingRequest.passengerCount,
          startDate: formatISODate(b.confirmedStartDate),
          endDate: formatISODate(b.confirmedEndDate),
          status: b.status,
        })),
        pendingRequests: pendingRequests.map((p) => ({
          id: p.id,
          bookingReference: p.bookingReference,
          customerName: p.customer.fullName,
          mobileNumber: p.customer.mobileNumber,
          pickupLocation: p.pickupLocation,
          destination: p.destination,
          passengerCount: p.passengerCount,
          startDate: formatISODate(p.startDate),
          endDate: formatISODate(p.returnDate),
          status: p.status,
        })),
        maintenance: maintenance.map((m) => ({
          id: m.id,
          busId: m.busId,
          busCode: m.bus.code,
          busName: m.bus.name,
          startDate: formatISODate(m.startDate),
          endDate: formatISODate(m.endDate),
          reason: m.reason,
          notes: m.notes,
        })),
      },
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getFleetMonthlyAvailability,
  checkDateRange,
  getBusAvailability,
  getAdminCalendarFeed,
};
