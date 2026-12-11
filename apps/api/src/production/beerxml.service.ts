import { Injectable, BadRequestException, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository, DataSource } from "typeorm";
import { Recipe, RecipeVersion } from "./recipe.entity";
import { convertUoM } from "@breww/shared";

@Injectable()
export class BeerXMLService {
  constructor(
    @InjectRepository(Recipe) private recipeRepo: Repository<Recipe>,
    @InjectRepository(RecipeVersion) private recipeVersionRepo: Repository<RecipeVersion>,
    private dataSource: DataSource,
  ) {}

  // Get recipe by ID with tenant filtering
  async getRecipeById(id: string, tenantId: string) {
    const recipe = await this.recipeRepo.findOne({ where: { id, tenantId } });
    if (!recipe) throw new NotFoundException("Recette non trouvée");
    return recipe;
  }

  // Find recipe by slug with tenant filtering
  async findRecipeBySlug(slug: string, tenantId: string) {
    return this.recipeRepo.findOne({ where: { slug, tenantId } });
  }

  // Parse BeerXML string/JSON into a structured object
  parseBeerXML(input: string | any): any {
    // Handle string input - try to parse as XML manually
    // For now, assume input is already a parsed object (from JSON)
    if (typeof input === "string") {
      try {
        return JSON.parse(input);
      } catch {
        throw new BadRequestException("Impossible de parser le fichier BeerXML");
      }
    }
    return input;
  }

  async exportRecipe(recipeId: string, tenantId: string) {
    const recipe = await this.recipeRepo.findOne({ where: { id: recipeId, tenantId }, relations: ["versions"] });
    if (!recipe) throw new NotFoundException("Recette non trouvée");

    const version = recipe.versions[recipe.versions.length - 1];
    if (!version) throw new NotFoundException("Aucune version de recette");

    // Map recipe to BeerXML format
    const beerXML = {
      recipe: {
        name: recipe.name,
        slug: recipe.slug,
        description: recipe.description,
        status: recipe.status,
        version: version.version,
        ingredients: version.ingredients?.map((ing) => ({
          materialId: ing.materialId,
          materialName: ing.materialName,
          quantity: ing.quantity,
          unit: ing.unit,
          stage: ing.stage || "general",
          timing: ing.timing || 0,
        })) || [],
        specifications: version.specifications || {},
        customCalculations: version.customCalculations || {},
      },
    };

    // Return as string for BeerXML compatibility
    return JSON.stringify(beerXML, null, 2);
  }

  async importRecipe(beerXMLData: any, createdBy: string, tenantId: string) {
    // Parse input if it's a string
    let data = beerXMLData;
    if (typeof beerXMLData === "string") {
      data = this.parseBeerXML(beerXMLData);
    }

    // Validate BeerXML structure
    if (!data?.recipe) {
      throw new BadRequestException("Format BeerXML invalide : champ \"recipe\" manquant");
    }

    const recipeData = data.recipe;

    // Check if recipe with same slug exists for this tenant
    const existing = await this.recipeRepo.findOne({ where: { slug: recipeData.slug, tenantId } });
    if (existing) {
      throw new BadRequestException(
        `Une recette avec le slug "${recipeData.slug}" existe déjà. Impossible d'écraser sans confirmation.`,
      );
    }

    // Transform BeerXML to internal recipe format
    const ingredients = recipeData.ingredients?.map((ing: any) => ({
      materialId: ing.materialId || "",
      materialName: ing.materialName || recipeData.name || "Unknown",
      quantity: ing.quantity || 0,
      unit: ing.unit || "L",
      stage: ing.stage || "general",
      timing: ing.timing || 0,
    })) || [];

    const specifications = recipeData.specifications || {};
    const customCalculations = recipeData.customCalculations || {};

    // Create new recipe
    const recipe = this.recipeRepo.create({
      name: recipeData.name,
      slug: recipeData.slug,
      description: recipeData.description,
      status: recipeData.status || "draft",
      version: 1,
      ingredients,
      specifications,
      customCalculations,
      tenantId,
    });

    const savedRecipe = await this.recipeRepo.save(recipe);

    // Create version 1
    const version = this.recipeVersionRepo.create({
      recipeId: savedRecipe.id,
      version: 1,
      createdBy,
      ingredients,
      specifications,
      customCalculations,
    });

    await this.recipeVersionRepo.save(version);

    // Update recipe version pointer
    savedRecipe.version = 1;
    await this.recipeRepo.save(savedRecipe);

    return {
      recipe: savedRecipe,
      version,
      message: "Recette importée avec succès depuis BeerXML",
    };
  }

  validateBeerXML(beerXMLData: any) {
    const errors: string[] = [];

    // Handle string input
    let data = beerXMLData;
    if (typeof beerXMLData === "string") {
      try {
        data = JSON.parse(beerXMLData);
      } catch {
        errors.push("Impossible de parser le fichier BeerXML");
        return { valid: false, errors };
      }
    }

    if (!data?.recipe) {
      errors.push("Champ \"recipe\" requis manquant");
      return { valid: false, errors };
    }

    const r = data.recipe;
    if (!r.name) errors.push("Champ \"name\" requis");
    if (!r.slug) errors.push("Champ \"slug\" requis");
    if (!r.ingredients || !Array.isArray(r.ingredients)) errors.push("Champ \"ingredients\" requis et doit être un tableau");
    if (r.ingredients && r.ingredients.length === 0) errors.push("Au moins un ingrédient requis");

    // Validate each ingredient
    if (r.ingredients) {
      r.ingredients.forEach((ing: any, idx: number) => {
        if (!ing.materialName) errors.push(`Ingrédient ${idx + 1} : nom manquant`);
        if (ing.quantity === undefined || ing.quantity === null) errors.push(`Ingrédient ${idx + 1} : quantité requise`);
        if (!ing.unit) errors.push(`Ingrédient ${idx + 1} : unité requise`);
      });
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }
}