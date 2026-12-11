const taskRepository = require('../repositories/taskRepository');
const { logAudit } = require('../utils/auditLogger');
const ApiError = require('../utils/ApiError');

const actorLabel = (user) => (user.isAdmin() ? 'Admin' : 'User');

// Admin sab dekh sakta hai, normal user sirf apne tasks
const assertCanAccess = (task, user) => {
    if (!user.isAdmin() && task.user_id !== user.id) {
        throw ApiError.forbidden('Forbidden');
    }
};

const findTaskOrFail = async (id, options) => {
    const task = await taskRepository.findById(id, options);
    if (!task) throw ApiError.notFound('Task not found');
    return task;
};

const list = async (user, { page, perPage, status }) => {
    const { count, rows } = await taskRepository.findAndCount({
        userId: user.isAdmin() ? undefined : user.id,
        status,
        limit: perPage,
        offset: (page - 1) * perPage,
    });
    return { rows, count };
};

const create = async (user, payload, ip) => {
    const { title, description, status, priority, due_date } = payload;

    const task = await taskRepository.create({
        user_id: user.id,
        title: title.trim(),
        description: description || null,
        status: status || 'todo',
        priority: priority || 'medium',
        due_date: due_date || null,
    });

    await logAudit({
        userId: user.id,
        action: 'create',
        entityType: 'Task',
        entityId: task.id,
        description: `Created task: ${task.title}`,
        ipAddress: ip,
    });

    return task;
};

const getById = async (user, id) => {
    const task = await findTaskOrFail(id, { includeUser: true });
    assertCanAccess(task, user);
    return task;
};

const update = async (user, id, payload, ip) => {
    const task = await findTaskOrFail(id);
    assertCanAccess(task, user);

    // Sirf wahi fields update hongi jo body mein aayi hain
    const changes = {
        ...(payload.title !== undefined && { title: payload.title.trim() }),
        ...(payload.description !== undefined && { description: payload.description || null }),
        ...(payload.status !== undefined && { status: payload.status }),
        ...(payload.priority !== undefined && { priority: payload.priority }),
        ...(payload.due_date !== undefined && { due_date: payload.due_date || null }),
    };

    const updated = await taskRepository.update(task, changes);

    await logAudit({
        userId: user.id,
        action: 'update',
        entityType: 'Task',
        entityId: updated.id,
        description: `${actorLabel(user)} updated task: ${updated.title}`,
        ipAddress: ip,
    });

    return updated;
};

const remove = async (user, id, ip) => {
    const task = await findTaskOrFail(id);
    assertCanAccess(task, user);

    const { id: taskId, title } = task;
    await taskRepository.remove(task);

    await logAudit({
        userId: user.id,
        action: 'delete',
        entityType: 'Task',
        entityId: taskId,
        description: `${actorLabel(user)} deleted task: ${title}`,
        ipAddress: ip,
    });
};

const getStats = async (user) => {
    if (!user.isAdmin()) {
        return { status_counts: await taskRepository.countByStatus(user.id) };
    }

    const [statusCounts, userCounts] = await Promise.all([
        taskRepository.countByStatus(),
        taskRepository.countPerUser(),
    ]);
    return { status_counts: statusCounts, user_counts: userCounts };
};

module.exports = { list, create, getById, update, remove, getStats };