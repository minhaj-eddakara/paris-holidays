const prisma = require('../config/db');
const AppError = require('../utils/errors');
const { parseISODate, formatISODate } = require('../utils/dateUtils');
const { normalizePhone } = require('../utils/phoneUtils');
const { generateBookingReference } = require('../utils/bookingRef');
const {
  buildCustomerEnquiryMessage,
  buildOwnerConfirmationMessage,
  buildBusinessWhatsAppUrl,
  buildCustomerWhatsAppUrl,
} = require('../utils/whatsapp');
const { checkRangeAvailability, isManuallyUnavailableForRange } = require('./availabilityService');

/**
 * Generates a unique booking reference with collision retry.
 */
async function createUniqueReference(tx) {
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const ref = generateBookingReference();
    const existing = await tx.bookingRequest.findUnique({ where: { bookingReference: ref } });
    if (!existing) return ref;
  }
  throw new AppError('Could not generate a unique booking reference. Please retry.', 500, 'REF_GEN_FAILED');
}

/**
 * Submits a customer private bus rental enquiry with the customer's selected coach.
 * Validates availability of the selected coach (and any shared physical coach modes)
 * across the ENTIRE date range without blocking dates until owner confirmation.
 */
async function submitBookingRequest(payload) {
  const startIso = payload.startDate;
  const endIso = payload.returnDate;

  const selectedBus = await prisma.bus.findUnique({ where: { id: payload.busId } });
  if (!selectedBus) {
    throw new AppError('Selected coach was not found. Please pick a valid coach.', 404, 'BUS_NOT_FOUND');
  }

  const passengerCount = payload.passengerCount || selectedBus.capacity;

  // Check real-time availability across the entire date range (respects shared 30/34/40 group)
  const availability = await checkRangeAvailability(startIso, endIso, null, { includePrivate: false });
  const evaluatedSelected = availability.buses.find((b) => b.busId === selectedBus.id);

  if (!evaluatedSelected || !evaluatedSelected.isAvailable) {
    const reasonText = evaluatedSelected?.reasons?.length
      ? ` (${evaluatedSelected.reasons[0]})`
      : '';
    throw new AppError(
      `${selectedBus.name} (${selectedBus.capacity} Seater) is not available for all dates from ${startIso} to ${endIso}${reasonText}. Please choose another coach or check alternate dates.`,
      409,
      'SELECTED_BUS_UNAVAILABLE',
      {
        busId: selectedBus.id,
        startDate: startIso,
        endDate: endIso,
      }
    );
  }

  const normalizedMobile = normalizePhone(payload.mobileNumber);

  const result = await prisma.$transaction(async (tx) => {
    let customer = await tx.customer.findFirst({
      where: { mobileNumber: normalizedMobile },
    });

    if (!customer) {
      customer = await tx.customer.create({
        data: {
          fullName: payload.fullName,
          mobileNumber: normalizedMobile,
          email: payload.email || null,
        },
      });
    } else {
      customer = await tx.customer.update({
        where: { id: customer.id },
        data: {
          fullName: payload.fullName,
          email: payload.email || customer.email,
        },
      });
    }

    const bookingReference = await createUniqueReference(tx);

    const request = await tx.bookingRequest.create({
      data: {
        bookingReference,
        customerId: customer.id,
        preferredBusId: selectedBus.id,
        pickupLocation: payload.pickupLocation,
        destination: payload.destination,
        startDate: parseISODate(startIso),
        returnDate: parseISODate(endIso),
        pickupTime: payload.pickupTime,
        passengerCount,
        tripCategory: payload.tripCategory,
        additionalNotes: payload.additionalNotes || null,
        specialRequirements: payload.specialRequirements || null,
        status: 'PENDING',
      },
      include: { customer: true, preferredBus: true },
    });

    await tx.notification.create({
      data: {
        bookingRequestId: request.id,
        type: 'NEW_ENQUIRY',
        title: `New Enquiry: ${bookingReference}`,
        message: `${customer.fullName} requested ${selectedBus.name} (${selectedBus.capacity} Seater) — ${payload.pickupLocation} → ${payload.destination}, ${startIso} to ${endIso}.`,
      },
    });

    return { request, customer };
  });

  const whatsappMessage = buildCustomerEnquiryMessage(result.request, result.customer, selectedBus);
  const whatsappUrl = buildBusinessWhatsAppUrl(whatsappMessage);

  return {
    bookingReference: result.request.bookingReference,
    status: result.request.status,
    selectedBus: {
      id: selectedBus.id,
      code: selectedBus.code,
      name: selectedBus.name,
      capacity: selectedBus.capacity,
      acType: selectedBus.acType,
    },
    pickupLocation: result.request.pickupLocation,
    destination: result.request.destination,
    startDate: formatISODate(result.request.startDate),
    returnDate: formatISODate(result.request.returnDate),
    pickupTime: result.request.pickupTime,
    passengerCount: result.request.passengerCount,
    tripCategory: result.request.tripCategory,
    whatsappMessage,
    whatsappUrl,
  };
}

