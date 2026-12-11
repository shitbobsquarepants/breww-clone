import { Module } from "@nestjs/common";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { TypeOrmModule } from "@nestjs/typeorm";
import { EventEmitterModule } from "@nestjs/event-emitter";
import { TenantsModule } from "./tenants/tenants.module";
import { AuthModule } from "./auth/auth.module";
import { CommonModule } from "./common/common.module";
import { ProductionModule } from "./production/production.module";
import { FinanceModule } from "./finance/finance.module";
import { CustomersModule } from "./customers/customers.module";
import { InventoryModule } from "./inventory/inventory.module";
import { ContainerModule } from "./containers/containers.module";
import { BrewwqlModule } from "./brewwql/brewwql.module";
import { McpModule } from "./mcp/mcp.module";


@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: [".env.development.local", ".env.development", ".env.example"],
    }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (config: ConfigService) => ({
        type: "postgres",
        host: config.get("DB_HOST") || "localhost",
        port: parseInt(config.get("DB_PORT") || "5432", 10),
        username: config.get("DB_USERNAME") || "breww",
        password: config.get("DB_PASSWORD") || "breww_dev_password",
        database: config.get("DB_DATABASE") || "breww",
        entities: [__dirname + "/**/*.entity.js"],
        synchronize: process.env.NODE_ENV !== "production",
        logging: process.env.NODE_ENV === "development",
      }),
      inject: [ConfigService],
    }),
    EventEmitterModule.forRoot({
      wildcard: true,
      delimiter: ".",
      maxListeners: 50,
    }),
    TenantsModule,
    AuthModule,
    CommonModule,
    ProductionModule,
    FinanceModule,
    CustomersModule,
    ContainerModule,
    BrewwqlModule,
    InventoryModule,
  ],
})
export class AppModule {}
