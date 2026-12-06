# DECISIONS.md — Breww Clone Project

## Reported Choices (per user instructions)

### Mobile Framework
- **Decision**: React Native (Expo) with SQLite offline storage
- **Rationale**: Native capabilities, offline-first, iOS/Android support
- **Status**: Deferred to M3 (per roadmap)

### Duty Jurisdictions
- **Decision**: EU + France (not UK)
- **Rationale**: User explicitly stated "EU and France not UK"
- **Status**: Implemented in M4 (French droit d'accise, EU VAT engine)

### OR-Tools for VRP
- **Decision**: OR-Tools for route optimization (bounded to prevent exponential blowup)
- **Rationale**: Performance guarantee for route optimization
- **Status**: Deferred to M3

### IA Features
- **Decision**: Deferred to M5
- **Rationale**: M5 — Intelligence phase (AI report generator, text → BrewwQL)
- **Status**: Deferred

### Integrations
- **Decision**: Xero, Shopify, Plaato, Tilt, Kegstar, MicroStar, Mailchimp
- **Rationale**: Prioritized integrations per roadmap
- **Status**: M6 — Écosystème phase

### Multi-tenant Strategy
- **Decision**: `tenant_id` column + Row Level Security (RLS) on PostgreSQL
- **Rationale**: Simpler than separate schemas, easier to migrate later
- **Status**: Implemented in M1

### Mobile vs Web Priority
- **Decision**: Web first (M1-M3), Mobile (M3)
- **Rationale**: Web dashboard is the primary interface; mobile apps follow
- **Status**: Web dashboard built; mobile apps deferred

## Reported Choices Summary

| Choice | Decision | Rationale | Status |
|--------|----------|-----------|--------|
| Mobile Framework | React Native (Expo) | Native capabilities, offline-first | Deferred to M3 |
| Duty Jurisdictions | EU + France (not UK) | User explicitly stated this | Implemented in M4 |
| OR-Tools for VRP | OR-Tools (bounded) | Performance guarantee for route optimization | Deferred to M3 |
| IA Features | Deferred to M5 | Part of M5 — Intelligence phase | Deferred |
| Integrations | Xero, Shopify, Plaato, Tilt, Kegstar, MicroStar, Mailchimp | Prioritized per roadmap | M6 — Écosystème |
| Multi-tenant Strategy | `tenant_id` + RLS on PostgreSQL | Simpler than separate schemas | Implemented in M1 |
| Web vs Mobile Priority | Web first, mobile deferred | Web dashboard is the primary interface | M1-M3 Web, M3 Mobile |

## Reported Choices (M1-M3 Completed)

- **M1 — Cœur**: Multi-tenancy, auth/RBAC, UoM conversion, Production module, BrewwQL DSL
- **M2 — Commercial**: Customer hierarchy (mother/child), CRUD endpoints, tenant scoping
- **M3 — Logistique**: Container entity + service + controller, status tracking, scanning
