import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const adminEmail = (process.env.ADMIN_EMAIL || "admin@taptic.id").trim().toLowerCase();
  const adminUsername = (process.env.ADMIN_USERNAME || "admin").trim().toLowerCase();
  const adminPasswordRaw = process.env.ADMIN_PASSWORD || "admin123";
  const adminPassword = await bcrypt.hash(adminPasswordRaw, 10);

  const admin = await prisma.user.upsert({
    where: { email: adminEmail },
    update: {},
    create: {
      name: "Super Admin",
      username: adminUsername,
      email: adminEmail,
      passwordHash: adminPassword,
      role: "ADMIN",
    },
  });

  console.log("Inisialisasi Super Admin selesai:", admin.email);
  console.log("Segera ubah password melalui menu /profile setelah login pertama.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
