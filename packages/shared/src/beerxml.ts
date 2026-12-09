export interface BeerXMLIngredient {
  materialId: string;
  materialName: string;
  quantity: number;
  unit: string;
  stage: string;
  timing: number;
}

export interface BeerXMLRecipe {
  name: string;
  slug: string;
  description?: string;
  status?: string;
  version: number;
  ingredients: BeerXMLIngredient[];
  specifications: Record<string, unknown>;
  customCalculations?: Record<string, unknown>;
}

export interface BeerXMLBatch {
  name: string;
  recipeId: string;
  vesselId?: string;
  plannedVolume: number;
  plannedVolumeUnit: string;
  status?: string;
}