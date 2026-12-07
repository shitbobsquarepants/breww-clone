# BeerXML Import/Export — Breww Clone

## Overview
BeerXML is an open standard format for exchanging beer recipe and batch data between brewing software applications. This module provides import and export functionality for the Breww Clone.

## Supported BeerXML Features

### Export (Recipe → BeerXML)
- Exports a single recipe version
- Includes all ingredients with quantities and units
- Includes specifications (target OG, FG, ABV, IBU, SRM)
- Includes custom calculations
- Returns JSON format compatible with BeerXML specification

### Import (BeerXML → Recipe)
- Imports new recipe from BeerXML data
- Validates required fields: name, slug, ingredients
- Checks for duplicate slugs within tenant
- Creates new recipe version (version 1)
- Preserves tenant isolation (all recipes belong to a tenant)

## BeerXML Data Structure

### Recipe Object
```json
{
  "recipe": {
    "name": "Recipe Name",
    "slug": "recipe-slug",
    "description": "Optional description",
    "status": "draft|active|obsolete|archived",
    "version": 1,
    "ingredients": [
      {
        "materialId": "optional-material-id",
        "materialName": "Hops Pellets",
        "quantity": 2.5,
        "unit": "kg",
        "stage": "bittering",
        "timing": 60
      }
    ],
    "specifications": {
      "og": 1.055,
      "fg": 1.012,
      "abv": 6.2,
      "ibu": 45,
      "srm": 12
    },
    "customCalculations": {
      "optional": "calculation data"
    }
  }
}
```

### Import Validation
Required fields:
- `recipe.name` - Recipe name
- `recipe.slug` - Unique identifier within tenant
- `recipe.ingredients` - Array of ingredients (min 1)

Optional fields handled gracefully:
- `recipe.description`
- `recipe.status` (defaults to 'draft')
- `recipe.version`
- `recipe.specifications`
- `recipe.customCalculations`

## API Endpoints

### GET /beerxml/recipes/:id
- Returns recipe data formatted for BeerXML export
- Requires authentication and valid tenant role (OWNER or BREWER)

### POST /beerxml/recipes/export/:id
- Exports recipe to BeerXML format
- Returns JSON string formatted as BeerXML
- Requires authentication and valid tenant role

### POST /beerxml/recipes/import
- Imports recipe from BeerXML data
- Validates format and checks for duplicates
- Creates new recipe if valid
- Returns success message and created recipe

### POST /beerxml/recipes/import/preview
- Preview import without creating
- Validates BeerXML format
- Shows what would be imported
- Returns validation result and preview data

## Error Handling

### Validation Errors
```json
{
  "error": "Erreurs de validation BeerXML: Champ name requis, Champ slug requis"
}
```

### Duplicate Recipe
```json
{
  "message": "Une recette avec le slug \"mon-recette\" existe déjà. Impossible d'écraser sans confirmation."
}
```

### Invalid BeerXML Format
```json
{
  "message": "Format BeerXML invalide: champ recipe manquant"
}
```

## BeerXML Service Methods

### `parseBeerXML(input)`
- Parses string or object input
- Returns normalized JSON object
- Throws BadRequestException on parse failure

### `validateBeerXML(beerXMLData)`
- Validates BeerXML structure
- Returns `{ valid: boolean, errors: string[] }`
- Handles both string and object inputs

### `exportRecipe(recipeId, tenantId)`
- Exports recipe to BeerXML format
- Returns JSON string

### `importRecipe(beerXMLData, createdBy, tenantId)`
- Imports recipe from BeerXML
- Creates new recipe version
- Returns created recipe and version

### `findRecipeBySlug(slug, tenantId)`
- Finds recipe by slug within tenant
- Used for duplicate checking

### `getRecipeById(id, tenantId)`
- Gets recipe by ID with tenant filtering

## Frontend Integration

### Import Process
1. User selects BeerXML file
2. File is read and parsed
3. Preview is shown to user
4. User confirms import
5. Data sent to `POST /beerxml/recipes/import`
6. Success/failure feedback shown

### Export Process
1. User selects recipe to export
2. Data fetched from `GET /beerxml/recipes/:id`
3. BeerXML format generated
4. User downloads/uses the file
5. File can be imported into other Brewing software

## Limitations
- Currently supports recipe-level BeerXML only (not batch-level)
- Ingredient materialId is optional (name-based identification)
- Specifications handled as free-form JSON
- No direct mapping to commercial BeerXML versions
- Custom calculations not mapped to standard BeerXML fields