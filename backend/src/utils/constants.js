// Fixed dining time slots. Using discrete, non-overlapping slots keeps the
// availability/conflict logic simple and unambiguous (see README for the
// reasoning). Each slot represents a ~90 minute dining window.
const TIME_SLOTS = [
  '11:00-12:30',
  '12:30-14:00',
  '14:00-15:30',
  '18:00-19:30',
  '19:30-21:00',
  '21:00-22:30',
];

module.exports = { TIME_SLOTS };
