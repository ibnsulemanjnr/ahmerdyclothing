// prisma/seed.ts
// Always creates the admin, categories and delivery methods.
// With DEMO_MODE=true it also adds sample products, a demo customer and sample orders.
import {
  LengthUnit,
  OrderPaymentMethod,
  OrderStatus,
  PrismaClient,
  ProductStatus,
  ProductType,
  UserRole,
} from "@prisma/client";

const prisma = new PrismaClient();

/** NGN naira to kobo (minor units). */
const kobo = (naira: number) => Math.round(naira * 100);

const CATEGORIES = [
  { name: "Fabrics", slug: "fabrics" },
  { name: "Ready-made", slug: "ready-made" },
  { name: "Caps", slug: "caps" },
  { name: "Shoes", slug: "shoes" },
];

const SHIPPING = [
  { id: "default-shipping", name: "Standard Delivery", fee: 2500 },
  { id: "express-shipping", name: "Express Delivery", fee: 5000 },
  { id: "showroom-pickup", name: "Showroom Pickup", fee: 0 },
];

type SampleVariant = { sku: string; size?: string; color?: string; stock: number; price?: number };
type SampleProduct = {
  slug: string;
  title: string;
  type: ProductType;
  category: string;
  price: number;
  featured?: boolean;
  description: string;
  variants: SampleVariant[];
};

const sizes = (prefix: string, color: string, list: string[], stock = 8): SampleVariant[] =>
  list.map((size) => ({ sku: `${prefix}-${size}`, size, color, stock }));

const PRODUCTS: SampleProduct[] = [
  {
    slug: "agbada-ivory",
    title: "Ivory Grand Agbada",
    type: ProductType.READY_MADE,
    category: "ready-made",
    price: 185000,
    featured: true,
    description:
      "A flowing three-piece agbada in soft ivory with tonal gold embroidery. Made for weddings, Sallah and every day that deserves an entrance.",
    variants: sizes("AGB-IVR", "Ivory", ["M", "L", "XL"], 5),
  },
  {
    slug: "senator-emerald",
    title: "Emerald Senator Set",
    type: ProductType.READY_MADE,
    category: "ready-made",
    price: 68000,
    featured: true,
    description:
      "A sharply cut senator top and trouser in deep emerald, finished with a hand-guided brass-tone placket.",
    variants: sizes("SEN-EMR", "Emerald", ["S", "M", "L", "XL"]),
  },
  {
    slug: "kaftan-clay",
    title: "Terracotta Kaftan",
    type: ProductType.READY_MADE,
    category: "ready-made",
    price: 52000,
    description: "An easy full-length kaftan in warm terracotta with cream neckline embroidery.",
    variants: sizes("KAF-CLY", "Terracotta", ["M", "L", "XL"]),
  },
  {
    slug: "kaftan-midnight",
    title: "Midnight Kaftan",
    type: ProductType.READY_MADE,
    category: "ready-made",
    price: 58000,
    featured: true,
    description: "A midnight kaftan with restrained gold detail. Dresses up quickly for evenings.",
    variants: sizes("KAF-MID", "Midnight", ["M", "L", "XL"]),
  },
  {
    slug: "adire-indigo",
    title: "Indigo Adire Cotton",
    type: ProductType.FABRIC,
    category: "fabrics",
    price: 6500,
    featured: true,
    description: "Breathable cotton in an indigo resist-dye pattern. Sold per yard.",
    variants: [{ sku: "FAB-ADI-YD", color: "Indigo", stock: 120 }],
  },
  {
    slug: "lace-champagne",
    title: "Champagne Lace",
    type: ProductType.FABRIC,
    category: "fabrics",
    price: 14500,
    description: "Fine champagne lace with a repeating floral motif. Sold per yard.",
    variants: [{ sku: "FAB-LACE-YD", color: "Champagne", stock: 60 }],
  },
  {
    slug: "cashmere-olive",
    title: "Olive Cashmere Blend",
    type: ProductType.FABRIC,
    category: "fabrics",
    price: 11000,
    description:
      "A smooth cashmere-blend suiting in olive with a quiet herringbone. Sold per yard.",
    variants: [{ sku: "FAB-CSH-YD", color: "Olive", stock: 4 }],
  },
  {
    slug: "cap-emerald",
    title: "Emerald Embroidered Cap",
    type: ProductType.CAP,
    category: "caps",
    price: 18500,
    featured: true,
    description: "A structured cap with dense geometric embroidery in brass-tone thread.",
    variants: sizes("CAP-EMR", "Emerald", ["22", "23", "24"], 10),
  },
  {
    slug: "cap-wine",
    title: "Wine Embroidered Cap",
    type: ProductType.CAP,
    category: "caps",
    price: 17500,
    description: "The classic embroidered cap in a rich wine tone.",
    variants: sizes("CAP-WIN", "Wine", ["22", "23", "24"], 6),
  },
  {
    slug: "loafer-velvet",
    title: "Emerald Velvet Loafers",
    type: ProductType.SHOE,
    category: "shoes",
    price: 45000,
    featured: true,
    description: "Velvet loafers with a stitched brass-tone ornament and cushioned footbed.",
    variants: sizes("LOA-VEL", "Emerald", ["41", "42", "43", "44"], 4),
  },
  {
    slug: "slipper-leather",
    title: "Tan Leather Slides",
    type: ProductType.SHOE,
    category: "shoes",
    price: 26000,
    description: "Hand-finished leather slides with contrast stitching.",
    variants: sizes("SLD-TAN", "Brown", ["41", "42", "43", "44"], 7),
  },
];

