const prisma = require('../config/db');
const {
  formatISODate,
  rangesOverlap,
  expandDateRange,
  parseISODate,
  monthBounds,
} = require('../utils/dateUtils');

/**
 * Checks if a bus's manual unavailable flag applies to [startIso, endIso].
 */
function isManuallyUnavailableForRange(bus, startIso, endIso) {
  if (!bus.isManuallyUnavailable) return false;
  const from = formatISODate(bus.unavailableFrom);
  const until = formatISODate(bus.unavailableUntil);
  if (!from && !until) return true;
  if (from && until) return rangesOverlap(from, until, startIso, endIso);
  if (from && !until) return endIso >= from;
  if (!from && until) return startIso <= until;
  return true;
}

/**
 * Returns all bus records sharing the same physical vehicleGroup.
 * PARIS HOLIDAYS:
 *   - COACH_A: BUS-01 (30), BUS-02 (34), BUS-03 (40) are 3 seating modes of ONE physical coach.
 *   - COACH_B: BUS-04 (49) is a separate physical coach.
 */
function getGroupBuses(allBuses, bus) {
  if (!bus.vehicleGroup) return [bus];
  return allBuses.filter((b) => b.vehicleGroup === bus.vehicleGroup);
}

/**
 * Evaluates a single bus configuration's availability over [startIso, endIso].
 * Automatically checks conflicts across ALL configurations sharing the same physical coach.
 */
function evaluateBusForRange(
  bus,
  confirmedBookings,
  maintenanceRecords,
  startIso,
  endIso,
  allBuses = [bus]
) {
  const groupBuses = getGroupBuses(allBuses, bus);
  const groupBusIds = new Set(groupBuses.map((b) => b.id));
  const busById = new Map(allBuses.map((b) => [b.id, b]));

  const bookingConflicts = confirmedBookings
    .filter(
      (b) =>
        groupBusIds.has(b.busId) &&
        (b.status === 'CONFIRMED' || b.status === 'COMPLETED') &&
        rangesOverlap(b.confirmedStartDate, b.confirmedEndDate, startIso, endIso)
    )
    .map((b) => {
      const bookedBus = busById.get(b.busId);
      return {
        bookingId: b.id,
        busId: b.busId,
        bookedCapacity: bookedBus?.capacity || null,
        bookedBusName: bookedBus?.name || null,
        bookingReference: b.bookingRequest?.bookingReference || null,
        startDate: formatISODate(b.confirmedStartDate),
        endDate: formatISODate(b.confirmedEndDate),
        destination: b.bookingRequest?.destination || null,
        bookingStatus: b.status,
      };
    });

  const maintenanceConflicts = maintenanceRecords
    .filter(
      (m) => groupBusIds.has(m.busId) && rangesOverlap(m.startDate, m.endDate, startIso, endIso)
    )
    .map((m) => ({
      maintenanceId: m.id,
      busId: m.busId,
      startDate: formatISODate(m.startDate),
      endDate: formatISODate(m.endDate),
      reason: m.reason,
    }));

  const manualUnavailableBus = groupBuses.find((gb) =>
    isManuallyUnavailableForRange(gb, startIso, endIso)
  );
  const manualUnavailable = Boolean(manualUnavailableBus);
  const inactive = groupBuses.some((gb) => !gb.isActive);

  let status = 'AVAILABLE';
  const reasons = [];

  if (inactive) {
    status = 'UNAVAILABLE';
    reasons.push('Coach is currently deactivated');
  }
  if (manualUnavailable) {
    status = 'UNAVAILABLE';
    reasons.push(
      manualUnavailableBus?.unavailableReason || 'Marked manually unavailable by owner'
    );
  }
  if (maintenanceConflicts.length > 0) {
    status = 'MAINTENANCE';
    reasons.push(`Under maintenance: ${maintenanceConflicts.map((m) => m.reason).join(', ')}`);
  }
  if (bookingConflicts.length > 0) {
    const primary = bookingConflicts[0];
    const hasCompletedOnly = bookingConflicts.every((c) => c.bookingStatus === 'COMPLETED');
    const isSibling = primary.busId !== bus.id;
    status = 'BOOKED';
    if (isSibling) {
      reasons.push(
        `Same coach is ${hasCompletedOnly ? 'completed' : 'booked'} as ${primary.bookedCapacity} Seater`
      );
    } else {
      reasons.push(
        hasCompletedOnly
          ? 'Trip completed on these dates'
          : 'Confirmed booking overlaps selected dates'
      );
    }
  }

  const isAvailable =
    !inactive &&
    !manualUnavailable &&
    maintenanceConflicts.length === 0 &&
    bookingConflicts.length === 0;

  return {
    busId: bus.id,
    code: bus.code,
    vehicleGroup: bus.vehicleGroup || bus.code,
    isSharedCoach: groupBuses.length > 1,
    name: bus.name,
    registrationNumber: bus.registrationNumber,
    capacity: bus.capacity,
    acType: bus.acType,
    mainImage: bus.mainImage,
    isActive: bus.isActive,
    isAvailable,
    status,
    reasons,
    bookingConflicts,
    maintenanceConflicts,
  };
}

