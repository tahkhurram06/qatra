// Limits shared by the report form and the server.

export const MAX_NOTE = 500;

/** Keeps photos small, so uploads are quick and the database stays light. */
export const MAX_PHOTO_CHARS = 900_000;
/** A photo as the app sends it: a JPEG written out as text. */
export const PHOTO = /^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+={0,2}$/;

export const KARACHI_CENTER = { lat: 24.8607, lng: 67.0011 };

/** How far the maps can be dragged: Karachi and a little around it. */
export const MAP_LIMITS: [[number, number], [number, number]] = [
  [24.4, 66.3],
  [25.6, 67.9],
];

/** A generous box around Karachi. */
export function isInKarachi(lat: number, lng: number) {
  return lat >= 24.6 && lat <= 25.4 && lng >= 66.6 && lng <= 67.6;
}
