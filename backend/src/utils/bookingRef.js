const crypto = require('crypto');
const { todayISODate } = require('./dateUtils');

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function randomToken(length = 5) {
  const bytes = crypto.randomBytes(length);
  let out = '';
  for (let i = 0; i < length; i += 1) {
    out += ALPHABET[bytes[i] % ALPHABET.length];
  }
  return out;
}

function generateBookingReference() {
  const datePart = todayISODate().replace(/-/g, '');
  return `PH-${datePart}-${randomToken(5)}`;
}

module.exports = {
  generateBookingReference,
};
