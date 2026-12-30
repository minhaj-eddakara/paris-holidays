const assert = require('assert');
const { evaluateBusForRange, computeDailyStatus } = require('../services/availabilityService');
const { normalizePhone, isValidMobile } = require('./phoneUtils');
const { generateBookingReference } = require('./bookingRef');
const {
  buildCustomerEnquiryMessage,
  buildOwnerConfirmationMessage,
  buildBusinessWhatsAppUrl,
} = require('./whatsapp');
const { parseISODate, expandDateRange } = require('./dateUtils');

console.log('Running PARIS HOLIDAYS core domain self-tests...\n');

// 1. Exactly 4 buses: 30, 34, 40, 49 = 153
const buses = [
  { id: 1, code: 'BUS-01', name: 'Paris Classic 30', registrationNumber: 'DEMO-30', capacity: 30, acType: 'BOTH', isActive: true, isManuallyUnavailable: false },
  { id: 2, code: 'BUS-02', name: 'Paris Executive 34', registrationNumber: 'DEMO-34', capacity: 34, acType: 'BOTH', isActive: true, isManuallyUnavailable: false },
  { id: 3, code: 'BUS-03', name: 'Paris Grand 40', registrationNumber: 'DEMO-40', capacity: 40, acType: 'BOTH', isActive: true, isManuallyUnavailable: false },
  { id: 4, code: 'BUS-04', name: 'Paris Royal 49', registrationNumber: 'DEMO-49', capacity: 49, acType: 'BOTH', isActive: true, isManuallyUnavailable: false },
];
assert.strictEqual(buses.reduce((s, b) => s + b.capacity, 0), 153);

// 2. Confirmed bookings block assigned bus; maintenance blocks affected bus; pending NEVER blocks
const confirmed = [
  { id: 101, busId: 1, status: 'CONFIRMED', confirmedStartDate: parseISODate('2027-01-11'), confirmedEndDate: parseISODate('2027-01-12'), bookingRequest: { bookingReference: 'PH-1' } },
  { id: 102, busId: 2, status: 'CONFIRMED', confirmedStartDate: parseISODate('2027-01-11'), confirmedEndDate: parseISODate('2027-01-11'), bookingRequest: { bookingReference: 'PH-2' } },
  { id: 103, busId: 3, status: 'CONFIRMED', confirmedStartDate: parseISODate('2027-01-12'), confirmedEndDate: parseISODate('2027-01-12'), bookingRequest: { bookingReference: 'PH-3' } },
  { id: 104, busId: 4, status: 'CONFIRMED', confirmedStartDate: parseISODate('2027-01-13'), confirmedEndDate: parseISODate('2027-01-13'), bookingRequest: { bookingReference: 'PH-4' } },
];
const maintenance = [
  { id: 201, busId: 2, startDate: parseISODate('2027-01-12'), endDate: parseISODate('2027-01-12'), reason: 'Brake inspection' },
];
const pending = [
  { id: 301, startDate: parseISODate('2027-01-10'), returnDate: parseISODate('2027-01-13'), passengerCount: 30 },
];

// Jan 10: 4 available (pending does NOT block!)
const jan10 = computeDailyStatus(buses, confirmed, maintenance, pending, '2027-01-10');
assert.strictEqual(jan10.availableCount, 4);
assert.strictEqual(jan10.colorStatus, 'available');
assert.strictEqual(jan10.pendingCount, 1);

// Jan 11: 2 available (bus 1 & 2 booked)
const jan11 = computeDailyStatus(buses, confirmed, maintenance, pending, '2027-01-11');
assert.strictEqual(jan11.availableCount, 2);
assert.strictEqual(jan11.colorStatus, 'limited');

// Jan 12: 1 available (bus 1 & 3 booked, bus 2 maintenance)
const jan12 = computeDailyStatus(buses, confirmed, maintenance, pending, '2027-01-12');
assert.strictEqual(jan12.availableCount, 1);
assert.strictEqual(jan12.bookedCount, 2);
assert.strictEqual(jan12.maintenanceCount, 1);
assert.strictEqual(jan12.colorStatus, 'limited');

// Jan 13: 3 available (bus 4 booked)
const jan13 = computeDailyStatus(buses, confirmed, maintenance, pending, '2027-01-13');
assert.strictEqual(jan13.availableCount, 3);

// Range Jan 11–13: NONE of the 4 buses are free across ALL three days!
const rangeResults = buses.map((b) => evaluateBusForRange(b, confirmed, maintenance, '2027-01-11', '2027-01-13'));
assert.strictEqual(rangeResults.filter((r) => r.isAvailable).length, 0);

// Range Jan 10–11: Bus 3 (40) & Bus 4 (49) free for whole range
const range1011 = buses.map((b) => evaluateBusForRange(b, confirmed, maintenance, '2027-01-10', '2027-01-11'));
assert.deepStrictEqual(
  range1011.filter((r) => r.isAvailable).map((r) => r.capacity),
  [40, 49]
);

// 3. Phone validation & normalization
assert.strictEqual(normalizePhone('+91 90614 45958'), '9061445958');
assert.strictEqual(normalizePhone('09061445958'), '9061445958');
assert.strictEqual(isValidMobile('9061445958'), true);
assert.strictEqual(isValidMobile('12345'), false);

// 4. Booking reference & WhatsApp URL encoding
const ref = generateBookingReference();
assert.match(ref, /^PH-\d{8}-[A-Z0-9]{5}$/);

const msg = buildCustomerEnquiryMessage(
  {
    bookingReference: ref,
    pickupLocation: 'Nilambur',
    destination: 'Ooty',
    startDate: parseISODate('2027-01-15'),
    returnDate: parseISODate('2027-01-17'),
    pickupTime: '06:00 AM',
    passengerCount: 38,
    tripCategory: 'COLLEGE_TOUR',
    additionalNotes: 'Window curtains preferred',
    specialRequirements: '',
  },
  { fullName: 'Arjun Nair', mobileNumber: '9876543210', email: '' }
);
assert.ok(msg.includes('PARIS HOLIDAYS – PRIVATE TRAVEL ENQUIRY'));
assert.ok(msg.includes('Status: Pending Owner Confirmation.'));

const url = buildBusinessWhatsAppUrl(msg);
assert.ok(url.startsWith('https://wa.me/919061445958?text='));

const confirmMsg = buildOwnerConfirmationMessage({
  bookingReference: ref,
  customer: { fullName: 'Arjun Nair' },
  bus: buses[2],
  bookingRequest: {
    pickupLocation: 'Nilambur',
    destination: 'Ooty',
    startDate: parseISODate('2027-01-15'),
    returnDate: parseISODate('2027-01-17'),
    pickupTime: '06:00 AM',
  },
});
assert.ok(confirmMsg.includes('PARIS HOLIDAYS – BOOKING CONFIRMED!'));
assert.strictEqual(expandDateRange('2027-01-10', '2027-01-13').length, 4);

console.log('ALL SELF-TESTS PASSED SUCCESSFULLY.');
