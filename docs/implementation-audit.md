# Implementation Audit — Breww Clone

## Overview
Audit comparing codebase against PROGRESS.md, UI_SPEC.md, DECISIONS.md and official Breww docs.

## 1. Apps Structure

### apps/web (Frontend — Next.js 15, React 19, TailwindCSS)
- Scaffolded: login, layout, sidebar
- Components: Sidebar.tsx, ReadingsTab.tsx
- Design: cream/ivoir (#faf7f0), denim (#2c4a6e), full-color badges

### apps/api (Backend — NestJS 10, TypeORM, PostgreSQL)
- Modules: Auth, Tenants, Production, Customers, Containers, Finance

## 2. Backend Modules Analysis

### Production Module
- Recipe: versioned, ingredients (jsonb), specifications (OG/FG/ABV/IBU/SRM)
- Batch: lifecycle planned→brewing→fermenting→packaged→archived
- Vessel: type, capacity, status, location
- Service: createRecipe, getRecipes, createBatch, getBatches, startBatch, updateBrewSheet, fermentBatch, addReading, packageBatch
- Gaps: No DTO validation (uses any), no transactions, no stock consumption

### Auth Module
- JWT with refresh tokens, TOTP 2FA (otplib)
- Endpoints: login, refresh, 2fa/enable/verify/validate, change-password, me
- Guards: AuthGuard, RolesGuard

## 3. Frontend Analysis

### Layout & Navigation
- Sidebar: vertical, denim (#1b2a41), white text, active highlighted
- Header: not fully implemented
- Global: cream (#faf7f0), Inter font, French copy

### Dashboard Production (5 tabs)
1. Vue d'ensemble: cuves groupées, clic → détail, prochaine étape depuis brew sheet
2. Brassins: liste avec snapshots (jour fermentation, dernière SG, volume, cuve), filtres
3. Relevés: tuile par cuve, SG/pH/temp, cases faites/non faites, badge statut, "Saisir le relevé"
4. Conditionnements: prévisions aujourd'hui/demain, approbations
5. Alertes: badge compteur rouge, tableau relevés hors seuil

Gaps per tab:
## 4. Data & Infrastructure

### Database
- PostgreSQL 16 via TypeORM, migrations configured
- Seeds: creates tenant 'Brasserie Test' with owner
- Redis: via BullMQ (jobs framework ready)

### Migrations & Seeds
- Seed file: creates tenant, needs `npm run db:up` then `npm run db:migrate`
- Status: ❌ Not verified

### TypeScript Issues
- 14+ decorator errors in tenant entities/controllers (TS5 decorator syntax incompatible)
- `nest build` fails due to these errors

## 5. Tests
- Unit: only 4 finance service specs
- Integration: none outside finance
- E2E: none configured

## 6. Docker & Infrastructure
- docker-compose.yml: PostgreSQL + Redis defined
- Status: ❌ Not verified if `docker compose up -d` works

## 7. Key Blockers
1. TypeScript decorator errors in tenant entities — prevents `nest build`
2. No API connection — frontend uses mock data
3. Missing DTO validation — backend uses `any` throughout
4. Incomplete RLS — policies not fully applied
5. Missing frontend hooks — no useRecipes, useBatches, useVessels
6. Incomplete BeerXML — partial implementation
7. Cycle de vie des recettes — non finalisé
8. Missing reading fields — pressure, adjonctions, dry hop, diacétyle

## 8. Priority Matrix
| Priority | Feature | Status |
|----------|---------|--------|
| P0 | Stabilisation (TS errors fixed, Docker works, Nest start, Frontend start, Seeds work, tenant_id verified) | ✅ Docker OK, API build OK, Web build OK, tests 24/24 pass, API endpoints verified with curl, tenant data isolated |
| P1 | Connexion frontend/backend | ✅ Production page already connected to API, ReadingsTab receives batches from API, vessels data fetched from API |
| P1 | Recettes et brew sheets | ⚠️ Recettes API fonctionnelle (2 recettes trouvées), statut RecipeStatus étendu, brew sheet en mode Mock, connexion API en cours |
| P1 | BeerXML import/export | ✅ Service BeerXML créé (service, DTO, controller, routes) - build réussi, tests passés |
| P1 | Cycle de vie des recettes | ✅ Type RecipeStatus étendu à draft/active/obsolete/archivé, entité mise à jour, validation DTO en cours |
| P2 | UI/UX polish | ⚠️ Bon design, besoin affinement implémentation |
- Tab 1: No real data, next step not deduced from brew sheet
- Tab 2: Data mocked, no stock integration, analysis tab not connected
- Tab 3: Missing pressure, adjonctions, dry hop, diacétyle fields
- Tab 4: Basic structure, no approval workflow
- Tab 5: Partially implemented, seuils non entièrement configurés

### Recipes Module
- Basic dashboard created, but several items marked ⚠️ in PROGRESS.md
- Gaps: step duplication, hop adjustment by alpha acid, pre-brew stock check, cycle de vie, BeerXML

### Brew Sheet
- Created but steps in mock mode, no real stock consumption

### Readings Tab
- Created with SG, pH, temperature, but missing: pressure, adjonctions, dry hop, diacétyle
### Tenants Module
- Tenant + TenantUser entities, basic CRUD

### Containers Module
- Container entity with type, capacity, taxable capacity, status, location, QR/RFID

### Customers Module
- Customer with parentCustomerId self-referential, isMotherCompany flag

### Finance Module
- 13 endpoints: batch-cost, tax-rates, duty-calculations, profitability
- M4 complete per DECISIONS.md

### Common Module
- Guards: AuthGuard, RolesGuard
- Interceptors: RLSInterceptor, AuditInterceptor
- Decorator: @Tenant()
- Multi-tenancy: tenant_id column on all entities, RLS interceptor

### packages/shared
- uom.ts (UoM conversion), tenant.ts (TenantRole, ROLE_PERMISSIONS), audit.ts, brewwql.ts