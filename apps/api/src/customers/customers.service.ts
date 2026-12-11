import {
  Injectable,
  NotFoundException,
  ConflictException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository, DataSource, QueryFailedError } from "typeorm";
import { Customer } from "./customer.entity";
import { TenantUser } from "../tenants/tenant-user.entity";

@Injectable()
export class CustomersService {
  constructor(
    @InjectRepository(Customer)
    private customerRepo: Repository<Customer>,
    private dataSource: DataSource,
  ) {}

  async findAll(tenantId: string) {
    return this.customerRepo.find({
      where: { tenantId, isActive: true },
      order: { name: "ASC" },
    });
  }

  async findOne(id: string, tenantId: string) {
    const customer = await this.customerRepo.findOne({
      where: { id, tenantId },
    });
    if (!customer) throw new NotFoundException("Customer not found");
    return customer;
  }

  async findByTenant(tenantId: string, includeInactive: boolean = false) {
    const where = includeInactive
      ? { tenantId }
      : { tenantId, isActive: true };
    return this.customerRepo.find({ where });
  }

  async create(data: {
    tenantId: string;
    name: string;
    email?: string;
    phone?: string;
    isMotherCompany?: boolean;
    parentCustomerId?: string;
    createdBy?: string;
  }) {
    // Validate parent exists if provided
    if (data.parentCustomerId) {
      await this.dataSource.transaction(async (manager) => {
        const parent = await manager.getRepository(Customer).findOne({
          where: { id: data.parentCustomerId, tenantId: data.tenantId },
        });
        if (!parent) throw new NotFoundException("Parent customer not found");
      });
    }

    const customer = this.customerRepo.create({
      ...data,
      isActive: true,
      isMotherCompany: data.isMotherCompany ?? false,
    });
    return this.customerRepo.save(customer);
  }

  async update(id: string, tenantId: string, data: Partial<Customer>) {
    const customer = await this.findOne(id, tenantId);
    Object.assign(customer, data);
    return this.customerRepo.save(customer);
  }

  async softDelete(id: string, tenantId: string) {
    const customer = await this.findOne(id, tenantId);
    customer.isActive = false;
    customer.isMotherCompany = false; // Cannot deactivate mother company without reparenting
    return this.customerRepo.save(customer);
  }
}