/**
 * Summarizes physical coaches (grouping shared configurations like 30/34/40 into one bus).
 */
function buildPhysicalCoachesSummary(busStates) {
  const groupMap = new Map();
  for (const state of busStates) {
    const key = state.vehicleGroup || state.code;
    if (!groupMap.has(key)) groupMap.set(key, []);
    groupMap.get(key).push(state);
  }

  const coaches = [];
  for (const [vehicleGroup, members] of groupMap.entries()) {
    const capacities = members.map((m) => m.capacity).sort((a, b) => a - b);
    const maxCapacity = Math.max(...capacities);
    const allAvailable = members.every((m) => m.isAvailable);
    const bookedMember = members.find((m) => m.status === 'BOOKED');
    const maintMember = members.find((m) => m.status === 'MAINTENANCE');
    const status = allAvailable
      ? 'AVAILABLE'
      : bookedMember
      ? 'BOOKED'
      : maintMember
      ? 'MAINTENANCE'
      : 'UNAVAILABLE';

    const directBooking = members
      .flatMap((m) => m.bookingConflicts || [])
      .find((c) => c.bookedCapacity);

    coaches.push({
      vehicleGroup,
      label: capacities.length > 1 ? `${capacities.join(' / ')} Seater` : `${capacities[0]} Seater`,
      shortLabel: capacities.length > 1 ? capacities.join('/') : String(capacities[0]),
      isSharedCoach: members.length > 1,
      capacities,
      maxCapacity,
      busIds: members.map((m) => m.busId),
      codes: members.map((m) => m.code),
      primaryName: members[0].name,
      names: members.map((m) => m.name),
      status,
      isAvailable: allAvailable,
      bookedAsCapacity: directBooking?.bookedCapacity || null,
      bookedAsName: directBooking?.bookedBusName || null,
    });
  }
  return coaches;
}

/**
 * Computes day-by-day physical fleet availability status.
 */
function computeDailyStatus(buses, confirmedBookings, maintenanceRecords, pendingRequests, dateIso) {
  const busStates = buses.map((bus) =>
    evaluateBusForRange(bus, confirmedBookings, maintenanceRecords, dateIso, dateIso, buses)
  );

  const physicalCoaches = buildPhysicalCoachesSummary(busStates);

  let availableCount = 0;
  let bookedCount = 0;
  let maintenanceCount = 0;
  let unavailableCount = 0;

  for (const coach of physicalCoaches) {
    if (coach.isAvailable) availableCount += 1;
    else if (coach.status === 'BOOKED') bookedCount += 1;
    else if (coach.status === 'MAINTENANCE') maintenanceCount += 1;
    else unavailableCount += 1;
  }

  const pendingCount = pendingRequests.filter((p) =>
    rangesOverlap(p.startDate, p.returnDate, dateIso, dateIso)
  ).length;

  const totalBuses = physicalCoaches.length;
  let colorStatus = 'available'; // Green
  if (availableCount === 0 && bookedCount > 0) {
    colorStatus = 'booked'; // Red
  } else if (availableCount === 0) {
    colorStatus = 'maintenance'; // Grey
  } else if (availableCount < totalBuses) {
    colorStatus = 'limited'; // Orange
  }

  return {
    date: dateIso,
    totalBuses,
    availableCount,
    bookedCount,
    maintenanceCount,
    unavailableCount,
    pendingCount,
    colorStatus,
    physicalCoaches,
    buses: busStates,
  };
}

