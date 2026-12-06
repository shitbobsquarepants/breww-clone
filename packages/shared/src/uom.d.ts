export type Dimension = 'volume' | 'mass' | 'count' | 'length' | 'time' | 'temperature';
export interface Unit {
    code: string;
    name: string;
    dimension: Dimension;
    toBase: number;
    fromBase: number;
    precision: number;
}
export declare const UOM_REGISTRY: Record<string, Unit>;
export declare function convertUoM(value: number, fromUnit: string, toUnit: string): number | null;
export declare function getBaseUnit(dimension: Dimension): string;
export declare function areCompatible(u1: string, u2: string): boolean;
