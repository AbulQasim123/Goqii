const auditLogRepository = require('../repositories/auditLogRepository');

// Audit fail ho to main request fail nahi honi chahiye
const logAudit = async ({ userId, action, entityType = null, entityId = null, description = null, ipAddress = null }) => {
    try {
        await auditLogRepository.create({
            user_id: userId,
            action,
            entity_type: entityType,
            entity_id: entityId,
            description,
            ip_address: ipAddress,
        });
    } catch (err) {
        console.error('[AUDIT LOG ERROR]:', err.message);
    }
};

module.exports = { logAudit };