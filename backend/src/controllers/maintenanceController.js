const prisma = require('../config/db');
const AppError = require('../utils/errors');
const { maintenanceCreateSchema, maintenanceUpdateSchema } = require('../validators/schemas');
const { parseISODate, formatISODate } = require('../utils/dateUtils');

function formatMaintenance(m) {
  return {
    id: m.id,
    busId: m.busId,
    bus: m.bus
      ? {
          id: m.bus.id,
          code: m.bus.code,
          name: m.bus.name,
          capacity: m.bus.capacity,
        }
      : undefined,
    startDate: formatISODate(m.startDate),
    endDate: formatISODate(m.endDate),
    reason: m.reason,
    notes: m.notes,
    createdAt: m.createdAt,
    updatedAt: m.updatedAt,
  };
}

async function listMaintenance(req, res, next) {
  try {
    const busId = req.query.busId ? Number(req.query.busId) : null;
    const records = await prisma.maintenance.findMany({
      where: busId ? { busId } : undefined,
      include: { bus: { select: { id: true, code: true, name: true, capacity: true } } },
      orderBy: [{ startDate: 'desc' }, { createdAt: 'desc' }],
    });

    return res.json({
      success: true,
      data: { records: records.map(formatMaintenance) },
    });
  } catch (err) {
    return next(err);
  }
}

async function createMaintenance(req, res, next) {
  try {
    const parsed = maintenanceCreateSchema.parse(req.body);

    const bus = await prisma.bus.findUnique({ where: { id: parsed.busId } });
    if (!bus) throw new AppError('Selected bus not found.', 404, 'BUS_NOT_FOUND');

    const groupBuses = await prisma.bus.findMany({ where: { vehicleGroup: bus.vehicleGroup } });
    const groupIds = groupBuses.map((b) => b.id);

    const startDate = parseISODate(parsed.startDate);
    const endDate = parseISODate(parsed.endDate);

    // Block if ANY configuration of this physical coach has a confirmed booking on these dates
    const conflictingBooking = await prisma.booking.findFirst({
      where: {
        busId: { in: groupIds },
        status: 'CONFIRMED',
        confirmedStartDate: { lte: endDate },
        confirmedEndDate: { gte: startDate },
      },
      include: {
        bus: { select: { capacity: true } },
        bookingRequest: { select: { bookingReference: true } },
      },
    });

    if (conflictingBooking) {
      throw new AppError(
        `Cannot schedule maintenance: this physical coach has a confirmed booking (${conflictingBooking.bookingRequest.bookingReference} as ${conflictingBooking.bus.capacity} Seater) overlapping ${parsed.startDate} to ${parsed.endDate}. Please cancel or reassign it first.`,
        409,
        'CONFIRMED_BOOKING_CONFLICT'
      );
    }

    const record = await prisma.$transaction(async (tx) => {
      const created = await tx.maintenance.create({
        data: {
          busId: parsed.busId,
          startDate,
          endDate,
          reason: parsed.reason,
          notes: parsed.notes || null,
          createdByAdminId: req.admin.id,
        },
        include: { bus: { select: { id: true, code: true, name: true, capacity: true } } },
      });

      await tx.notification.create({
        data: {
          adminId: req.admin.id,
          type: 'MAINTENANCE_ADDED',
          title: `Maintenance: ${bus.name}`,
          message: `Scheduled from ${parsed.startDate} to ${parsed.endDate} — ${parsed.reason}.`,
        },
      });

      return created;
    });

    return res.status(201).json({
      success: true,
      message: 'Maintenance period added. Fleet availability updated immediately.',
      data: { record: formatMaintenance(record) },
    });
  } catch (err) {
    return next(err);
  }
}

async function updateMaintenance(req, res, next) {
  try {
    const id = Number(req.params.id);
    const existing = await prisma.maintenance.findUnique({ where: { id } });
    if (!existing) throw new AppError('Maintenance record not found.', 404, 'NOT_FOUND');

    const parsed = maintenanceUpdateSchema.parse(req.body);
    const nextBusId = parsed.busId ?? existing.busId;
    const nextStart = parsed.startDate ? parseISODate(parsed.startDate) : existing.startDate;
    const nextEnd = parsed.endDate ? parseISODate(parsed.endDate) : existing.endDate;

    if (formatISODate(nextEnd) < formatISODate(nextStart)) {
      throw new AppError('End date must be on or after start date.', 400, 'INVALID_RANGE');
    }

    const updated = await prisma.maintenance.update({
      where: { id },
      data: {
        busId: nextBusId,
        startDate: nextStart,
        endDate: nextEnd,
        reason: parsed.reason ?? existing.reason,
        notes: Object.prototype.hasOwnProperty.call(parsed, 'notes')
          ? parsed.notes || null
          : existing.notes,
      },
      include: { bus: { select: { id: true, code: true, name: true, capacity: true } } },
    });

    return res.json({
      success: true,
      message: 'Maintenance record updated.',
      data: { record: formatMaintenance(updated) },
    });
  } catch (err) {
    return next(err);
  }
}

async function deleteMaintenance(req, res, next) {
  try {
    const id = Number(req.params.id);
    const existing = await prisma.maintenance.findUnique({ where: { id } });
    if (!existing) throw new AppError('Maintenance record not found.', 404, 'NOT_FOUND');

    await prisma.maintenance.delete({ where: { id } });

    return res.json({
      success: true,
      message: 'Maintenance record removed. Fleet availability updated immediately.',
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  listMaintenance,
  createMaintenance,
  updateMaintenance,
  deleteMaintenance,
};
