import { Injectable, Logger } from "@nestjs/common";

export interface DutyRate {
  jurisdiction: string;
  rate: number;
  name: string;
  category: "alcohol" | "consumption" | "production";
}

@Injectable()
export class DutyEngineService {
  private readonly logger = new Logger(DutyEngineService.name);

  // France duty rates for beer (droit d'accise)
  private readonly franceDutyRates: Map<string, DutyRate> = new Map([
    // Small producer regime - reduced rate
    ["small-producer", {
      jurisdiction: "France",
      rate: 0.054, // €0.54 per hectoliter equivalent
      name: "Taxe sur la Biére - Petits Producteurs",
      category: "consumption",
    }],
    // Standard duty rate
    ["standard", {
      jurisdiction: "France",
      rate: 0.146, // €14.6 per hectoliter
      name: "Droit d'accise Standard",
      category: "consumption",
    }],
    // EU duty rates
    ["eu-standard", {
      jurisdiction: "EU",
      rate: 0.20, // 20% ad valorem
      name: "EU Alcohol Duty",
      category: "alcohol"
    }]
  ]);

  /**
   * Get duty rate for a specific jurisdiction and category
   * @param jurisdiction Country or region (e.g., 'France', 'EU')
   * @param category Duty category (alcohol, consumption, production)
   * @returns Duty rate or null if not found
   */
  getDutyRate(
    jurisdiction: string,
    regime: "standard" | "small-producer" = "standard",
    category: "alcohol" | "consumption" | "production" = "consumption",
  ): DutyRate | null {
    // French rates, selected by regime
    if (jurisdiction === "France") {
      const frRate = this.franceDutyRates.get(regime);
      if (frRate) {
        this.logger.debug("French duty rate found: " + regime + ", rate=" + frRate.rate);
        return frRate;
      }
    }

    // Check EU rates
    const euRate = this.franceDutyRates.get("eu-standard");
    if (euRate && euRate.jurisdiction === jurisdiction) {
      this.logger.debug("EU duty rate found: rate=" + euRate.rate);
      return euRate;
    }

    this.logger.warn("Duty rate not found for jurisdiction=" + jurisdiction + ", regime=" + regime);
    return null;
  }

  /**
   * Calculate duty amount for a given quantity and alcohol content
   * @param hectoliters Quantity in hectoliters
   * @param alcoholByVolume Alcohol by volume percentage (e.g., 5 for 5%)
   * @param jurisdiction Country or region
   * @param category Duty category
   * @returns Duty amount
   */
  calculateDutyAmount(
    hectoliters: number,
    alcoholByVolume: number,
    jurisdiction: string,
    category: "alcohol" | "consumption" = "consumption",
  ): number {
    const rate = this.getDutyRate(jurisdiction, "standard", category);
    if (!rate) {
      this.logger.warn("Cannot calculate duty: rate not found for " + jurisdiction);
      return 0;
    }

    // Calculate pure alcohol in hectoliters
    const pureAlcoholHl = hectoliters * (alcoholByVolume / 100);

    // Calculate duty based on rate
    let dutyAmount: number;
    if (category === "alcohol") {
      // Ad valorem duty based on pure alcohol
      dutyAmount = Math.round(pureAlcoholHl * rate.rate * 100) / 100;
    } else {
      // Consumption duty (fixed rate per hectoliter)
      dutyAmount = Math.round(hectoliters * rate.rate * 100) / 100;
    }

    this.logger.debug(
      "Duty calculation: hectoliters=" + hectoliters + ", abv=" + alcoholByVolume + "%, " +
      "jurisdiction=" + jurisdiction + ", rate=" + rate.rate + ", duty=" + dutyAmount
    );
    return dutyAmount;
  }

  /**
   * Get all French duty rates
   * @returns Map of French duty rate keys to rates
   */
  getFranceDutyRates(): Map<string, DutyRate> {
    return this.franceDutyRates;
  }

  /**
   * Get all available duty rates
   * @returns Map of duty rate keys to rates
   */
  getAllDutyRates(): Map<string, DutyRate> {
    const all = new Map<string, DutyRate>();
    for (const [key, rate] of this.franceDutyRates.entries()) {
      all.set(key, rate);
    }
    all.set("eu-standard", this.franceDutyRates.get("eu-standard")!);
    return all;
  }
}