/**
 * Assigns a bus and confirms a booking inside a strict Serializable database transaction
 * to guarantee zero double-bookings, capacity violations, or maintenance conflicts.
 */
async function assignAndConfirmBooking(bookingRequestId, busId, adminId, internalNotes = '') {
  const result = await prisma.$transaction(
    async (tx) => {
      const bookingRequest = await tx.bookingRequest.findUnique({
        where: { id: bookingRequestId },
        include: { customer: true, booking: true },
      });

      if (!bookingRequest) {
        throw new AppError('Booking request not found.', 404, 'BOOKING_NOT_FOUND');
      }

      if (bookingRequest.status === 'CONFIRMED') {
        throw new AppError('This booking is already confirmed.', 409, 'ALREADY_CONFIRMED');
      }

      if (['REJECTED', 'CANCELLED', 'COMPLETED'].includes(bookingRequest.status)) {
        throw new AppError(
          `Cannot confirm a booking with status ${bookingRequest.status}.`,
          400,
          'INVALID_STATUS_TRANSITION'
        );
      }

      const bus = await tx.bus.findUnique({ where: { id: busId } });
      if (!bus) {
        throw new AppError('Selected bus not found.', 404, 'BUS_NOT_FOUND');
      }

      const groupBuses = await tx.bus.findMany({ where: { vehicleGroup: bus.vehicleGroup } });
      const groupIds = groupBuses.map((b) => b.id);

      if (groupBuses.some((gb) => !gb.isActive)) {
        throw new AppError(`${bus.name} (physical coach) is currently inactive and cannot be assigned.`, 409, 'BUS_INACTIVE');
      }

      if (bus.capacity < bookingRequest.passengerCount) {
        throw new AppError(
          `${bus.name} (${bus.capacity} seats) does not have sufficient capacity for ${bookingRequest.passengerCount} passengers.`,
          400,
          'INSUFFICIENT_CAPACITY'
        );
      }

      const startIso = formatISODate(bookingRequest.startDate);
      const endIso = formatISODate(bookingRequest.returnDate);

      if (groupBuses.some((gb) => isManuallyUnavailableForRange(gb, startIso, endIso))) {
        throw new AppError(
          `${bus.name} (same physical coach) is marked manually unavailable for the requested dates.`,
          409,
          'BUS_UNAVAILABLE'
        );
      }

      // Check overlapping confirmed bookings across ALL configurations of the same physical coach
      const overlappingBooking = await tx.booking.findFirst({
        where: {
          busId: { in: groupIds },
          status: 'CONFIRMED',
          confirmedStartDate: { lte: bookingRequest.returnDate },
          confirmedEndDate: { gte: bookingRequest.startDate },
        },
        include: {
          bus: { select: { name: true, capacity: true } },
          bookingRequest: { select: { bookingReference: true } },
        },
      });

      if (overlappingBooking) {
        throw new AppError(
          `This physical coach already has a confirmed booking (${overlappingBooking.bookingRequest.bookingReference} as ${overlappingBooking.bus.capacity} Seater) overlapping ${startIso} to ${endIso}.`,
          409,
          'BOOKING_CONFLICT'
        );
      }

      // Check overlapping maintenance across ALL configurations of the same physical coach
      const overlappingMaintenance = await tx.maintenance.findFirst({
        where: {
          busId: { in: groupIds },
          startDate: { lte: bookingRequest.returnDate },
          endDate: { gte: bookingRequest.startDate },
        },
      });

      if (overlappingMaintenance) {
        throw new AppError(
          `${bus.name} is scheduled for maintenance (${overlappingMaintenance.reason}) during ${startIso} to ${endIso}.`,
          409,
          'MAINTENANCE_CONFLICT'
        );
      }

      const confirmedBooking = await tx.booking.upsert({
        where: { bookingRequestId: bookingRequest.id },
        update: {
          busId: bus.id,
          assignedByAdminId: adminId,
          confirmedStartDate: bookingRequest.startDate,
          confirmedEndDate: bookingRequest.returnDate,
          status: 'CONFIRMED',
          internalNotes: internalNotes || null,
          confirmedAt: new Date(),
          cancelledAt: null,
          completedAt: null,
        },
        create: {
          bookingRequestId: bookingRequest.id,
          busId: bus.id,
          assignedByAdminId: adminId,
          confirmedStartDate: bookingRequest.startDate,
          confirmedEndDate: bookingRequest.returnDate,
          status: 'CONFIRMED',
          internalNotes: internalNotes || null,
        },
        include: { bus: true },
      });

      const updatedRequest = await tx.bookingRequest.update({
        where: { id: bookingRequest.id },
        data: {
          status: 'CONFIRMED',
          ownerNotes: internalNotes || bookingRequest.ownerNotes,
        },
        include: { customer: true, booking: { include: { bus: true } } },
      });

      await tx.notification.create({
        data: {
          adminId,
          bookingRequestId: bookingRequest.id,
          type: 'BOOKING_CONFIRMED',
          title: `Confirmed: ${bookingRequest.bookingReference}`,
          message: `Assigned ${bus.name} (${bus.capacity} seats) to ${bookingRequest.customer.fullName} for ${startIso} to ${endIso}.`,
        },
      });

      return { updatedRequest, confirmedBooking, bus, customer: bookingRequest.customer };
    },
    {
      isolationLevel: 'Serializable',
      maxWait: 5000,
      timeout: 10000,
    }
  );

  const confirmationMessage = buildOwnerConfirmationMessage({
    bookingReference: result.updatedRequest.bookingReference,
    customer: result.customer,
    bus: result.bus,
    bookingRequest: result.updatedRequest,
  });

  const whatsappConfirmUrl = buildCustomerWhatsAppUrl(
    result.customer.mobileNumber,
    confirmationMessage
  );

  return {
    bookingRequest: result.updatedRequest,
    confirmationMessage,
    whatsappConfirmUrl,
  };
}

