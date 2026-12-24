// Limits shared by the report form and the server.

export const MAX_NOTE = 500;

/** Keeps photos small, so uploads are quick and the database stays light. */
export const MAX_PHOTO_CHARS = 900_000;

export const KARACHI_CENTER = { lat: 24.8607, lng: 67.0011 };

/** A generous box around Karachi. */
export function isInKarachi(lat: number, lng: number) {
  return lat >= 24.6 && lat <= 25.4 && lng >= 66.6 && lng <= 67.6;
}
