import prisma from "../db.js";

/**
 * Fetch all swappable slots (not owned by current user)
 */
export const getSwappableSlots = async (req, res) => {
  try {
    const slots = await prisma.event.findMany({
      where: { status: "SWAPPABLE", NOT: { ownerId: req.user.id } },
    });
    res.json(slots);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch swappable slots" });
  }
};

/**
 * Create a swap request
 */
export const createSwapRequest = async (req, res) => {
  const { mySlotId, theirSlotId } = req.body;
  const io = req.app.get("io");

  try {
    const mySlot = await prisma.event.findUnique({ where: { id: mySlotId } });
    const theirSlot = await prisma.event.findUnique({
      where: { id: theirSlotId },
    });

    if (!mySlot || !theirSlot)
      return res.status(400).json({ error: "Slot not found" });

    if (mySlot.ownerId !== req.user.id)
      return res.status(403).json({ error: "Not your slot" });

    if (mySlot.status !== "SWAPPABLE" || theirSlot.status !== "SWAPPABLE")
      return res.status(400).json({ error: "Slots not swappable" });

    const swapRequest = await prisma.$transaction([
      prisma.swapRequest.create({
        data: {
          requesterId: req.user.id,
          responderId: theirSlot.ownerId,
          mySlotId,
          theirSlotId,
          status: "PENDING",
        },
      }),
      prisma.event.update({
        where: { id: mySlotId },
        data: { status: "SWAP_PENDING" },
      }),
      prisma.event.update({
        where: { id: theirSlotId },
        data: { status: "SWAP_PENDING" },
      }),
    ]);

    // ✅ Emit socket event
    io.emit("swapRequestCreated", { mySlotId, theirSlotId });

    res.json({ message: "Swap request created" });
  } catch (err) {
    res.status(500).json({ error: "Failed to create swap request" });
  }
};

/**
 * Respond to a swap request
 */
export const respondSwap = async (req, res) => {
  const { requestId } = req.params;
  const { accept } = req.body;
  const io = req.app.get("io");

  try {
    const swap = await prisma.swapRequest.findUnique({
      where: { id: requestId },
    });
    if (!swap) return res.status(404).json({ error: "Swap not found" });

    if (swap.responderId !== req.user.id)
      return res.status(403).json({ error: "Not authorized" });

    if (swap.status !== "PENDING")
      return res.status(400).json({ error: "Already responded" });

    if (accept) {
      await prisma.$transaction([
        prisma.event.update({
          where: { id: swap.mySlotId },
          data: { ownerId: swap.responderId, status: "BUSY" },
        }),
        prisma.event.update({
          where: { id: swap.theirSlotId },
          data: { ownerId: swap.requesterId, status: "BUSY" },
        }),
        prisma.swapRequest.update({
          where: { id: requestId },
          data: { status: "ACCEPTED", resolvedAt: new Date() },
        }),
      ]);
      io.emit("swapRequestUpdated", { id: requestId, status: "ACCEPTED" });
      res.json({ message: "Swap accepted" });
    } else {
      await prisma.$transaction([
        prisma.event.update({
          where: { id: swap.mySlotId },
          data: { status: "SWAPPABLE" },
        }),
        prisma.event.update({
          where: { id: swap.theirSlotId },
          data: { status: "SWAPPABLE" },
        }),
        prisma.swapRequest.update({
          where: { id: requestId },
          data: { status: "REJECTED", resolvedAt: new Date() },
        }),
      ]);
      io.emit("swapRequestUpdated", { id: requestId, status: "REJECTED" });
      res.json({ message: "Swap rejected" });
    }
  } catch (err) {
    res.status(500).json({ error: "Failed to respond to swap" });
  }
};

/**
 * Fetch all swap requests for current user
 */
export const getAllSwapRequests = async (req, res) => {
  try {
    const incoming = await prisma.swapRequest.findMany({
      where: { responderId: req.user.id },
      include: { requester: true, mySlot: true, theirSlot: true },
    });

    const outgoing = await prisma.swapRequest.findMany({
      where: { requesterId: req.user.id },
      include: { responder: true, mySlot: true, theirSlot: true },
    });

    res.json({
      incoming,
      outgoing,
    });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch swap requests" });
  }
};
