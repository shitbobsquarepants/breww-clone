import {
  Injectable,
  NotFoundException,
  ConflictException,
  ForbiddenException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository, DataSource } from "typeorm";
import { Tenant } from "./tenant.entity";
import { TenantUser } from "./tenant-user.entity";
import { TenantRole } from "@breww/shared";
import * as bcrypt from "bcryptjs";

@Injectable()
export class TenantsService {
  constructor(
    @InjectRepository(Tenant)
    private tenantRepo: Repository<Tenant>,
    @InjectRepository(TenantUser)
    private tenantUserRepo: Repository<TenantUser>,
    private dataSource: DataSource,
  ) {}

  async createTenant(data: {
    name: string;
    ownerEmail: string;
    ownerPassword: string;
  }) {
    // Bootstrap guard: only allow creating the first tenant anonymously
    const existing = await this.tenantRepo.count();
    if (existing > 0) {
      throw new ForbiddenException("Tenant already initialized. Tenant creation requires authentication.");
    }

    return this.dataSource.transaction(async manager => {
      const tenant = manager.create(Tenant, {
        name: data.name,
        plan: "starter",
        isActive: true,
      });
      const savedTenant = await manager.save(tenant);

      const passwordHash = await bcrypt.hash(data.ownerPassword, 12);
      const owner = manager.create(TenantUser, {
        tenantId: savedTenant.id,
        email: data.ownerEmail,
        role: "owner",
        isActive: true,
        emailVerified: false,
        twoFactorEnabled: false,
        passwordHash,
      });
      await manager.save(owner);

      return { tenant: savedTenant, owner };
    });
  }

  async findAll() {
    return this.tenantRepo.find({ where: { isActive: true } });
  }

  async findOne(id: string) {
    const tenant = await this.tenantRepo.findOne({ where: { id } });
    if (!tenant) throw new NotFoundException("Tenant not found");
    return tenant;
  }

  async findUserByEmail(tenantId: string, email: string) {
    return this.tenantUserRepo.findOne({ where: { tenantId, email } });
  }

  async getPermissions(tenantId: string, userId: string) {
    const user = await this.tenantUserRepo.findOne({
      where: { id: userId, tenantId },
    });
    if (!user) throw new NotFoundException("User not found");
    return { role: user.role, permissions: [] }; // Permissions resolved by RolesGuard
  }
}