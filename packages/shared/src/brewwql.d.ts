export type BrewwQLOperator = '=' | '!=' | '>' | '>=' | '<' | '<=' | 'LIKE' | 'IN' | 'CONTAINS' | 'IS_NULL' | 'IS_NOT_NULL';
export interface BrewwQLCondition {
    field: string;
    operator: BrewwQLOperator;
    value: unknown;
}
export interface BrewwQLQuery {
    conditions: BrewwQLCondition[];
    logicalOperator: 'AND' | 'OR';
}
export declare function parseBrewwQL(input: string): BrewwQLQuery;
export declare function evaluateBrewwQL(query: BrewwQLQuery, record: Record<string, unknown>): boolean;
