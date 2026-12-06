"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.parseBrewwQL = parseBrewwQL;
exports.evaluateBrewwQL = evaluateBrewwQL;
function parseBrewwQL(input) {
    const trimmed = input.trim();
    if (!trimmed) {
        return { conditions: [], logicalOperator: 'AND' };
    }
    const parts = trimmed.split(/\s+(AND|OR)\s+/i);
    const logicalOps = [];
    const conditions = [];
    let currentLogical = 'AND';
    for (let i = 0; i < parts.length; i++) {
        const part = parts[i].trim();
        const upper = part.toUpperCase();
        if (upper === 'AND' || upper === 'OR') {
            currentLogical = upper;
            logicalOps.push(currentLogical);
            continue;
        }
        const condition = parseCondition(part);
        if (condition) {
            conditions.push(condition);
        }
    }
    return { conditions, logicalOperator: currentLogical };
}
function parseCondition(input) {
    const trimmed = input.trim();
    if (!trimmed)
        return null;
    const match = trimmed.match(/^(\w[\w\.]*)\s*(=|!=|>=|<=|>|<|LIKE|IN|CONTAINS|IS_NULL|IS_NOT_NULL)\s*(.+)$/i);
    if (!match)
        return null;
    const [, field, rawOp, rawValue] = match;
    const operator = rawOp.toUpperCase();
    let value;
    if (operator === 'IS_NULL' || operator === 'IS_NOT_NULL') {
        value = null;
    }
    else if (operator === 'IN') {
        const listMatch = rawValue.trim().match(/^\((.+)\)$/);
        if (listMatch) {
            value = listMatch[1].split(',').map(s => s.trim().replace(/^['"]|['"]$/g, ''));
        }
        else {
            value = [rawValue.trim().replace(/^['"]|['"]$/g, '')];
        }
    }
    else {
        value = rawValue.trim().replace(/^['"]|['"]$/g, '');
        const num = Number(value);
        if (!isNaN(num) && String(num) === String(value)) {
            value = num;
        }
        if (value === 'true')
            value = true;
        if (value === 'false')
            value = false;
    }
    return { field, operator, value };
}
function evaluateBrewwQL(query, record) {
    if (query.conditions.length === 0)
        return true;
    const results = query.conditions.map(cond => evaluateCondition(cond, record));
    if (query.logicalOperator === 'AND') {
        return results.every(Boolean);
    }
    return results.some(Boolean);
}
function evaluateCondition(cond, record) {
    const fieldValue = record[cond.field];
    switch (cond.operator) {
        case '=': return fieldValue === cond.value;
        case '!=': return fieldValue !== cond.value;
        case '>': return Number(fieldValue) > Number(cond.value);
        case '>=': return Number(fieldValue) >= Number(cond.value);
        case '<': return Number(fieldValue) < Number(cond.value);
        case '<=': return Number(fieldValue) <= Number(cond.value);
        case 'LIKE': {
            const pattern = String(cond.value).toLowerCase();
            const str = String(fieldValue ?? '').toLowerCase();
            return str.includes(pattern.replace(/%/g, ''));
        }
        case 'IN': {
            const list = Array.isArray(cond.value) ? cond.value : [cond.value];
            return list.includes(fieldValue);
        }
        case 'CONTAINS': {
            const str = String(fieldValue ?? '').toLowerCase();
            return str.includes(String(cond.value).toLowerCase());
        }
        case 'IS_NULL': return fieldValue === null || fieldValue === undefined;
        case 'IS_NOT_NULL': return fieldValue !== null && fieldValue !== undefined;
        default: return false;
    }
}
//# sourceMappingURL=brewwql.js.map