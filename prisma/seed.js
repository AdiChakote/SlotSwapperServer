import prisma from "../src/db.js";
import bcrypt from "bcryptjs";

async function main() {
  console.log("Seeding database...");

  // --- Users (upsert to avoid duplicates) ---
  const passwordHash = await bcrypt.hash("password123", 10);

  const userA = await prisma.user.upsert({
    where: { email: "usera@example.com" },
    update: {},
    create: { name: "User A", email: "usera@example.com", passwordHash },
  });

  const userB = await prisma.user.upsert({
    where: { email: "userb@example.com" },
    update: {},
    create: { name: "User B", email: "userb@example.com", passwordHash },
  });

  // --- Events ---
  const event1 = await prisma.event.upsert({
    where: { id: 1 },
    update: {
      title: "Team Meeting",
      startTime: new Date("2025-11-05T10:00:00"),
      endTime: new Date("2025-11-05T11:00:00"),
      status: "SWAPPABLE",
      ownerId: userA.id,
    },
    create: {
      title: "Team Meeting",
      startTime: new Date("2025-11-05T10:00:00"),
      endTime: new Date("2025-11-05T11:00:00"),
      status: "SWAPPABLE",
      ownerId: userA.id,
    },
  });

  const event2 = await prisma.event.upsert({
    where: { id: 2 },
    update: {
      title: "Focus Block",
      startTime: new Date("2025-11-06T14:00:00"),
      endTime: new Date("2025-11-06T15:00:00"),
      status: "SWAPPABLE",
      ownerId: userB.id,
    },
    create: {
      title: "Focus Block",
      startTime: new Date("2025-11-06T14:00:00"),
      endTime: new Date("2025-11-06T15:00:00"),
      status: "SWAPPABLE",
      ownerId: userB.id,
    },
  });

  // --- Dummy Swap Request ---
  await prisma.swapRequest.upsert({
    where: { id: 1 },
    update: {},
    create: {
      requesterId: userA.id,
      responderId: userB.id,
      mySlotId: event1.id,
      theirSlotId: event2.id,
      status: "PENDING",
    },
  });

  // Update events to SWAP_PENDING
  await prisma.event.update({
    where: { id: event1.id },
    data: { status: "SWAP_PENDING" },
  });

  await prisma.event.update({
    where: { id: event2.id },
    data: { status: "SWAP_PENDING" },
  });

  console.log("Seeding completed safely with dummy swap request!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
