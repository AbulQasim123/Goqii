const { z } = require('zod');

const TASK_STATUSES = ['todo', 'in-progress', 'done'];
const TASK_PRIORITIES = ['low', 'medium', 'high'];
const MAX_INT = 2147483647; // PostgreSQL INTEGER ki limit

// YYYY-MM-DD, aur sach mein valid date (2026-02-31 reject)
const dateOnly = z
    .string()
    .refine((value) => {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
        const d = new Date(`${value}T00:00:00Z`);
        return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
    }, 'Due date must be a valid date in YYYY-MM-DD format.');

const createTaskSchema = z.object({
    title: z
        .string({ error: 'Title is required.' })
        .trim()
        .min(3, 'Title must be at least 3 characters.')
        .max(255, 'Title is too long.'),

    // '' ya null aaye to service use null bana deta hai
    description: z
        .string({ error: 'Description must be text.' })
        .trim()
        .max(5000, 'Description is too long.')
        .nullish(),

    status: z
        .enum(TASK_STATUSES, { error: 'Status must be one of: todo, in-progress, done.' })
        .optional(),

    priority: z
        .enum(TASK_PRIORITIES, { error: 'Priority must be one of: low, medium, high.' })
        .optional(),

    due_date: z
        .union([dateOnly, z.literal('')])
        .nullish(),
});

// PUT partial update hai: jo field aayi wahi badlegi
const updateTaskSchema = createTaskSchema
    .partial()
    .refine((data) => Object.keys(data).length > 0, {
        message: 'At least one field is required.',
    });

const taskIdParamSchema = z.object({
    id: z.coerce
        .number({ error: 'Task id must be a positive integer.' })
        .int('Task id must be a positive integer.')
        .positive('Task id must be a positive integer.')
        .max(MAX_INT, 'Task id must be a positive integer.'),
});

const listTasksQuerySchema = z.object({
    // ?status= (khali) ka matlab "All" hai
    status: z
        .union([z.enum(TASK_STATUSES), z.literal('')], {
            error: 'Status must be one of: todo, in-progress, done.',
        })
        .optional(),
});

module.exports = {
    createTaskSchema,
    updateTaskSchema,
    taskIdParamSchema,
    listTasksQuerySchema,
};