import prisma from "../db.js";

export const getEvents = async (req, res) => {
  try {
    const events = await prisma.event.findMany({
      where: { ownerId: req.user.id },
    });
    res.json(events);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch events" });
  }
};

export const createEvent = async (req, res) => {
  const { title, startTime, endTime, status } = req.body;
  try {
    const event = await prisma.event.create({
      data: {
        title,
        startTime: new Date(startTime),
        endTime: new Date(endTime),
        status,
        ownerId: req.user.id,
      },
    });
    res.json(event);
  } catch (err) {
    res.status(500).json({ error: "Failed to create event" });
  }
};

export const updateEvent = async (req, res) => {
  const { id } = req.params;
  const { title, startTime, endTime, status } = req.body;

  try {
    const event = await prisma.event.updateMany({
      where: { id, ownerId: req.user.id },
      data: {
        title,
        startTime: new Date(startTime),
        endTime: new Date(endTime),
        status,
      },
    });
    res.json(event);
  } catch (err) {
    res.status(500).json({ error: "Failed to update event" });
  }
};

export const deleteEvent = async (req, res) => {
  const { id } = req.params;
  try {
    await prisma.event.deleteMany({
      where: { id, ownerId: req.user.id },
    });
    res.json({ message: "Event deleted" });
  } catch (err) {
    res.status(500).json({ error: "Failed to delete event" });
  }
};
