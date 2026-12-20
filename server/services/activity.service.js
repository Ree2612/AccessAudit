import ActivityLog from '../models/ActivityLog.js';

export function recordActivity({ actor, action, entityType, entityId, description, metadata }) {
  return ActivityLog.create({ actor, action, entityType, entityId, description, metadata });
}