/**
 * Allows the owner to add a CONFIRMED or PENDING booking directly from the Fleet Calendar.
 * - CONFIRMED: validates coach availability, capacity & conflicts and blocks dates.
 * - PENDING: saves as an enquiry without blocking coach availability until confirmed.
 */
async function createAdminConfirmedBooking(payload, adminId) {
  const targetStatus = payload.status === 'PENDING' ? 'PENDING' : 'CONFIRMED';
  const startIso = payload.startDate;
  const endIso = payload.returnDate;
  const startObj = parseISODate(startIso);
  const endObj = parseISODate(endIso);
  const normalizedMobile = normalizePhone(payload.mobileNumber);

  if (targetStatus === 'PENDING') {
    const pendingResult = await prisma.$transaction(async (tx) => {
      let customer = await tx.customer.findFirst({
        where: { mobileNumber: normalizedMobile },
      });
      if (!customer) {
        customer = await tx.customer.create({
          data: {
            fullName: payload.fullName,
            mobileNumber: normalizedMobile,
            email: payload.email || null,
          },
        });
      } else {
        customer = await tx.customer.update({
          where: { id: customer.id },
          data: {
            fullName: payload.fullName,
            email: payload.email || customer.email,
          },
        });
      }

      const bookingReference = await createUniqueReference(tx);
      const bookingRequest = await tx.bookingRequest.create({
        data: {
          bookingReference,
          customerId: customer.id,
          pickupLocation: payload.pickupLocation,
          destination: payload.destination,
          startDate: startObj,
          returnDate: endObj,
          pickupTime: payload.pickupTime,
          passengerCount: payload.passengerCount,
          tripCategory: payload.tripCategory || 'TOURISM',
          status: 'PENDING',
          ownerNotes: payload.internalNotes || null,
        },
        include: { customer: true, booking: { include: { bus: true } } },
      });

      await tx.notification.create({
        data: {
          adminId,
          bookingRequestId: bookingRequest.id,
          type: 'NEW_ENQUIRY',
          title: `Calendar Pending: ${bookingReference}`,
          message: `Added pending enquiry for ${customer.fullName} (${payload.passengerCount} pax, ${startIso} to ${endIso}).`,
        },
      });

      return bookingRequest;
    });

    return {
      bookingRequest: pendingResult,
      confirmationMessage: null,
      whatsappConfirmUrl: null,
    };
  }

  const result = await prisma.$transaction(
    async (tx) => {
      const bus = await tx.bus.findUnique({ where: { id: payload.busId } });
      if (!bus) {
        throw new AppError('Selected coach not found.', 404, 'BUS_NOT_FOUND');
      }
      const groupBuses = await tx.bus.findMany({ where: { vehicleGroup: bus.vehicleGroup } });
      const groupIds = groupBuses.map((b) => b.id);

      if (groupBuses.some((gb) => !gb.isActive)) {
        throw new AppError(`${bus.name} (physical coach) is currently inactive.`, 409, 'BUS_INACTIVE');
      }
      if (bus.capacity < payload.passengerCount) {
        throw new AppError(
          `${bus.name} (${bus.capacity} seats) cannot accommodate ${payload.passengerCount} passengers.`,
          400,
          'INSUFFICIENT_CAPACITY'
        );
      }
      if (groupBuses.some((gb) => isManuallyUnavailableForRange(gb, startIso, endIso))) {
        throw new AppError(
          `${bus.name} (same physical coach) is marked manually unavailable during ${startIso} to ${endIso}.`,
          409,
          'BUS_UNAVAILABLE'
        );
      }

      const overlappingBooking = await tx.booking.findFirst({
        where: {
          busId: { in: groupIds },
          status: 'CONFIRMED',
          confirmedStartDate: { lte: endObj },
          confirmedEndDate: { gte: startObj },
        },
        include: {
          bus: { select: { capacity: true } },
          bookingRequest: { select: { bookingReference: true } },
        },
      });
      if (overlappingBooking) {
        throw new AppError(
          `This physical coach already has a confirmed booking (${overlappingBooking.bookingRequest.bookingReference} as ${overlappingBooking.bus.capacity} Seater) overlapping ${startIso} to ${endIso}.`,
          409,
          'BOOKING_CONFLICT'
        );
      }

      const overlappingMaintenance = await tx.maintenance.findFirst({
        where: {
          busId: { in: groupIds },
          startDate: { lte: endObj },
          endDate: { gte: startObj },
        },
      });
      if (overlappingMaintenance) {
        throw new AppError(
          `${bus.name} has maintenance (${overlappingMaintenance.reason}) during ${startIso} to ${endIso}.`,
          409,
          'MAINTENANCE_CONFLICT'
        );
      }

      let customer = await tx.customer.findFirst({
        where: { mobileNumber: normalizedMobile },
      });
      if (!customer) {
        customer = await tx.customer.create({
          data: {
            fullName: payload.fullName,
            mobileNumber: normalizedMobile,
            email: payload.email || null,
          },
        });
      } else {
        customer = await tx.customer.update({
          where: { id: customer.id },
          data: {
            fullName: payload.fullName,
            email: payload.email || customer.email,
          },
        });
      }

      const bookingReference = await createUniqueReference(tx);

      const bookingRequest = await tx.bookingRequest.create({
        data: {
          bookingReference,
          customerId: customer.id,
          pickupLocation: payload.pickupLocation,
          destination: payload.destination,
          startDate: startObj,
          returnDate: endObj,
          pickupTime: payload.pickupTime,
          passengerCount: payload.passengerCount,
          tripCategory: payload.tripCategory || 'TOURISM',
          status: 'CONFIRMED',
          ownerNotes: payload.internalNotes || null,
        },
      });

      await tx.booking.create({
        data: {
          bookingRequestId: bookingRequest.id,
          busId: bus.id,
          assignedByAdminId: adminId,
          confirmedStartDate: startObj,
          confirmedEndDate: endObj,
          status: 'CONFIRMED',
          internalNotes: payload.internalNotes || null,
        },
      });

      const fullRequest = await tx.bookingRequest.findUnique({
        where: { id: bookingRequest.id },
        include: { customer: true, booking: { include: { bus: true } } },
      });

      await tx.notification.create({
        data: {
          adminId,
          bookingRequestId: bookingRequest.id,
          type: 'BOOKING_CONFIRMED',
          title: `Calendar Booking: ${bookingReference}`,
          message: `Added ${bus.name} (${bus.capacity} seats) for ${customer.fullName} (${startIso} to ${endIso}).`,
        },
      });

      return { fullRequest, bus, customer };
    },
    { isolationLevel: 'Serializable', maxWait: 5000, timeout: 10000 }
  );

  const confirmationMessage = buildOwnerConfirmationMessage({
    bookingReference: result.fullRequest.bookingReference,
    customer: result.customer,
    bus: result.bus,
    bookingRequest: result.fullRequest,
  });

  return {
    bookingRequest: result.fullRequest,
    confirmationMessage,
    whatsappConfirmUrl: buildCustomerWhatsAppUrl(result.customer.mobileNumber, confirmationMessage),
  };
}

