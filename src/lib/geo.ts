interface Place {
  lat: number;
  lng: number;
}

/** Metres between two points; accurate enough across one city. */
export function distance(a: Place, b: Place) {
  const rad = Math.PI / 180;
  const x = (b.lng - a.lng) * rad * Math.cos(((a.lat + b.lat) / 2) * rad);
  const y = (b.lat - a.lat) * rad;
  return Math.hypot(x, y) * 6_371_000;
}
