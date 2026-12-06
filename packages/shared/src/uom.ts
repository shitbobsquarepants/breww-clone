/**
 * Unit of Measure (UoM) — Breww Clone
 *
 * Critical early complexity: all stock quantities are normalized to a base
 * unit per dimension. Conversions between units within the same dimension
 * are handled here.
 */

export type Dimension = 'volume' | 'mass' | 'count' | 'length' | 'time' | 'temperature';

export interface Unit {
  code: string;
  name: string;
  dimension: Dimension;
  /** Conversion factor to the base unit of this dimension */
  toBase: number;
  /** Conversion factor from the base unit to this unit */
  fromBase: number;
  /** Display precision (decimals) */
  precision: number;
}

/**
 * Base unit definitions per dimension.
 * Base units:
 * - volume: liter (L)
 * - mass: kilogram (kg)
 * - count: piece (pcs)
 */
export const UOM_REGISTRY: Record<string, Unit> = {
  // Volume
  L:   { code: 'L', name: 'Liter', dimension: 'volume', toBase: 1, fromBase: 1, precision: 2 },
  ML:  { code: 'ML', name: 'Milliliter', dimension: 'volume', toBase: 0.001, fromBase: 1000, precision: 2 },
  HL:  { code: 'HL', name: 'Hectoliter', dimension: 'volume', toBase: 100, fromBase: 0.01, precision: 2 },
  M3:  { code: 'M3', name: 'Cubic meter', dimension: 'volume', toBase: 1000, fromBase: 0.001, precision: 4 },
  // Mass
  KG:  { code: 'KG', name: 'Kilogram', dimension: 'mass', toBase: 1, fromBase: 1, precision: 3 },
  G:   { code: 'G', name: 'Gram', dimension: 'mass', toBase: 0.001, fromBase: 1000, precision: 3 },
  T:   { code: 'T', name: 'Tonne', dimension: 'mass', toBase: 1000, fromBase: 0.001, precision: 4 },
  // Count
  PCS: { code: 'PCS', name: 'Piece', dimension: 'count', toBase: 1, fromBase: 1, precision: 0 },
  CASE: { code: 'CASE', name: 'Case', dimension: 'count', toBase: 1, fromBase: 1, precision: 0 },
  KEG: { code: 'KEG', name: 'Keg', dimension: 'count', toBase: 1, fromBase: 1, precision: 0 },
};

/**
 * Convert a quantity from one unit to another within the same dimension.
 * Returns null if units are incompatible (different dimensions).
 */
export function convertUoM(
  value: number,
  fromUnit: string,
  toUnit: string,
): number | null {
  const from = UOM_REGISTRY[fromUnit];
  const to = UOM_REGISTRY[toUnit];

  if (!from || !to) return null;
  if (from.dimension !== to.dimension) return null;

  const baseValue = value * from.toBase;
  return baseValue * to.fromBase;
}

/**
 * Get the base unit code for a given dimension.
 */
export function getBaseUnit(dimension: Dimension): string {
  switch (dimension) {
    case 'volume': return 'L';
    case 'mass': return 'KG';
    case 'count': return 'PCS';
    default: return 'PCS';
  }
}

/**
 * Check if two units are compatible (same dimension).
 */
export function areCompatible(u1: string, u2: string): boolean {
  const a = UOM_REGISTRY[u1];
  const b = UOM_REGISTRY[u2];
  return Boolean(a && b && a.dimension === b.dimension);
}