import { ProfitabilityService } from './profitability.service';

describe('ProfitabilityService', () => {
  const s = new ProfitabilityService();
  it('profit per unit', () => expect(s.calculateProfitPerUnit(100, 60, 10)).toBe(4));
  it('profit per unit with 0 units', () => expect(s.calculateProfitPerUnit(100, 60, 0)).toBe(0));
  it('break-even', () => expect(s.calculateBreakEvenQuantity(1000, 2, 4)).toBe(500));
  it('never breaks even', () => expect(s.calculateBreakEvenQuantity(1000, 5, 4)).toBe(Infinity));
  it('margin by channel', () => {
    const m = s.calculateMarginByChannel(new Map([['bar', { revenue: 200, cost: 150 }]]));
    expect(m.get('bar')?.marginPercent).toBe(25);
  });
  it('metrics default to 0', () => {
    const r = s.calculateMetrics('p', 'P', new Date(), new Date(), new Map(), new Map());
    expect(r.profit).toBe(0);
  });
});