const DEMO_ADDRESS = {
  fullName: "Demo Customer",
  phone: "+234 800 000 0001",
  country: "NG",
  state: "Kano",
  city: "Kano",
  addressLine1: "12 Sample Close",
};

async function seedProducts(categoryIds: Map<string, string>) {
  for (const [index, p] of PRODUCTS.entries()) {
    const isFabric = p.type === ProductType.FABRIC;
    // `update: {}` keeps whatever the admin has changed since the first seed.
    const product = await prisma.product.upsert({
      where: { slug: p.slug },
      update: {},
      create: {
        slug: p.slug,
        title: p.title,
        type: p.type,
        status: ProductStatus.PUBLISHED,
        description: p.description,
        basePriceKobo: kobo(p.price),
        isFeatured: p.featured ?? false,
        createdAt: new Date(Date.now() - index * 60_000),
        categories: { connect: [{ id: categoryIds.get(p.category)! }] },
        images: {
          create: [{ url: `/demo/${p.slug}.jpg`, altText: p.title, sortOrder: 0, isPrimary: true }],
        },
      },
    });

    for (const v of p.variants) {
      await prisma.productVariant.upsert({
        where: { sku: v.sku },
        update: {},
        create: {
          productId: product.id,
          sku: v.sku,
          title: isFabric ? "Per yard" : `${v.size} / ${v.color}`,
          size: v.size,
          color: v.color,
          unit: isFabric ? LengthUnit.YARD : null,
          minQty: isFabric ? "1.00" : null,
          qtyStep: isFabric ? "0.50" : null,
          priceKobo: kobo(v.price ?? p.price),
          inventory: { create: { quantity: v.stock, lowStockAt: isFabric ? 10 : 3 } },
        },
      });
    }
  }
}

