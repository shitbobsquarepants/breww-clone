import { TaxEngineService } from './tax-engine.service';

describe('TaxEngineService', () => {
  let s: TaxEngineService;
  beforeEach(() => { s = new TaxEngineService(); });

  it('FR standard = 20%', () => {
    expect(s.getVatRate('FR')?.rate).toBe(0.2);
  });
  it('FR super-reduced = 5.5%', () => {
    expect(s.getVatRate('FR', 'super-reduced')?.rate).toBe(0.055);
  });
  it('DE uses the German rate', () => {
    expect(s.getVatRate('DE')?.rate).toBe(0.19);
  });
  it('unknown country returns null', () => {
    expect(s.getVatRate('XX')).toBeNull();
  });
  it('computes VAT amount', () => {
    expect(s.calculateVatAmount(100, 'FR')).toBe(20);
    expect(s.calculateVatAmount(100, 'FR', 'super-reduced')).toBeCloseTo(5.5, 2);
  });
  it('returns 0 VAT for unknown country', () => {
    expect(s.calculateVatAmount(100, 'XX')).toBe(0);
  });
  it('computes total with VAT', () => {
    expect(s.calculateTotalWithVat(100, 'DE')).toBe(119);
  });
});
