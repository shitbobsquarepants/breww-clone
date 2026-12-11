import { computeCostPerUnit, computeWeightedAverage } from "./batch-cost.service";

describe("BatchCost — fonctions pures", () => {
  it("coût unitaire", () => {
    expect(computeCostPerUnit(100, 50)).toBe(2);
  });
  it("quantité nulle -> null", () => {
    expect(computeCostPerUnit(100, 0)).toBeNull();
  });
  it("moyenne pondérée", () => {
    expect(computeWeightedAverage([{ totalCost: 100, totalQuantity: 50 }, { totalCost: 300, totalQuantity: 50 }])).toBe(4);
  });
  it("moyenne vide -> 0", () => {
    expect(computeWeightedAverage([])).toBe(0);
  });
});
