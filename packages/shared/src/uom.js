"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.UOM_REGISTRY = void 0;
exports.convertUoM = convertUoM;
exports.getBaseUnit = getBaseUnit;
exports.areCompatible = areCompatible;
exports.UOM_REGISTRY = {
    L: { code: 'L', name: 'Liter', dimension: 'volume', toBase: 1, fromBase: 1, precision: 2 },
    ML: { code: 'ML', name: 'Milliliter', dimension: 'volume', toBase: 0.001, fromBase: 1000, precision: 2 },
    HL: { code: 'HL', name: 'Hectoliter', dimension: 'volume', toBase: 100, fromBase: 0.01, precision: 2 },
    M3: { code: 'M3', name: 'Cubic meter', dimension: 'volume', toBase: 1000, fromBase: 0.001, precision: 4 },
    KG: { code: 'KG', name: 'Kilogram', dimension: 'mass', toBase: 1, fromBase: 1, precision: 3 },
    G: { code: 'G', name: 'Gram', dimension: 'mass', toBase: 0.001, fromBase: 1000, precision: 3 },
    T: { code: 'T', name: 'Tonne', dimension: 'mass', toBase: 1000, fromBase: 0.001, precision: 4 },
    PCS: { code: 'PCS', name: 'Piece', dimension: 'count', toBase: 1, fromBase: 1, precision: 0 },
    CASE: { code: 'CASE', name: 'Case', dimension: 'count', toBase: 1, fromBase: 1, precision: 0 },
    KEG: { code: 'KEG', name: 'Keg', dimension: 'count', toBase: 1, fromBase: 1, precision: 0 },
};
function convertUoM(value, fromUnit, toUnit) {
    const from = exports.UOM_REGISTRY[fromUnit];
    const to = exports.UOM_REGISTRY[toUnit];
    if (!from || !to)
        return null;
    if (from.dimension !== to.dimension)
        return null;
    const baseValue = value * from.toBase;
    return baseValue * to.fromBase;
}
function getBaseUnit(dimension) {
    switch (dimension) {
        case 'volume': return 'L';
        case 'mass': return 'KG';
        case 'count': return 'PCS';
        default: return 'PCS';
    }
}
function areCompatible(u1, u2) {
    const a = exports.UOM_REGISTRY[u1];
    const b = exports.UOM_REGISTRY[u2];
    return Boolean(a && b && a.dimension === b.dimension);
}
//# sourceMappingURL=uom.js.map