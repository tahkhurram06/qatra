// Limits shared by the tanker form and the server.

export const GALLONS = [1000, 2000, 3000, 5000];

export const MAX_NAME = 60;
export const MAX_AREA = 60;
export const MAX_ADDRESS = 200;
/** Rupees. Only stops typing mistakes. */
export const MAX_PRICE = 100_000;

/** Suggestions only; any area can be typed. */
export const AREAS = [
  "Baldia Town",
  "Clifton",
  "DHA",
  "Gulistan-e-Johar",
  "Gulshan-e-Iqbal",
  "Keamari",
  "Korangi",
  "Landhi",
  "Liaquatabad",
  "Lyari",
  "Malir",
  "Naya Nazimabad",
  "New Karachi",
  "North Karachi",
  "North Nazimabad",
  "Orangi Town",
  "PECHS",
  "Saddar",
  "Shah Faisal Colony",
  "Surjani Town",
];

/** "+92 300-1234567" and "0300 1234567" both become "03001234567". */
export function normalizePhone(input: string): string | null {
  if (!/^[\d\s()+-]+$/.test(input)) return null;
  let digits = input.replace(/\D/g, "");
  if (digits.startsWith("0092")) digits = digits.slice(2);
  if (digits.startsWith("92")) digits = "0" + digits.slice(2);
  return /^0\d{9,10}$/.test(digits) ? digits : null;
}
