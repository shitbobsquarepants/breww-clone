import { Module } from "@nestjs/common";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { TypeOrmModule } from "@nestjs/typeorm";
import { EventEmitterModule } from "@nestjs/event-emitter";
import { TenantsModule } from "./tenants/tenants.module";
import { AuthModule } from "./auth/auth.module";
import { CommonModule } from "./common/common.module";
import { ProductionModule } from "./production/production.module";
import { CustomersModule } from "./customers/customers.module";
import { Customer } from "./customers/customer.entity";
import { Container } from "./containers/container.entity";
import { ContainerService } from "./containers/container.service";
import { ContainerController } from "./containers/container.controller";
import { CustomersService } from "./customers/customers.service";
import { CustomersController } from "./customers/customers.controller";

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: [".env.development.local", ".env.development", ".env.example"],
    }),
    TypeOrmModule.forFeature([Customer, Container]),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (config: ConfigService) => ({
        type: "postgres",
        host: config.get("DB_HOST") || "localhost",
        port: parseInt(config.get("DB_PORT") || "5432", 10),
        username: config.get("DB_USERNAME") || "breww",
        password: config.get("DB_PASSWORD") || "breww_dev_password",
        database: config.get("DB_DATABASE") || "breww",
        entities: ["**/*.entity.ts", "**/*.entity.js"],
        synchronize: process.env.NODE_ENV !== "production",
        logging: process.env.NODE_ENV === "development",
      ),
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
    CustomersModule,
  ],
  providers: [ContainerService, CustomersService],
  controllers: [ContainerController, CustomersController],
)
export class AppModule {}