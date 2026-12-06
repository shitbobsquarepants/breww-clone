import { BatchCostService } from './batch-cost.service';

describe('BatchCostService', () => {
  let s: BatchCostService;
  beforeEach(() => { s = new BatchCostService(); });

  it('cost per unit of a lot', () => {
    s.recordLot('A', 100, 50);
    expect(s.calculateCostPerUnit('A')).toBe(2);
  });
  it('unknown lot returns null', () => {
    expect(s.calculateCostPerUnit('nope')).toBeNull();
  });
  it('zero quantity returns 0', () => {
    s.recordLot('Z', 100, 0);
    expect(s.calculateCostPerUnit('Z')).toBe(0);
  });
  it('overall average', () => {
    s.recordLot('A', 100, 50);
    s.recordLot('B', 300, 50);
    expect(s.calculateOverallAverage()).toBe(4);
  });
  it('overall average is 0 with no lots', () => {
    expect(s.calculateOverallAverage()).toBe(0);
  });
  it('getCostPerUnit falls back to the average for unknown lots', () => {
    s.recordLot('A', 100, 50);
    expect(s.getCostPerUnit('nope')).toBe(2);
  });
  it('total cost and quantity', () => {
    s.recordLot('A', 100, 50);
    s.recordLot('B', 300, 50);
    expect(s.getTotalQuantity()).toBe(100);
    expect(s.getTotalCost()).toBe(400);
  });
});
