import Event from "../models/Event.js";
import Review from "../models/Review.js";

const escapeRegex = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const EVENT_FIELDS = [
  "title",
  "description",
  "category",
  "venue",
  "city",
  "date",
  "price",
  "imageUrl",
  "totalSeats",
];

const pickEventFields = (body) =>
  Object.fromEntries(EVENT_FIELDS.filter((k) => body[k] !== undefined).map((k) => [k, body[k]]));

export const getEvents = async (req, res) => {
  try {
    const { search, category, city } = req.query;
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit) || 9, 1), 50);

    const filter = {};
    if (req.query.includePast !== "true") {
      filter.date = { $gte: new Date() };
    }
    if (search) {
      filter.title = { $regex: escapeRegex(search), $options: "i" };
    }
    if (category) filter.category = category;
    if (city) filter.city = { $regex: `^${escapeRegex(city)}$`, $options: "i" };

    const total = await Event.countDocuments(filter);
    const found = await Event.find(filter)
      .sort({ date: 1 })
      .skip((page - 1) * limit)
      .limit(limit);

    const stats = await Review.aggregate([
      { $match: { event: { $in: found.map((e) => e._id) } } },
      { $group: { _id: "$event", average: { $avg: "$rating" }, count: { $sum: 1 } } },
    ]);
    const byEvent = new Map(stats.map((s) => [String(s._id), s]));

    const events = found.map((e) => {
      const s = byEvent.get(String(e._id));
      return {
        ...e.toObject(),
        rating: s
          ? { average: Math.round(s.average * 10) / 10, count: s.count }
          : { average: 0, count: 0 },
      };
    });

    res.json({ events, page, pages: Math.ceil(total / limit), total });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getEventById = async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) {
      return res.status(404).json({ message: "Event not found" });
    }
    res.json(event);
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(404).json({ message: "Event not found" });
    }
    res.status(500).json({ message: error.message });
  }
};

export const createEvent = async (req, res) => {
  try {
    const event = await Event.create({ ...pickEventFields(req.body), createdBy: req.user._id });
    res.status(201).json(event);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const updateEvent = async (req, res) => {
  try {
    const event = await Event.findByIdAndUpdate(req.params.id, pickEventFields(req.body), {
      new: true,
      runValidators: true,
    });
    if (!event) {
      return res.status(404).json({ message: "Event not found" });
    }
    res.json(event);
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(404).json({ message: "Event not found" });
    }
    res.status(400).json({ message: error.message });
  }
};

export const deleteEvent = async (req, res) => {
  try {
    const event = await Event.findByIdAndDelete(req.params.id);
    if (!event) {
      return res.status(404).json({ message: "Event not found" });
    }
    await Review.deleteMany({ event: event._id });
    res.json({ message: "Event deleted" });
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(404).json({ message: "Event not found" });
    }
    res.status(500).json({ message: error.message });
  }
};
