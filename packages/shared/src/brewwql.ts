/**
 * BrewwQL — Domain Specific Language for filtering/querying
 * Independent module with its own grammar and tests.
 *
 * Grammar (simplified):
 *   expr := term (AND term)*
 *   term := field OP value
 *   field := identifier
 *   OP := = | != | > | >= | < | <= | LIKE | IN | CONTAINS
 *   value := string | number | boolean | null | '(' list ')'
 *
 * Example: "abv > 5.0 AND status = fermenting AND vessel IN (cuve-1, cuve-2)"
 */

export type BrewwQLOperator =
  | '=' | '!=' | '>' | '>=' | '<' | '<='
  | 'LIKE' | 'IN' | 'CONTAINS' | 'IS_NULL' | 'IS_NOT_NULL';

export interface BrewwQLCondition {
  field: string;
  operator: BrewwQLOperator;
  value: unknown;
}

export interface BrewwQLQuery {
  conditions: BrewwQLCondition[];
  logicalOperator: 'AND' | 'OR';
}

/**
 * Parse a BrewwQL string into a structured query.
 * This is the parser entry point — kept independent for testing.
 */
export function parseBrewwQL(input: string): BrewwQLQuery {
  const trimmed = input.trim();
  if (!trimmed) {
    return { conditions: [], logicalOperator: 'AND' };
  }

  // Split by AND/OR (case-insensitive, word boundaries)
  const parts = trimmed.split(/\s+(AND|OR)\s+/i);
  const logicalOps: string[] = [];
  const conditions: BrewwQLCondition[] = [];

  let currentLogical: 'AND' | 'OR' = 'AND';

  for (let i = 0; i < parts.length; i++) {
    const part = parts[i].trim();
    const upper = part.toUpperCase();

    if (upper === 'AND' || upper === 'OR') {
      currentLogical = upper as 'AND' | 'OR';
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

/**
 * Parse a single condition like "field = value" or "field IN (a, b, c)"
 */
function parseCondition(input: string): BrewwQLCondition | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  // Match field OP value
  const match = trimmed.match(/^(\w[\w\.]*)\s*(=|!=|>=|<=|>|<|LIKE|IN|CONTAINS|IS_NULL|IS_NOT_NULL)\s*(.+)$/i);

  if (!match) return null;

  const [, field, rawOp, rawValue] = match;
  const operator = rawOp.toUpperCase() as BrewwQLOperator;

  let value: unknown;

  if (operator === 'IS_NULL' || operator === 'IS_NOT_NULL') {
    value = null;
  } else if (operator === 'IN') {
    // Parse list: (a, b, c)
    const listMatch = rawValue.trim().match(/^\((.+)\)$/);
    if (listMatch) {
      value = listMatch[1].split(',').map(s => s.trim().replace(/^['"]|['"]$/g, ''));
    } else {
      value = [rawValue.trim().replace(/^['"]|['"]$/g, '')];
    }
  } else {
    // Strip quotes
    value = rawValue.trim().replace(/^['"]|['"]$/g, '');
    // Try number
    const num = Number(value);
    if (!isNaN(num) && String(num) === String(value)) {
      value = num;
    }
    // Try boolean
    if (value === 'true') value = true;
    if (value === 'false') value = false;
  }

  return { field, operator, value };
}

/**
 * Evaluate a BrewwQL query against a record.
 * Used for in-memory filtering (e.g., materialized view pre-filtering).
 */
export function evaluateBrewwQL(query: BrewwQLQuery, record: Record<string, unknown>): boolean {
  if (query.conditions.length === 0) return true;

  const results = query.conditions.map(cond => evaluateCondition(cond, record));

  if (query.logicalOperator === 'AND') {
    return results.every(Boolean);
  }
  return results.some(Boolean);
}

function evaluateCondition(cond: BrewwQLCondition, record: Record<string, unknown>): boolean {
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