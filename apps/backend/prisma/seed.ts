import {
  PrismaClient,
  UserRole,
  SubscriptionPlan,
  BillingCycle,
  SubscriptionStatus,
  OrderStatus,
  Prisma,
} from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  // Create admin tenant
  const adminTenant = await prisma.tenant.upsert({
    where: { slug: 'courierflow-admin' },
    update: {},
    create: {
      name: 'CourierFlow Admin',
      slug: 'courierflow-admin',
      plan: SubscriptionPlan.PRO,
      status: 'ACTIVE',
      settings: {
        smsNotifications: true,
        autoBookCourier: false,
      },
    },
  });

  console.log('Admin tenant created:', adminTenant.id);

  // Create admin user
  const adminPassword = await bcrypt.hash('admin123', 10);
  const adminUser = await prisma.user.upsert({
    where: { email: 'admin@courierflow.bd' },
    update: {},
    create: {
      email: 'admin@courierflow.bd',
      password: adminPassword,
      name: 'System Admin',
      phone: '+8801XXXXXXXXX',
      role: UserRole.ADMIN,
      emailVerified: true,
      tenantId: adminTenant.id,
    },
  });

  console.log('Admin user created:', adminUser.id);

  // Create demo seller tenant
  const demoTenant = await prisma.tenant.upsert({
    where: { slug: 'demo-shop' },
    update: {},
    create: {
      name: 'Demo Fashion Shop',
      slug: 'demo-shop',
      plan: SubscriptionPlan.GROWTH,
      status: 'ACTIVE',
      settings: {
        smsNotifications: true,
        autoBookCourier: false,
        defaultCourier: 'pathao',
      },
    },
  });

  console.log('Demo tenant created:', demoTenant.id);

  // Create demo seller user
  const sellerPassword = await bcrypt.hash('seller123', 10);
  const sellerUser = await prisma.user.upsert({
    where: { email: 'seller@demo.com' },
    update: {},
    create: {
      email: 'seller@demo.com',
      password: sellerPassword,
      name: 'Demo Seller',
      phone: '+8801XXXXXXXXX',
      role: UserRole.SELLER,
      emailVerified: true,
      tenantId: demoTenant.id,
    },
  });

  console.log('Demo seller created:', sellerUser.id);

  // Create demo subscription
  await prisma.subscription.upsert({
    where: {
      id: 'demo-subscription',
    },
    update: {},
    create: {
      id: 'demo-subscription',
      tenantId: demoTenant.id,
      plan: SubscriptionPlan.GROWTH,
      status: SubscriptionStatus.ACTIVE,
      price: 999.00,
      billingCycle: BillingCycle.MONTHLY,
      currentPeriodStart: new Date(),
      currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    },
  });

  console.log('Demo subscription created');

  // Create sample orders
  const sampleOrders: Prisma.OrderUncheckedCreateInput[] = [
    {
      tenantId: demoTenant.id,
      userId: sellerUser.id,
      customerName: 'Rahim Ahmed',
      customerPhone: '+8801712345678',
      customerAddress: 'House 15, Road 3, Dhanmondi, Dhaka',
      productName: 'Premium Cotton T-Shirt',
      quantity: 2,
      codAmount: 1200.0,
      productPrice: 600.0,
      status: OrderStatus.DELIVERED,
    },
    {
      tenantId: demoTenant.id,
      userId: sellerUser.id,
      customerName: 'Fatima Khan',
      customerPhone: '+8801812345678',
      customerAddress: 'Flat 4B, Block C, Gulshan, Dhaka',
      productName: 'Designer Jeans',
      quantity: 1,
      codAmount: 2500.0,
      productPrice: 2500.0,
      status: OrderStatus.SHIPPED,
    },
    {
      tenantId: demoTenant.id,
      userId: sellerUser.id,
      customerName: 'Kamal Hossain',
      customerPhone: '+8801912345678',
      customerAddress: 'Shop 12, Mirpur 10, Dhaka',
      productName: 'Casual Shirt',
      quantity: 3,
      codAmount: 1800.0,
      productPrice: 600.0,
      status: OrderStatus.PENDING,
    },
    {
      tenantId: demoTenant.id,
      userId: sellerUser.id,
      customerName: 'Nasreen Akter',
      customerPhone: '+8801612345678',
      customerAddress: 'House 45, Uttara Sector 7, Dhaka',
      productName: 'Ladies Kurti',
      quantity: 2,
      codAmount: 1500.0,
      productPrice: 750.0,
      status: OrderStatus.PACKED,
    },
    {
      tenantId: demoTenant.id,
      userId: sellerUser.id,
      customerName: 'Jamal Uddin',
      customerPhone: '+8801512345678',
      customerAddress: 'Shop 8, Bashundhara City, Dhaka',
      productName: 'Formal Pants',
      quantity: 1,
      codAmount: 2200.0,
      productPrice: 2200.0,
      status: OrderStatus.RETURNED,
    },
  ];

  for (const orderData of sampleOrders) {
    await prisma.order.create({ data: orderData });
  }

  console.log('Sample orders created');

  console.log('Seeding completed successfully!');
}

main()
  .catch((e) => {
    console.error('Seeding error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
