import { Injectable, Logger } from '@nestjs/common';

interface TaxRate {
  jurisdiction: string;
  rate: number;
  name: string;
  category: 'standard' | 'reduced' | 'super-reduced' | 'zero';
}

@Injectable()
export class TaxEngineService {
  private readonly logger = new Logger(TaxEngineService.name);

  // EU VAT rates by country (simplified)
  private readonly euVatRates: Map<string, TaxRate> = new Map([
    // France
    ['FR', { jurisdiction: 'France (EU)', rate: 0.2, name: 'TVA Standard', category: 'standard' }],
    // Germany
    ['DE', { jurisdiction: 'Germany (EU)', rate: 0.19, name: 'Umsatzsteuer', category: 'standard' }],
    // Italy
    ['IT', { jurisdiction: 'Italy (EU)', rate: 0.22, name: 'IVA', category: 'standard' }],
    // Spain
    ['ES', { jurisdiction: 'Spain (EU)', rate: 0.21, name: 'IVA', category: 'standard' }],
    // Belgium
    ['BE', { jurisdiction: 'Belgium (EU)', rate: 0.21, name: 'BTW', category: 'standard' }],
    // Netherlands
    ['NL', { jurisdiction: 'Netherlands (EU)', rate: 0.21, name: 'BTW', category: 'standard' }],
    // Poland
    ['PL', { jurisdiction: 'Poland (EU)', rate: 0.23, name: 'VAT', category: 'standard' }],
    // Sweden
    ['SE', { jurisdiction: 'Sweden (EU)', rate: 0.25, name: 'MOMS', category: 'standard' }],
    // Austria
    ['AT', { jurisdiction: 'Austria (EU)', rate: 0.2, name: 'USt', category: 'standard' }],
    // Portugal
    ['PT', { jurisdiction: 'Portugal (EU)', rate: 0.23, name: 'IVA', category: 'standard' }],
  ]);

  // French specific VAT rates
  private readonly frenchVatRates: Map<string, TaxRate> = new Map([
    // Standard rate (20%)
    ['standard', { jurisdiction: 'France', rate: 0.2, name: 'TVA Standard', category: 'standard' }],
    // Reduced rate (10%) - some food items, some beverages
    ['reduced', { jurisdiction: 'France', rate: 0.1, name: 'TVA Intermédiaire', category: 'reduced' }],
    // Super-reduced rate (5.5%) - most food items, including beer
    ['super-reduced', { jurisdiction: 'France', rate: 0.055, name: 'TVA Réduite', category: 'super-reduced' }],
    // Intermediate rate (7%) - some specific items
    ['intermediate', { jurisdiction: 'France', rate: 0.07, name: 'TVA Intermédiaire', category: 'reduced' }],
  ]);

  /**
   * Get VAT rate for a specific jurisdiction
   * @param countryCode ISO country code (e.g., 'FR', 'DE')
   * @param category VAT category (standard, reduced, super-reduced, zero)
   * @returns Tax rate or null if not found
   */
  getVatRate(countryCode: string, category: 'standard' | 'reduced' | 'super-reduced' | 'zero' = 'standard'): TaxRate | null {
    // First check French specific rates
    const frenchRate = this.frenchVatRates.get(category);
    if (frenchRate) {
      return frenchRate;
    }

    // Then check EU rates
    const euRate = this.euVatRates.get(countryCode);
    if (euRate) {
      return euRate;
    }

    this.logger.warn(`VAT rate not found for country=${countryCode}, category=${category}`);
    return null;
  }

  /**
   * Calculate VAT amount for a given amount
   * @param amount Base amount (net of tax)
   * @param countryCode ISO country code
   * @param category VAT category
   * @returns VAT amount
   */
  calculateVatAmount(
    amount: number,
    countryCode: string,
    category: 'standard' | 'reduced' | 'super-reduced' | 'zero' = 'standard',
  ): number {
    const rate = this.getVatRate(countryCode, category);
    if (!rate) {
      this.logger.warn(`Cannot calculate VAT: rate not found for ${countryCode}/${category}`);
      return 0;
    }
    const vatAmount = Math.round(amount * Number(rate) * 100) / 100; // Round to 2 decimal places
    this.logger.debug(`VAT calculation: amount=${amount}, rate=${rate.rate}, vat=${vatAmount}`);
    return vatAmount;
  }

  /**
   * Calculate total price including VAT
   * @param amount Base amount (net of tax)
   * @param countryCode ISO country code
   * @param category VAT category
   * @returns Total amount including VAT
   */
  calculateTotalWithVat(
    amount: number,
    countryCode: string,
    category: 'standard' | 'reduced' | 'super-reduced' | 'zero' = 'standard',
  ): number {
    const vatAmount = this.calculateVatAmount(amount, countryCode, category);
    const total = Math.round((amount + vatAmount) * 100) / 100;
    this.logger.debug(`Total with VAT: amount=${amount}, vat=${vatAmount}, total=${total}`);
    return total;
  }

  /**
   * Get all available VAT rates
   * @returns Map of country codes to tax rates
   */
  getAllVatRates(): Map<string, TaxRate> {
    return this.euVatRates;
  }

  /**
   * Get French VAT rates
   * @returns Map of French VAT categories to rates
   */
  getFrenchVatRates(): Map<string, TaxRate> {
    return this.frenchVatRates;
  }
}