import { Injectable } from "@nestjs/common";

@Injectable()
export class McpService {
  /**
   * Translates a natural‑language prompt into a BrewwQL query.
   * In a future iteration this could be backed by an LLM or a rule‑based parser.
   */
  generateQuery(prompt: string): any {
    const lower = prompt.toLowerCase();

    if (lower.includes("recipe")) {
      return {
        resource: "recipes",
        filters: {},
        pagination: { page: 1, limit: 10 },
      };
    }
    if (lower.includes("batch")) {
      return {
        resource: "batches",
        filters: {},
        pagination: { page: 1, limit: 10 },
      };
    }
    if (lower.includes("container")) {
      return {
        resource: "containers",
        filters: {},
        pagination: { page: 1, limit: 10 },
      };
    }
    if (lower.includes("customer")) {
      return {
        resource: "customers",
        filters: {},
        pagination: { page: 1, limit: 10 },
      };
    }

    // Default fallback – return a generic recipe list query
    return {
      resource: "recipes",
      filters: {},
      pagination: { page: 1, limit: 10 },
    };
  }
}