async function fetchAvailabilityData(startDateObj, endDateObj, includePending = false) {
  const [buses, confirmedBookings, maintenanceRecords, pendingRequests] = await Promise.all([
    prisma.bus.findMany({ orderBy: { displayOrder: 'asc' } }),
    prisma.booking.findMany({
      where: {
        status: { in: ['CONFIRMED', 'COMPLETED'] },
        confirmedStartDate: { lte: endDateObj },
        confirmedEndDate: { gte: startDateObj },
      },
      include: {
        bookingRequest: {
          select: {
            bookingReference: true,
            destination: true,
            pickupLocation: true,
          },
        },
      },
    }),
    prisma.maintenance.findMany({
      where: {
        startDate: { lte: endDateObj },
        endDate: { gte: startDateObj },
      },
    }),
    includePending
      ? prisma.bookingRequest.findMany({
          where: {
            status: 'PENDING',
            startDate: { lte: endDateObj },
            returnDate: { gte: startDateObj },
          },
          select: { id: true, startDate: true, returnDate: true, passengerCount: true },
        })
      : Promise.resolve([]),
  ]);

  return { buses, confirmedBookings, maintenanceRecords, pendingRequests };
}

/**
 * Public monthly fleet availability calendar.
 */
async function getMonthlyAvailability(year, month1Indexed) {
  const { startDate, endDate, startIso, endIso } = monthBounds(year, month1Indexed);
  const { buses, confirmedBookings, maintenanceRecords } = await fetchAvailabilityData(
    startDate,
    endDate,
    false
  );

  const days = expandDateRange(startIso, endIso).map((dateIso) => {
    const day = computeDailyStatus(buses, confirmedBookings, maintenanceRecords, [], dateIso);
    return {
      date: day.date,
      totalBuses: day.totalBuses,
      availableCount: day.availableCount,
      bookedCount: day.bookedCount,
      maintenanceCount: day.maintenanceCount,
      unavailableCount: day.unavailableCount,
      colorStatus: day.colorStatus,
      availableCapacities: day.buses.filter((b) => b.isAvailable).map((b) => b.capacity),
      physicalCoaches: day.physicalCoaches,
      fleetSummary: day.buses.map((b) => ({
        busId: b.busId,
        code: b.code,
        vehicleGroup: b.vehicleGroup,
        isSharedCoach: b.isSharedCoach,
        name: b.name,
        capacity: b.capacity,
        status: b.status,
        isAvailable: b.isAvailable,
      })),
    };
  });

  const initialPhysical = buildPhysicalCoachesSummary(
    buses.map((b) => evaluateBusForRange(b, [], [], startIso, startIso, buses))
  );

  return {
    year,
    month: month1Indexed,
    totalFleet: initialPhysical.length,
    totalOptions: buses.length,
    totalCapacity: initialPhysical.reduce((acc, c) => acc + c.maxCapacity, 0),
    activeFleet: initialPhysical.filter((c) => c.status !== 'UNAVAILABLE').length,
    days,
  };
}

/**
 * Checks availability across an inclusive date range [startIso, endIso].
 */
