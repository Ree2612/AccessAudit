import { recordActivity } from '../services/activity.service.js';
import { notFound, pagination, sendList } from '../utils/http.js';

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function createCrudController({ Model, entityType, searchable, filterFields, populate, transformList, removeRecord, removeAction = 'deleted' }) {
  return {
    async list(request, response) {
      const { page, limit, skip } = pagination(request);
      const query = {};
      for (const field of filterFields) {
        if (typeof request.query[field] === 'string' && request.query[field]) query[field] = request.query[field];
      }
      if (request.query.search) {
        const pattern = new RegExp(escapeRegex(String(request.query.search).slice(0, 100)), 'i');
        query.$or = searchable.map((field) => ({ [field]: pattern }));
      }
      const [data, total] = await Promise.all([
        Model.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit).populate(populate ?? ''),
        Model.countDocuments(query)
      ]);
      sendList(response, transformList ? await transformList(data) : data, total, page, limit);
    },
    async get(request, response) {
      const record = await Model.findById(request.params.id).populate(populate ?? '');
      if (!record) throw notFound();
      response.json({ success: true, data: record });
    },
    async create(request, response) {
      const record = await Model.create(request.body);
      await recordActivity({
        actor: request.user._id,
        action: `${entityType}.created`,
        entityType,
        entityId: record._id,
        description: `${entityType} created.`
      });
      response.status(201).json({ success: true, data: record });
    },
    async update(request, response) {
      const record = await Model.findByIdAndUpdate(
        request.params.id,
        { $set: request.body },
        { new: true, runValidators: true }
      );
      if (!record) throw notFound();
      await recordActivity({
        actor: request.user._id,
        action: `${entityType}.updated`,
        entityType,
        entityId: record._id,
        description: `${entityType} updated.`
      });
      response.json({ success: true, data: record });
    },
    async remove(request, response) {
      const record = removeRecord
        ? await removeRecord(request.params.id)
        : await Model.findByIdAndDelete(request.params.id);
      if (!record) throw notFound();
      await recordActivity({
        actor: request.user._id,
        action: `${entityType}.${removeAction}`,
        entityType,
        entityId: record._id,
        description: `${entityType} ${removeAction}.`
      });
      response.json({ success: true, data: { id: record.id } });
    }
  };
}