/**
 * Reschedules or edits a confirmed booking directly from the Fleet Calendar.
 */
async function updateConfirmedBookingSchedule(bookingRequestId, payload, adminId) {
  const result = await prisma.$transaction(
    async (tx) => {
      const existing = await tx.bookingRequest.findUnique({
        where: { id: bookingRequestId },
        include: { customer: true, booking: { include: { bus: true } } },
      });
      if (!existing || !existing.booking) {
        throw new AppError('Confirmed booking not found.', 404, 'BOOKING_NOT_FOUND');
      }
      if (existing.status !== 'CONFIRMED') {
        throw new AppError('Only confirmed bookings can be edited on the calendar.', 400, 'INVALID_STATUS');
      }

      const nextBusId = payload.busId ?? existing.booking.busId;
      const nextStartObj = payload.startDate ? parseISODate(payload.startDate) : existing.startDate;
      const nextEndObj = payload.returnDate ? parseISODate(payload.returnDate) : existing.returnDate;
      const nextStartIso = formatISODate(nextStartObj);
      const nextEndIso = formatISODate(nextEndObj);
      const nextPax = payload.passengerCount ?? existing.passengerCount;

      if (nextEndIso < nextStartIso) {
        throw new AppError('Return date must be on or after the start date.', 400, 'INVALID_RANGE');
      }

      const bus = await tx.bus.findUnique({ where: { id: nextBusId } });
      if (!bus) throw new AppError('Selected coach not found.', 404, 'BUS_NOT_FOUND');
      const groupBuses = await tx.bus.findMany({ where: { vehicleGroup: bus.vehicleGroup } });
      const groupIds = groupBuses.map((b) => b.id);

      if (groupBuses.some((gb) => !gb.isActive)) {
        throw new AppError(`${bus.name} (physical coach) is currently inactive.`, 409, 'BUS_INACTIVE');
      }
      if (bus.capacity < nextPax) {
        throw new AppError(
          `${bus.name} (${bus.capacity} seats) does not have sufficient capacity for ${nextPax} passengers.`,
          400,
          'INSUFFICIENT_CAPACITY'
        );
      }
      if (groupBuses.some((gb) => isManuallyUnavailableForRange(gb, nextStartIso, nextEndIso))) {
        throw new AppError(
          `${bus.name} (same physical coach) is marked manually unavailable during ${nextStartIso} to ${nextEndIso}.`,
          409,
          'BUS_UNAVAILABLE'
        );
      }

      const overlappingBooking = await tx.booking.findFirst({
        where: {
          busId: { in: groupIds },
          status: 'CONFIRMED',
          id: { not: existing.booking.id },
          confirmedStartDate: { lte: nextEndObj },
          confirmedEndDate: { gte: nextStartObj },
        },
        include: {
          bus: { select: { capacity: true } },
          bookingRequest: { select: { bookingReference: true } },
        },
      });
      if (overlappingBooking) {
        throw new AppError(
          `This physical coach already has booking ${overlappingBooking.bookingRequest.bookingReference} (as ${overlappingBooking.bus.capacity} Seater) during ${nextStartIso} to ${nextEndIso}.`,
          409,
          'BOOKING_CONFLICT'
        );
      }

      const overlappingMaintenance = await tx.maintenance.findFirst({
        where: {
          busId: { in: groupIds },
          startDate: { lte: nextEndObj },
          endDate: { gte: nextStartObj },
        },
      });
      if (overlappingMaintenance) {
        throw new AppError(
          `${bus.name} has maintenance (${overlappingMaintenance.reason}) during ${nextStartIso} to ${nextEndIso}.`,
          409,
          'MAINTENANCE_CONFLICT'
        );
      }

      await tx.booking.update({
        where: { id: existing.booking.id },
        data: {
          busId: bus.id,
          assignedByAdminId: adminId,
          confirmedStartDate: nextStartObj,
          confirmedEndDate: nextEndObj,
          internalNotes: Object.prototype.hasOwnProperty.call(payload, 'internalNotes')
            ? payload.internalNotes || null
            : existing.booking.internalNotes,
        },
      });

      const updatedRequest = await tx.bookingRequest.update({
        where: { id: existing.id },
        data: {
          startDate: nextStartObj,
          returnDate: nextEndObj,
          pickupLocation: payload.pickupLocation ?? existing.pickupLocation,
          destination: payload.destination ?? existing.destination,
          pickupTime: payload.pickupTime ?? existing.pickupTime,
          passengerCount: nextPax,
          ownerNotes: Object.prototype.hasOwnProperty.call(payload, 'internalNotes')
            ? payload.internalNotes || null
            : existing.ownerNotes,
        },
        include: { customer: true, booking: { include: { bus: true } } },
      });

      return updatedRequest;
    },
    { isolationLevel: 'Serializable', maxWait: 5000, timeout: 10000 }
  );

  return result;
}

module.exports = {
  submitBookingRequest,
  assignAndConfirmBooking,
  createAdminConfirmedBooking,
  updateConfirmedBookingSchedule,
};
