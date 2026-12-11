import { DutyEngineService } from "./duty-engine.service";

describe("DutyEngineService", () => {
  let service: DutyEngineService;

  beforeEach(() => {
    service = new DutyEngineService();
  });

  it("is defined", () => {
    expect(service).toBeDefined();
  });

  it("returns France duty rates", () => {
    const rates = service.getFranceDutyRates();
    expect(rates.size).toBeGreaterThan(0);
    expect(rates.has("standard")).toBe(true);
  });

  it("selects regime", () => {
    expect(service.getDutyRate("France")?.rate).toBe(0.146);
    expect(service.getDutyRate("France", "small-producer")?.rate).toBe(0.054);
  });
  it("finds a duty rate for France", () => {
    const rate = service.getDutyRate("France");
    expect(rate).not.toBeNull();
    expect(rate?.jurisdiction).toBe("France");
  });
});
