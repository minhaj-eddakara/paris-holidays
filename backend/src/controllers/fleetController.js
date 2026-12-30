const prisma = require('../config/db');
const AppError = require('../utils/errors');
const { busUpdateSchema } = require('../validators/schemas');
const { parseISODate, formatISODate } = require('../utils/dateUtils');

function sanitizeBus(bus, isAdmin = false) {
  const base = {
    id: bus.id,
    code: bus.code,
    vehicleGroup: bus.vehicleGroup || bus.code,
    name: bus.name,
    slug: bus.slug,
    capacity: bus.capacity,
    acType: bus.acType,
    shortDescription: bus.shortDescription,
    description: bus.description,
    facilities: Array.isArray(bus.facilities) ? bus.facilities : [],
    mainImage: bus.mainImage,
    galleryImages: Array.isArray(bus.galleryImages) ? bus.galleryImages : [],
    isActive: bus.isActive,
    displayOrder: bus.displayOrder,
  };

  if (isAdmin) {
    return {
      ...base,
      registrationNumber: bus.registrationNumber,
      isManuallyUnavailable: bus.isManuallyUnavailable,
      unavailableReason: bus.unavailableReason,
      unavailableFrom: formatISODate(bus.unavailableFrom),
      unavailableUntil: formatISODate(bus.unavailableUntil),
      createdAt: bus.createdAt,
      updatedAt: bus.updatedAt,
    };
  }

  return base;
}

async function listBuses(req, res, next) {
  try {
    const buses = await prisma.bus.findMany({
      orderBy: { displayOrder: 'asc' },
    });
    const isAdmin = Boolean(req.admin);
    // Calculate real physical coach count & max simultaneous capacity by grouping vehicleGroup
    const groupMaxMap = new Map();
    for (const b of buses) {
      const g = b.vehicleGroup || b.code;
      groupMaxMap.set(g, Math.max(groupMaxMap.get(g) || 0, b.capacity));
    }
    const physicalFleet = groupMaxMap.size;
    const totalCapacity = Array.from(groupMaxMap.values()).reduce((sum, c) => sum + c, 0);

    return res.json({
      success: true,
      data: {
        totalFleet: physicalFleet,
        totalOptions: buses.length,
        totalCapacity,
        buses: buses.map((b) => sanitizeBus(b, isAdmin)),
      },
    });
  } catch (err) {
    return next(err);
  }
}

async function getBusDetail(req, res, next) {
  try {
    const { idOrSlug } = req.params;
    const isNumeric = /^\d+$/.test(idOrSlug);
    const bus = await prisma.bus.findFirst({
      where: isNumeric ? { id: Number(idOrSlug) } : { slug: idOrSlug },
    });

    if (!bus) {
      throw new AppError('Bus not found.', 404, 'BUS_NOT_FOUND');
    }

    const isAdmin = Boolean(req.admin);
    return res.json({
      success: true,
      data: { bus: sanitizeBus(bus, isAdmin) },
    });
  } catch (err) {
    return next(err);
  }
}

async function updateBus(req, res, next) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      throw new AppError('Invalid bus ID.', 400, 'INVALID_BUS_ID');
    }

    const existing = await prisma.bus.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError('Bus not found.', 404, 'BUS_NOT_FOUND');
    }

    const parsed = busUpdateSchema.parse(req.body);
    const updateData = { ...parsed };

    if (Object.prototype.hasOwnProperty.call(parsed, 'unavailableFrom')) {
      updateData.unavailableFrom = parsed.unavailableFrom ? parseISODate(parsed.unavailableFrom) : null;
    }
    if (Object.prototype.hasOwnProperty.call(parsed, 'unavailableUntil')) {
      updateData.unavailableUntil = parsed.unavailableUntil ? parseISODate(parsed.unavailableUntil) : null;
    }

    const updated = await prisma.bus.update({
      where: { id },
      data: updateData,
    });

    return res.json({
      success: true,
      message: `${updated.name} updated successfully.`,
      data: { bus: sanitizeBus(updated, true) },
    });
  } catch (err) {
    return next(err);
  }
}

async function uploadBusImageHandler(req, res, next) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      throw new AppError('Invalid bus ID.', 400, 'INVALID_BUS_ID');
    }
    if (!req.file) {
      throw new AppError('Please attach an image file (JPG, PNG, or WEBP).', 400, 'NO_FILE');
    }

    const existing = await prisma.bus.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError('Bus not found.', 404, 'BUS_NOT_FOUND');
    }

    const imageUrl = `/uploads/${req.file.filename}`;
    const setAsMain = req.body.setAsMain === 'true' || req.body.setAsMain === true;
    const currentGallery = Array.isArray(existing.galleryImages) ? existing.galleryImages : [];
    const nextGallery = currentGallery.includes(imageUrl)
      ? currentGallery
      : [...currentGallery, imageUrl];

    const updated = await prisma.bus.update({
      where: { id },
      data: {
        mainImage: setAsMain ? imageUrl : existing.mainImage,
        galleryImages: nextGallery,
      },
    });

    return res.status(201).json({
      success: true,
      message: 'Image uploaded successfully.',
      data: {
        imageUrl,
        bus: sanitizeBus(updated, true),
      },
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  sanitizeBus,
  listBuses,
  getBusDetail,
  updateBus,
  uploadBusImageHandler,
};
