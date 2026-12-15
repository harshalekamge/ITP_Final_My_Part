import mongoose from "mongoose";

const pick = (body, fields) =>
  fields.reduce((acc, f) => (body[f] !== undefined ? { ...acc, [f]: body[f] } : acc), {});

// Small CRUD controller used by the Knowledge Hub and Products (ported from ITP_Final_My_Part).
export const crudController = (Model, fields, label, keys = {}) => ({
  list: async (req, res) => {
    try {
      const filter = {};
      if (req.query.q) {
        const rx = new RegExp(String(req.query.q).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
        filter.$or = fields
          .filter((f) => Model.schema.path(f)?.instance === "String")
          .map((f) => ({ [f]: rx }));
      }
      const items = await Model.find(filter).sort({ createdAt: -1 });
      return res.json({ success: true, items, ...(keys.list ? { [keys.list]: items } : {}) });
    } catch (e) {
      return res.status(500).json({ success: false, message: `Failed to load ${label}.` });
    }
  },
  get: async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid id." });
    }
    const item = await Model.findById(req.params.id);
    if (!item) return res.status(404).json({ success: false, message: `${label} not found.` });
    return res.json({ success: true, item, ...(keys.one ? { [keys.one]: item } : {}) });
  },
  create: async (req, res) => {
    try {
      const item = await Model.create(pick(req.body, fields));
      return res.status(201).json({ success: true, item, ...(keys.one ? { [keys.one]: item } : {}) });
    } catch (e) {
      return res.status(400).json({ success: false, message: e.message });
    }
  },
  update: async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid id." });
    }
    try {
      const item = await Model.findByIdAndUpdate(req.params.id, pick(req.body, fields), {
        new: true,
        runValidators: true,
      });
      if (!item) return res.status(404).json({ success: false, message: `${label} not found.` });
      return res.json({ success: true, item, ...(keys.one ? { [keys.one]: item } : {}) });
    } catch (e) {
      return res.status(400).json({ success: false, message: e.message });
    }
  },
  remove: async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid id." });
    }
    const item = await Model.findByIdAndDelete(req.params.id);
    if (!item) return res.status(404).json({ success: false, message: `${label} not found.` });
    return res.json({ success: true, message: `${label} deleted.` });
  },
});

export const escapeRegex = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
