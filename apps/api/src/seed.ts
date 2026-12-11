import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module";
import { TenantsService } from "./tenants/tenants.service";

async function main() {
  const app = await NestFactory.createApplicationContext(AppModule, { logger: ["error"] });
  const tenants = app.get(TenantsService, { strict: false });
  const r = await tenants.createTenant({
    name: "Brasserie Test",
    ownerEmail: "owner@test.com",
    ownerPassword: "Test1234!",
  });
  console.log("tenantId =", r.tenant.id);
  await app.close();
}
main().catch((e) => { console.error(e); process.exit(1); });
