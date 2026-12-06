import { DutyEngineService } from './duty-engine.service';

describe('DutyEngineService', () => {
  let service: DutyEngineService;

  beforeEach(() => {
    service = new DutyEngineService();
  });

  it('is defined', () => {
    expect(service).toBeDefined();
  });

  it('returns France duty rates', () => {
    const rates = service.getFranceDutyRates();
    expect(rates.size).toBeGreaterThan(0);
    expect(rates.has('standard')).toBe(true);
  });

  it('finds a duty rate for France', () => {
    const rate = service.getDutyRate('France', 'consumption');
    expect(rate).not.toBeNull();
    expect(rate?.jurisdiction).toBe('France');
  });
});
