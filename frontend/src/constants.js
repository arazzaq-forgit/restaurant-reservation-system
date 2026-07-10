// Mirrors backend/src/utils/constants.js — kept in sync manually since the
// frontend and backend are separate deployables.
export const TIME_SLOTS = [
  '11:00-12:30',
  '12:30-14:00',
  '14:00-15:30',
  '18:00-19:30',
  '19:30-21:00',
  '21:00-22:30',
];

export const todayStr = () => new Date().toISOString().slice(0, 10);
