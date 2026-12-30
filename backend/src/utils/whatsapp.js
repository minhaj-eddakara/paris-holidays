const env = require('../config/env');
const { formatDisplayDate } = require('./dateUtils');
const { digitsOnly, formatDisplayPhone } = require('./phoneUtils');

const TRIP_CATEGORY_LABELS = {
  COLLEGE_TOUR: 'College Tour',
  SCHOOL_TRIP: 'School Trip',
  FAMILY_TRIP: 'Family Trip',
  CORPORATE_TRAVEL: 'Corporate Travel',
  WEDDING: 'Wedding',
  PILGRIMAGE: 'Pilgrimage',
  TOURISM: 'Tourism',
  OTHER: 'Other',
};

function getTripCategoryLabel(category) {
  return TRIP_CATEGORY_LABELS[category] || category || 'Other';
}

function buildCustomerEnquiryMessage(request, customer, selectedBus = null) {
  const busLabel = selectedBus
    ? `${selectedBus.name} (${selectedBus.capacity} Seater)`
    : `${request.passengerCount} Seater`;
  const lines = [
    'PARIS HOLIDAYS – PRIVATE TRAVEL ENQUIRY',
    '',
    `Booking Reference: ${request.bookingReference}`,
    '',
    'CUSTOMER INFORMATION',
    `Name: ${customer.fullName}`,
    `Mobile: ${formatDisplayPhone(customer.mobileNumber)}`,
    `Email: ${customer.email || 'Not provided'}`,
    '',
    'JOURNEY INFORMATION',
    `Selected Bus: ${busLabel}`,
    `Pickup: ${request.pickupLocation}`,
    `Destination: ${request.destination}`,
    `Journey Date: ${formatDisplayDate(request.startDate)}`,
    `Return Date: ${formatDisplayDate(request.returnDate)}`,
    `Pickup Time: ${request.pickupTime}`,
    `Trip Purpose: ${getTripCategoryLabel(request.tripCategory)}`,
    `Additional Requirements: ${
      [request.additionalNotes, request.specialRequirements].filter(Boolean).join(' | ') || 'None'
    }`,
    '',
    'Status: Pending Owner Confirmation.',
    '',
    'Please contact me regarding bus availability and rental arrangements.',
  ];
  return lines.join('\n');
}

function buildOwnerConfirmationMessage({ bookingReference, customer, bus, bookingRequest }) {
  const dateLabel =
    formatDisplayDate(bookingRequest.startDate) === formatDisplayDate(bookingRequest.returnDate)
      ? formatDisplayDate(bookingRequest.startDate)
      : `${formatDisplayDate(bookingRequest.startDate)} to ${formatDisplayDate(bookingRequest.returnDate)}`;

  const lines = [
    'PARIS HOLIDAYS – BOOKING CONFIRMED!',
    '',
    `Dear ${customer.fullName},`,
    '',
    'Your private tourist bus booking has been confirmed.',
    '',
    `Booking Reference: ${bookingReference}`,
    `Assigned Bus: ${bus.name}`,
    `Capacity: ${bus.capacity} Seats`,
    `Pickup: ${bookingRequest.pickupLocation}`,
    `Destination: ${bookingRequest.destination}`,
    `Journey Dates: ${dateLabel}`,
    `Pickup Time: ${bookingRequest.pickupTime}`,
    '',
    'Thank you for choosing PARIS HOLIDAYS.',
    'We look forward to serving you!',
  ];
  return lines.join('\n');
}

function buildBusinessWhatsAppUrl(message) {
  return `https://wa.me/${env.whatsappBusinessNumber}?text=${encodeURIComponent(message)}`;
}

function buildCustomerWhatsAppUrl(mobileNumber, message) {
  let digits = digitsOnly(mobileNumber);
  if (digits.length === 10) {
    digits = `91${digits}`;
  }
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

module.exports = {
  TRIP_CATEGORY_LABELS,
  getTripCategoryLabel,
  buildCustomerEnquiryMessage,
  buildOwnerConfirmationMessage,
  buildBusinessWhatsAppUrl,
  buildCustomerWhatsAppUrl,
};