async function checkRangeAvailability(
  startIso,
  endIso,
  passengerCount = null,
  { includePrivate = false } = {}
) {
  const startDate = parseISODate(startIso);
  const endDate = parseISODate(endIso);

  const { buses, confirmedBookings, maintenanceRecords } = await fetchAvailabilityData(
    startDate,
    endDate,
    false
  );

  const maxFleetCapacity = buses.reduce((max, b) => Math.max(max, b.capacity), 0);

  const busEvaluations = buses.map((bus) => {
    const evaluation = evaluateBusForRange(
      bus,
      confirmedBookings,
      maintenanceRecords,
      startIso,
      endIso,
      buses
    );
    const capacitySufficient = passengerCount ? bus.capacity >= passengerCount : true;
    const isEligible = evaluation.isAvailable && capacitySufficient;
    return { evaluation, capacitySufficient, isEligible };
  });

  const physicalCoaches = buildPhysicalCoachesSummary(busEvaluations.map((x) => x.evaluation));

  const busResults = busEvaluations.map(({ evaluation, capacitySufficient, isEligible }) => {
    if (!includePrivate) {
      return {
        busId: evaluation.busId,
        code: evaluation.code,
        vehicleGroup: evaluation.vehicleGroup,
        isSharedCoach: evaluation.isSharedCoach,
        name: evaluation.name,
        capacity: evaluation.capacity,
        acType: evaluation.acType,
        mainImage: evaluation.mainImage,
        isAvailable: evaluation.isAvailable,
        capacitySufficient,
        isEligible,
        status: evaluation.status,
        reasons: evaluation.reasons,
      };
    }

    return {
      ...evaluation,
      capacitySufficient,
      isEligible,
    };
  });

  const availableBuses = busResults.filter((b) => b.isAvailable);
  const eligibleBuses = busResults.filter((b) => b.isEligible);
  const availablePhysicalCount = physicalCoaches.filter((c) => c.isAvailable).length;
  const eligiblePhysicalCount = physicalCoaches.filter((c) =>
    passengerCount ? c.isAvailable && c.maxCapacity >= passengerCount : c.isAvailable
  ).length;

  const days = expandDateRange(startIso, endIso).map((dateIso) => {
    const day = computeDailyStatus(buses, confirmedBookings, maintenanceRecords, [], dateIso);
    return {
      date: dateIso,
      availableCount: day.availableCount,
      bookedCount: day.bookedCount,
      maintenanceCount: day.maintenanceCount,
      unavailableCount: day.unavailableCount,
      colorStatus: day.colorStatus,
    };
  });

  const exceedsFleetCapacity = passengerCount !== null && passengerCount > maxFleetCapacity;

  return {
    startDate: startIso,
    endDate: endIso,
    totalDays: days.length,
    passengerCount,
    maxFleetCapacity,
    exceedsFleetCapacity,
    totalFleet: physicalCoaches.length,
    availableCount: availablePhysicalCount,
    eligibleCount: eligiblePhysicalCount,
    availableOptionCount: availableBuses.length,
    eligibleOptionCount: eligibleBuses.length,
    canAccommodate: !exceedsFleetCapacity && eligibleBuses.length > 0,
    eligibleCapacities: eligibleBuses.map((b) => b.capacity),
    availableCapacities: availableBuses.map((b) => b.capacity),
    physicalCoaches,
    buses: busResults,
    days,
  };
}

/**
 * Checks a single bus configuration's availability (including sibling modes of the same coach).
 */
async function checkIndividualBusAvailability(busId, startIso, endIso) {
  const startDate = parseISODate(startIso);
  const endDate = parseISODate(endIso);

  const bus = await prisma.bus.findUnique({ where: { id: busId } });
  if (!bus) return null;

  const groupBuses = await prisma.bus.findMany({
    where: { vehicleGroup: bus.vehicleGroup },
  });
  const groupIds = groupBuses.map((b) => b.id);

  const [confirmedBookings, maintenanceRecords] = await Promise.all([
    prisma.booking.findMany({
      where: {
        busId: { in: groupIds },
        status: { in: ['CONFIRMED', 'COMPLETED'] },
        confirmedStartDate: { lte: endDate },
        confirmedEndDate: { gte: startDate },
      },
    }),
    prisma.maintenance.findMany({
      where: {
        busId: { in: groupIds },
        startDate: { lte: endDate },
        endDate: { gte: startDate },
      },
    }),
  ]);

  const overall = evaluateBusForRange(
    bus,
    confirmedBookings,
    maintenanceRecords,
    startIso,
    endIso,
    groupBuses
  );
  const days = expandDateRange(startIso, endIso).map((dateIso) => {
    const dayEval = evaluateBusForRange(
      bus,
      confirmedBookings,
      maintenanceRecords,
      dateIso,
      dateIso,
      groupBuses
    );
    return {
      date: dateIso,
      status: dayEval.status,
      isAvailable: dayEval.isAvailable,
      colorStatus: dayEval.isAvailable
        ? 'available'
        : dayEval.status === 'BOOKED'
        ? 'booked'
        : 'maintenance',
    };
  });

  return {
    busId: bus.id,
    code: bus.code,
    vehicleGroup: bus.vehicleGroup,
    isSharedCoach: groupBuses.length > 1,
    name: bus.name,
    capacity: bus.capacity,
    acType: bus.acType,
    isActive: bus.isActive,
    startDate: startIso,
    endDate: endIso,
    isAvailable: overall.isAvailable,
    status: overall.status,
    days,
  };
}

module.exports = {
  getGroupBuses,
  buildPhysicalCoachesSummary,
  isManuallyUnavailableForRange,
  evaluateBusForRange,
  computeDailyStatus,
  getMonthlyAvailability,
  checkRangeAvailability,
  checkIndividualBusAvailability,
};