async function seedOrders(userId: string) {
  if ((await prisma.order.count()) > 0) return;

  const samples = [
    { status: OrderStatus.DELIVERED, daysAgo: 9, lines: [["AGB-IVR-L", 1]] },
    {
      status: OrderStatus.DELIVERED,
      daysAgo: 6,
      lines: [
        ["CAP-EMR-23", 2],
        ["FAB-ADI-YD", 6],
      ],
    },
    { status: OrderStatus.SHIPPED, daysAgo: 3, lines: [["LOA-VEL-43", 1]] },
    {
      status: OrderStatus.PROCESSING,
      daysAgo: 1,
      lines: [
        ["SEN-EMR-M", 1],
        ["CAP-WIN-23", 1],
      ],
    },
    { status: OrderStatus.PENDING_PAYMENT, daysAgo: 0, lines: [["KAF-MID-L", 1]] },
  ] as const;

  const shipping = SHIPPING[0];

  for (const [index, sample] of samples.entries()) {
    const delivered = sample.status === OrderStatus.DELIVERED;
    const createdAt = new Date(Date.now() - sample.daysAgo * 86_400_000 - 3_600_000);

    const items = [];
    for (const [sku, quantity] of sample.lines) {
      const variant = await prisma.productVariant.findUniqueOrThrow({
        where: { sku },
        include: { product: true },
      });
      items.push({
        productId: variant.productId,
        variantId: variant.id,
        productType: variant.product.type,
        title: variant.product.title,
        sku,
        quantity,
        unitPriceKobo: variant.priceKobo,
        lineTotalKobo: variant.priceKobo * quantity,
      });
      // Delivered orders have left stock; open orders are holding it.
      await prisma.inventory.update({
        where: { variantId: variant.id },
        data: delivered
          ? { quantity: { decrement: quantity } }
          : { reserved: { increment: quantity } },
      });
    }

    const subtotalKobo = items.reduce((sum, i) => sum + i.lineTotalKobo, 0);
    const totalKobo = subtotalKobo + kobo(shipping.fee);

    await prisma.order.create({
      data: {
        userId,
        status: sample.status,
        paymentMethod: OrderPaymentMethod.CASH_ON_DELIVERY,
        paymentStatus: delivered ? "PAID" : "UNPAID",
        amountPaidKobo: delivered ? totalKobo : 0,
        paidAt: delivered ? createdAt : null,
        subtotalKobo,
        shippingKobo: kobo(shipping.fee),
        totalKobo,
        shippingMethodId: shipping.id,
        shippingMethodSnapshot: {
          id: shipping.id,
          name: shipping.name,
          feeKobo: kobo(shipping.fee),
        },
        addressSnapshot: DEMO_ADDRESS,
        createdAt,
        items: { create: items },
        payments: {
          create: {
            provider: "CASH_ON_DELIVERY",
            status: delivered ? "PAID" : "INITIALIZED",
            reference: `cod_sample_${index + 1}`,
            amountKobo: totalKobo,
            paidAt: delivered ? createdAt : null,
            createdAt,
          },
        },
      },
    });
  }
}

async function main() {
  // Passwordless: the admin signs in with Google (or an email link) using this address.
  const adminEmail = (process.env.SEED_ADMIN_EMAIL || "admin@ahmerdyclothing.com")
    .toLowerCase()
    .trim();

  await prisma.user.upsert({
    where: { email: adminEmail },
    update: { role: UserRole.ADMIN, isActive: true },
    create: { email: adminEmail, role: UserRole.ADMIN, fullName: "Ahmerdy Admin" },
  });

  const categoryIds = new Map<string, string>();
  for (const [sortOrder, c] of CATEGORIES.entries()) {
    const row = await prisma.category.upsert({
      where: { slug: c.slug },
      update: {},
      create: { ...c, sortOrder },
    });
    categoryIds.set(c.slug, row.id);
  }

  for (const [sortOrder, m] of SHIPPING.entries()) {
    await prisma.shippingMethod.upsert({
      where: { id: m.id },
      update: {},
      create: { id: m.id, name: m.name, feeKobo: kobo(m.fee), sortOrder },
    });
  }

  if (process.env.DEMO_MODE === "true") {
    await seedProducts(categoryIds);
    const customer = await prisma.user.upsert({
      where: { email: "customer@example.com" },
      update: {},
      create: { email: "customer@example.com", fullName: "Demo Customer" },
    });
    await seedOrders(customer.id);
  }

  console.log("Seed complete");
}

main()
  .catch((e) => {
    console.error("Seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
