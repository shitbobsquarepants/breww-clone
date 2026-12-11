import { Test, TestingModule } from "@nestjs/testing";
import { INestApplication, HttpStatus } from "@nestjs/common";
import request from "supertest";
import { AppModule } from "../../app.module";

describe("Finance Duty Calculation E2E", () => {
  let app: INestApplication;

  beforeAll(async () => {
    const module: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = module.createNestApplication();
    // Set baseURL for supertest to match the app's prefix
    app.setGlobalPrefix("/api/v1");
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it("should calculate duty amount via POST /finance/duty/calculate", async () => {
    // First login to get a token
    const loginRes = await request(app.getHttpServer())
      .post("/api/v1/auth/login")
      .send({ email: "owner@test.com", password: "Test1234!" });
    expect(loginRes.status).toBe(HttpStatus.OK);
    const token = loginRes.body.accessToken;

    // Then call the duty calculation endpoint
    const res = await request(app.getHttpServer())
      .post("/api/v1/finance/duty/calculate")
      .set("Authorization", "Bearer " + token)
      .send({ hectoliters: 100, alcoholByVolume: 5, jurisdiction: "France", category: "alcohol" });

    expect(res.status).toBe(HttpStatus.OK);
    expect(res.body.dutyAmount).toBeDefined();
    expect(typeof res.body.dutyAmount).toBe("number");
  });
});