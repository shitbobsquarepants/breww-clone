# Domain Rules — Breww Clone

## Recipe Lifecycle Rules

### Status Transitions
```
draft → active → obsolete (if used in batch)
draft → archived (if no dependencies)
active → obsolete (if used in batch, with warning)
active → archived (if no dependencies)
obsolete → archived (always allowed)
```

### Obsolete Rule
- A recipe can be marked "obsolete" if it's already used in one or more batches
- When a recipe is marked obsolete, all existing batches using it remain accessible
- New batches cannot be created from an obsolete recipe
- Recipe versioning continues (new versions can be created)

### Archive Rule
- A recipe can be archived only if no batches depend on it
- Batches using an archived recipe remain accessible for historical purposes
- Once archived, recipe cannot be reactivated
- Archive action is irreversible

### Mass Ingredient Replacement
- When replacing an ingredient massively:
  - All recipes using the old ingredient are identified
  - User confirms replacement for each recipe
  - New ingredient must have same unit dimension
  - Quantities are preserved (not scaled)
  - Recipe versions are created to track changes

## Beer Rules & Specifications

### Original Gravity (OG)
- Target OG must be > 0
- FG must be < OG
- ABV calculated: `(OG - FG) * 131.25`
- ABV must be within reasonable beer range (0.5% - 20%+)

### International Bitterness Units (IBU)
- IBU target must be >= 0
- IBU depends on hop alpha acid, quantity, boil time
- Formula: `IBU = (alpha_acid % * weight * utilization * 1000) / volume`

### Standard Reference Method (SRM)
- Color range: 0 (straw) to 50+ (very dark)
- Calculated from malt types and quantities
- Beer color styles have typical SRM ranges

## Batch Rules

### Batch Lifecycle
```
planned → brewing → fermenting → packaged → packaged → archived
```

### Batch Status Transitions
- `planned` → `brewing`: When batch start is triggered
- `brewing` → `fermenting`: When fermentation is started (vessel assignment)
- `fermenting` → `packaging`: When fermentation complete and batch ready
- `packaging` → `packaged`: When packaging complete
- `packaged` → `archived`: When batch archived for historical purposes

### Vessel Assignment Rules
- A vessel must be `available` to receive a batch
- Batch vessel assignment changes vessel status to `occupied`
- Vessel can be released when batch moves to next status
- Vessel conflict check before assignment (prevents double-booking)

## Customer & Tenant Rules

### Tenant Isolation
- All data (recipes, batches, vessels, customers) scoped by `tenant_id`
- No cross-tenant data visibility without explicit permission
- RBAC roles control access level within tenant

### Customer Hierarchy
- Mother company can have child customers via `parentCustomerId`
- Child customers visible only to mother company owner/branch users
- Mother company cannot see child-specific data without appropriate role

## Reading & Measurement Rules

### Required Readings per Batch
- SG (Specific Gravity) - density measurement
- pH - acidity level
- Temperature - fermentation temperature

### Optional Readings
- Pressure - for pressurized fermentation
- Adjonctions - additions during brew day
- Dry hop - hop additions during fermentation
- Diacetyle - diacetyl rest and measurements

### Reading Validation
- SG: Must be within reasonable range (1.000 - 1.100+)
- pH: Must be within 2.0 - 4.5 range for beer
- Temperature: Must be within fermentable range (0°C - 40°C+)
- Pressure: Must be >= 0 (gauge pressure)

## Unit of Measure Rules

### Volume Dimensions
- Base unit: Liter (L)
- Sub-units: mL, hL, HL
- Conversion: 1 L = 1000 mL = 0.001 hL

### Mass Dimensions
- Base unit: Kilogram (KG)
- Sub-units: g, t (tonne)
- Conversion: 1 KG = 1000 g = 0.001 t

### Count Dimensions
- Base unit: PCS (pieces)
- Sub-units: CASE, KEG
- Conversion depends on product configuration

## Permission Rules

### Role-Based Access Control
- `owner`: Full access to all features and data within tenant
- `brewer`: Can create recipes, batches, vessels; can record readings
- `sales`: Can view recipes, customers; cannot modify brewing data
- `finance`: Can view batch costs, profitability, taxes; cannot modify brewing data
- `distribution`: Can view containers, transfers; cannot modify brewing data
- `taproom`: Can view basic dashboard info; no modification rights

### Permission Hierarchy
- Owner > Brewer > Sales > Finance > Distribution > Taproom
- Higher role includes all permissions of lower roles within scope
- Permissions pilot display of buttons, not just API access

## UI Rules

### Badge Status Colors
- En retard: `#c0392b` (rouge)
- En cours: `#3b82f6` (bleu)
- À faire: `#d08a14` (ambre)
- Fait: `#4a7c3f` (vert)
- Pas dû: `#6b7280` (gris)
- Désactivé: `#6b7280` (gris)

### State States
- Loading: Full-width message with spinner
- Empty: Message with action button to create first item
- Error: Red-bordered container with error details and retry action
- Success: Green-bordered container with success message

### Navigation Rules
- Sidebar gauche: Fixed, collapsible on mobile
- Header: Fixed top, user menu, site selector
- Onglets contextuels: Haut de chaque dashboard
- Breadcrumbs: Optional, depending on screen size

## Data Integrity Rules

### Tenant Isolation
- `tenant_id` on all entities: Recipe, Batch, Vessel, Customer, Container
- RLS policies auto-applied via TypeORM interceptor
- No cross-tenant queries possible through API
- Seed data includes tenant isolation verification

### Audit Trail
- All create/update operations tracked via `createdAt`/`updatedAt`
- `createdBy` tracked on RecipeVersion and Batch
- AuditInterceptor logs all significant operations
- Data can be filtered by date range for auditing

### Referential Integrity
- Batches must reference valid Recipe (versioned)
- Batches must reference valid Vessel (or null for planned)
- Recipes can be deleted only if no dependent batches
- Cascading deletes prohibited for business-critical data