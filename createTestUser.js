import prisma from "./src/db.js";
import bcrypt from "bcryptjs";

const main = async () => {
  const hashedPassword = await bcrypt.hash("password123", 10);

  const user = await prisma.user.create({
    data: {
      name: "Test User",
      email: "test@example.com",
      passwordHash: hashedPassword, // <-- use this field
    },
  });

  console.log("Test user created:", user);
};

main()
  .catch((e) => console.error(e))
  .finally(async () => {
    await prisma.$disconnect();
  });
