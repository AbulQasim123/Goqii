import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { useToast } from '../../context/ToastContext';
import api from '../../services/api';
import { taskFormSchema } from '../../validations/taskFormValidation';
import './TaskForm.css';

const TaskForm = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const isEdit = Boolean(id);
    const { showToast } = useToast();

    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);

    const today = new Date().toLocaleDateString('en-CA');

    const {
        register,
        handleSubmit,
        reset,
        formState: { errors },
    } = useForm({
        resolver: yupResolver(taskFormSchema),
        defaultValues: {
            title: '',
            description: '',
            status: 'todo',
            priority: 'medium',
            due_date: '',
        },
    });

    useEffect(() => {
        if (isEdit) fetchTask();
    }, [id]);

    const fetchTask = async () => {
        setLoading(true);
        try {
            const res = await api.get(`/tasks/${id}`);
            const t = res.data.data;
            reset({
                title: t.title,
                description: t.description || '',
                status: t.status,
                priority: t.priority,
                due_date: t.due_date || '',
            });
        } catch (err) {
            showToast('Task not found', 'error');
            setTimeout(() => navigate('/tasks'), 1500);
        } finally {
            setLoading(false);
        }
    };

    const onSubmit = async (data) => {
        setSaving(true);

        // Date ko YYYY-MM-DD format mein normalize karo
        const formatDate = (date) => {
            if (!date) return null;

            // MM/DD/YYYY ko handle karo
            if (/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(date)) {
                const [month, day, year] = date.split('/');
                return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
            }

            // Already YYYY-MM-DD
            if (/^\d{4}-\d{2}-\d{2}$/.test(date)) {
                return date;
            }

            return null;
        };

        const payload = {
            ...data,
            description: data.description?.trim() || null,
            due_date: formatDate(data.due_date),
        };

        try {
            if (isEdit) {
                await api.put(`/tasks/${id}`, payload);
                showToast('Task updated successfully', 'success');
            } else {
                await api.post('/tasks', payload);
                showToast('Task created successfully', 'success');
            }

            navigate('/tasks');
        } catch (err) {
            const resData = err.response?.data;

            if (resData?.errors) {
                const firstError = Object.values(resData.errors)[0]?.[0];
                showToast(firstError || 'Save failed', 'error');
            } else if (resData?.error) {
                showToast(resData.error, 'error');
            } else {
                showToast('Save failed', 'error');
            }
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div className="tf-loading">
                <div className="spinner-border"></div>
            </div>
        );
    }

    return (
        <div className="tf-page">
            {/* Header */}
            <div className="tf-header">
                <button
                    type="button"
                    className="tf-back-btn"
                    aria-label="Back to tasks"
                    onClick={() => navigate('/tasks')}
                >
                    <i className="bi bi-arrow-left"></i>
                </button>
                <div>
                    <h4 className="tf-heading">{isEdit ? 'Edit Task' : 'New Task'}</h4>
                    <p className="tf-subheading">
                        {isEdit
                            ? 'Update the details of your task'
                            : 'Fill in the details to create a new task'}
                    </p>
                </div>
            </div>

            {/* Form card */}
            <div className="tf-card">
                <form onSubmit={handleSubmit(onSubmit)} noValidate>
                    <div className="tf-field">
                        <label className="tf-label">Title</label>
                        <input
                            type="text"
                            placeholder="Enter task title"
                            className={`form-control tf-input ${errors.title ? 'is-invalid' : ''}`}
                            {...register('title')}
                        />
                        {errors.title && (
                            <div className="tf-error">{errors.title.message}</div>
                        )}
                    </div>

                    <div className="tf-field">
                        <label className="tf-label">Description</label>
                        <textarea
                            rows="3"
                            placeholder="Add a short description of the task"
                            className={`form-control tf-input ${errors.description ? 'is-invalid' : ''}`}
                            {...register('description')}
                        />
                        {errors.description && (
                            <div className="tf-error">{errors.description.message}</div>
                        )}
                    </div>

                    <div className="tf-grid">
                        <div className="tf-field">
                            <label className="tf-label">Status</label>
                            <select
                                className={`form-select tf-input ${errors.status ? 'is-invalid' : ''}`}
                                {...register('status')}
                            >
                                <option value="todo">To Do</option>
                                <option value="in-progress">In Progress</option>
                                <option value="done">Done</option>
                            </select>
                            {errors.status && (
                                <div className="tf-error">{errors.status.message}</div>
                            )}
                        </div>

                        <div className="tf-field">
                            <label className="tf-label">Priority</label>
                            <select
                                className={`form-select tf-input ${errors.priority ? 'is-invalid' : ''}`}
                                {...register('priority')}
                            >
                                <option value="low">Low</option>
                                <option value="medium">Medium</option>
                                <option value="high">High</option>
                            </select>
                            {errors.priority && (
                                <div className="tf-error">{errors.priority.message}</div>
                            )}
                        </div>
                    </div>

                    <div className="tf-field">
                        <label className="tf-label">Due Date</label>
                        <input
                            type="date"
                            min={today}
                            className={`form-control tf-input ${errors.due_date ? 'is-invalid' : ''}`}
                            {...register('due_date')}
                        />
                        {errors.due_date && (
                            <div className="tf-error">{errors.due_date.message}</div>
                        )}
                    </div>

                    <div className="tf-actions">
                        <button
                            type="button"
                            className="btn btn-outline-secondary tf-btn"
                            onClick={() => navigate('/tasks')}
                        >
                            Cancel
                        </button>
                        <button type="submit" className="btn btn-primary tf-btn" disabled={saving}>
                            {saving ? (
                                <>
                                    <span className="spinner-border spinner-border-sm me-2"></span>
                                    Saving...
                                </>
                            ) : (
                                <>
                                    <i className={`bi ${isEdit ? 'bi-check-lg' : 'bi-plus-lg'} me-2`}></i>
                                    {isEdit ? 'Update Task' : 'Create Task'}
                                </>
                            )}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default TaskForm;