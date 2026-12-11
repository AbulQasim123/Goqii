import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import api from "../../services/api";
import { useToast } from "../../context/ToastContext";
import { useAuth } from "../../context/AuthContext";
import "./Tasks.css";

const PER_PAGE = 12;

const STATUS_TABS = [
    { value: "", label: "All", icon: "bi-collection" },
    { value: "todo", label: "To Do", icon: "bi-circle" },
    { value: "in-progress", label: "In Progress", icon: "bi-arrow-repeat" },
    { value: "done", label: "Done", icon: "bi-check2-circle" },
];

const STATUS_LABEL = {
    todo: "To Do",
    "in-progress": "In Progress",
    done: "Done",
};

const PRIORITY_RANK = { high: 0, medium: 1, low: 2 };

const capitalize = (s = "") => s.charAt(0).toUpperCase() + s.slice(1);

const getInitials = (name = "") =>
    name
        .split(" ")
        .filter(Boolean)
        .slice(0, 2)
        .map((w) => w[0].toUpperCase())
        .join("") || "?";

// due_date comes as "YYYY-MM-DD" -> parse as a local date (avoids timezone shift)
const parseLocalDate = (str) => {
    if (!str) return null;
    const [y, m, d] = String(str).slice(0, 10).split("-").map(Number);
    return new Date(y, m - 1, d);
};

const getDueInfo = (task) => {
    const date = parseLocalDate(task.due_date);
    if (!date) return null;

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const diff = Math.round((date - today) / 86400000);

    const label = date.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        ...(date.getFullYear() !== today.getFullYear() && { year: "numeric" }),
    });

    if (task.status === "done") return { label, tone: "muted" };
    if (diff < 0) return { label: `${label} · ${Math.abs(diff)}d overdue`, tone: "danger" };
    if (diff === 0) return { label: "Due today", tone: "warning" };
    if (diff === 1) return { label: "Due tomorrow", tone: "warning" };
    if (diff <= 3) return { label: `${label} · in ${diff}d`, tone: "info" };
    return { label, tone: "muted" };
};

// 1 … 4 5 [6] 7 8 … 20
const getPageList = (current, last) => {
    const pages = new Set([1, last, current - 1, current, current + 1]);
    const sorted = [...pages].filter((p) => p >= 1 && p <= last).sort((a, b) => a - b);
    const result = [];
    sorted.forEach((p, i) => {
        if (i > 0 && p - sorted[i - 1] > 1) result.push("…" + p);
        result.push(p);
    });
    return result;
};

const Tasks = () => {
    const [tasks, setTasks] = useState([]);
    const [pagination, setPagination] = useState({});
    const [counts, setCounts] = useState({ todo: 0, "in-progress": 0, done: 0 });
    const [loading, setLoading] = useState(true);

    // client-side filters (apply to the tasks loaded on the current page)
    const [search, setSearch] = useState("");
    const [priority, setPriority] = useState("");
    const [sort, setSort] = useState("default");

    const [view, setView] = useState(() => {
        try {
            return localStorage.getItem("tasks_view") || "grid";
        } catch {
            return "grid";
        }
    });

    const [toDelete, setToDelete] = useState(null);
    const [deleting, setDeleting] = useState(false);

    const { isAdmin } = useAuth();
    const navigate = useNavigate();
    const [searchParams, setSearchParams] = useSearchParams();
    const { showToast } = useToast();

    const status = searchParams.get("status") || "";
    const page = parseInt(searchParams.get("page"), 10) || 1;

    const requestId = useRef(0);

    const updateParams = (next) => {
        const params = new URLSearchParams(searchParams);
        Object.entries(next).forEach(([key, value]) => {
            if (value) params.set(key, value);
            else params.delete(key);
        });
        setSearchParams(params);
    };

    const loadStats = useCallback(async () => {
        try {
            const res = await api.get("/tasks/stats");
            const next = { todo: 0, "in-progress": 0, done: 0 };
            (res.data.data?.status_counts || []).forEach((row) => {
                next[row.status] = Number(row.count);
            });
            setCounts(next);
        } catch (err) {
            console.error(err);
        }
    }, []);

    const loadTasks = useCallback(
        async (silent = false) => {
            const currentRequest = ++requestId.current;
            const startTime = Date.now();
            if (!silent) {
                setLoading(true);
            }
            try {
                const qs = new URLSearchParams({ page, per_page: PER_PAGE });
                if (status) qs.set("status", status);
                const res = await api.get(`/tasks?${qs.toString()}`);

                if (currentRequest !== requestId.current) return; // stale response

                setTasks(res.data.data);
                setPagination({
                    current_page: res.data.current_page,
                    last_page: res.data.last_page,
                    total: res.data.total,
                    from: res.data.from,
                    to: res.data.to,
                });
            } catch (err) {
                console.error(err);
                showToast("Failed to load tasks", "error");
            } finally {
                // if (currentRequest === requestId.current) setLoading(false);
                if (currentRequest === requestId.current) {
                    const elapsed = Date.now() - startTime;
                    const remaining = Math.max(0, 600- elapsed);

                    setTimeout(() => {
                        if (currentRequest === requestId.current) {
                            setLoading(false);
                        }
                    }, remaining);
                }
            }
        },
        [page, status, showToast],
    );

    useEffect(() => {
        loadTasks();
    }, [loadTasks]);

    useEffect(() => {
        loadStats();
    }, [loadStats]);

    const changeView = (mode) => {
        setView(mode);
        try {
            localStorage.setItem("tasks_view", mode);
        } catch {
            /* ignore */
        }
    };

    const changeStatus = async (task, nextStatus) => {
        if (task.status === nextStatus) return;
        const previous = tasks;

        // optimistic update
        setTasks((list) => list.map((t) => (t.id === task.id ? { ...t, status: nextStatus } : t)));

        try {
            await api.put(`/tasks/${task.id}`, { status: nextStatus });
            showToast(`Moved to ${STATUS_LABEL[nextStatus]}`, "success", 2000);
            loadStats();
            if (status && status !== nextStatus) loadTasks(true); // task leaves this tab
        } catch (err) {
            console.error(err);
            setTasks(previous);
            showToast("Failed to update status", "error");
        }
    };

    const confirmDelete = async () => {
        if (!toDelete) return;
        setDeleting(true);
        try {
            await api.delete(`/tasks/${toDelete.id}`);
            showToast("Task deleted successfully", "success");
            setToDelete(null);
            loadStats();

            if (tasks.length === 1 && page > 1) {
                updateParams({ page: page - 1 > 1 ? String(page - 1) : "" });
            } else {
                loadTasks(true);
            }
        } catch (err) {
            console.error(err);
            showToast("Failed to delete task", "error");
        } finally {
            setDeleting(false);
        }
    };

    const visibleTasks = useMemo(() => {
        const q = search.trim().toLowerCase();
        let list = tasks.filter(
            (t) =>
                (!priority || t.priority === priority) &&
                (!q ||
                    t.title.toLowerCase().includes(q) ||
                    (t.description || "").toLowerCase().includes(q)),
        );

        if (sort === "priority") {
            list = [...list].sort((a, b) => PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]);
        } else if (sort === "title") {
            list = [...list].sort((a, b) => a.title.localeCompare(b.title));
        } else if (sort === "newest") {
            list = [...list].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
        }
        return list;
    }, [tasks, search, priority, sort]);

    const totalAll = counts.todo + counts["in-progress"] + counts.done;
    const tabCount = (value) => (value === "" ? totalAll : counts[value]);
    const hasClientFilters = search || priority || sort !== "default";

    const clearFilters = () => {
        setSearch("");
        setPriority("");
        setSort("default");
    };

    const renderCard = (task) => {
        const due = getDueInfo(task);
        const isDone = task.status === "done";

        return (
            <article
                key={task.id}
                className={`tk-card tk-p-${task.priority} ${isDone ? "is-done" : ""}`}
            >
                <div className="tk-card-top">
                    <span className={`tk-priority tk-priority-${task.priority}`}>
                        <i className="bi bi-flag-fill"></i>
                        {capitalize(task.priority)}
                    </span>
                    <div className="tk-actions">
                        <button
                            className="tk-icon-btn"
                            title="Edit task"
                            aria-label="Edit task"
                            onClick={() => navigate(`/tasks/edit/${task.id}`)}
                        >
                            <i className="bi bi-pencil"></i>
                        </button>
                        <button
                            className="tk-icon-btn tk-icon-btn-danger"
                            title="Delete task"
                            aria-label="Delete task"
                            onClick={() => setToDelete(task)}
                        >
                            <i className="bi bi-trash"></i>
                        </button>
                    </div>
                </div>

                <div className="tk-card-body">
                    <button
                        className={`tk-check ${isDone ? "checked" : ""}`}
                        title={isDone ? "Mark as To Do" : "Mark as done"}
                        aria-label={isDone ? "Mark as To Do" : "Mark as done"}
                        onClick={() => changeStatus(task, isDone ? "todo" : "done")}
                    >
                        <i className="bi bi-check-lg"></i>
                    </button>
                    <div className="tk-card-text">
                        <h5 className="tk-title">{task.title}</h5>
                        <p className="tk-desc">{task.description || "No description"}</p>
                    </div>
                </div>

                <div className="tk-card-foot">
                    <select
                        className={`tk-status tk-status-${task.status}`}
                        value={task.status}
                        onChange={(e) => changeStatus(task, e.target.value)}
                        aria-label="Change status"
                    >
                        {Object.entries(STATUS_LABEL).map(([value, label]) => (
                            <option key={value} value={value}>
                                {label}
                            </option>
                        ))}
                    </select>

                    {due && (
                        <span className={`tk-due tk-due-${due.tone}`}>
                            <i className="bi bi-calendar-event"></i>
                            {due.label}
                        </span>
                    )}

                    {isAdmin && task.user?.name && (
                        <span className="tk-owner" title={task.user.name}>
                            <span className="tk-avatar">{getInitials(task.user.name)}</span>
                            <span className="tk-owner-name">{task.user.name}</span>
                        </span>
                    )}
                </div>
            </article>
        );
    };

    return (
        <div className="tk-page">
            {/* Header */}
            <div className="tk-header">
                <div>
                    <h4 className="tk-heading">Tasks</h4>
                    <p className="tk-subheading">
                        {pagination.total ?? 0} {status ? STATUS_LABEL[status].toLowerCase() : "total"}{" "}
                        {pagination.total === 1 ? "task" : "tasks"}
                    </p>
                </div>
                <button className="btn btn-primary" onClick={() => navigate("/tasks/new")}>
                    <i className="bi bi-plus-lg me-2"></i>New Task
                </button>
            </div>

            {/* Status tabs */}
            <div className="tk-tabs" role="tablist">
                {STATUS_TABS.map((tab) => (
                    <button
                        key={tab.value || "all"}
                        role="tab"
                        aria-selected={status === tab.value}
                        className={`tk-tab ${status === tab.value ? "active" : ""}`}
                        onClick={() => updateParams({ status: tab.value, page: "" })}
                    >
                        <i className={`bi ${tab.icon}`}></i>
                        {tab.label}
                        <span className="tk-tab-count">{tabCount(tab.value)}</span>
                    </button>
                ))}
            </div>

            {/* Toolbar */}
            <div className="tk-toolbar">
                <div className="tk-search">
                    <i className="bi bi-search"></i>
                    <input
                        type="text"
                        className="form-control"
                        placeholder="Search in this page…"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                    {search && (
                        <button className="tk-search-clear" aria-label="Clear search" onClick={() => setSearch("")}>
                            <i className="bi bi-x-lg"></i>
                        </button>
                    )}
                </div>

                <select
                    className="form-select tk-select"
                    value={priority}
                    onChange={(e) => setPriority(e.target.value)}
                    aria-label="Filter by priority"
                >
                    <option value="">All priorities</option>
                    <option value="high">High</option>
                    <option value="medium">Medium</option>
                    <option value="low">Low</option>
                </select>

                <select
                    className="form-select tk-select"
                    value={sort}
                    onChange={(e) => setSort(e.target.value)}
                    aria-label="Sort tasks"
                >
                    <option value="default">Sort: Due date</option>
                    <option value="priority">Sort: Priority</option>
                    <option value="newest">Sort: Newest</option>
                    <option value="title">Sort: Title (A–Z)</option>
                </select>

                <div className="tk-view-toggle" role="group" aria-label="View mode">
                    <button
                        className={view === "grid" ? "active" : ""}
                        onClick={() => changeView("grid")}
                        title="Grid view"
                        aria-label="Grid view"
                    >
                        <i className="bi bi-grid-3x2-gap"></i>
                    </button>
                    <button
                        className={view === "list" ? "active" : ""}
                        onClick={() => changeView("list")}
                        title="List view"
                        aria-label="List view"
                    >
                        <i className="bi bi-list-ul"></i>
                    </button>
                </div>
            </div>

            {/* Content */}
            {loading ? (
                <div className={`tk-grid ${view === "list" ? "tk-list" : ""}`}>
                    {Array.from({ length: 6 }).map((_, i) => (
                        <div className="tk-card" key={i} aria-hidden="true">
                            <div className="placeholder-glow">
                                <span className="placeholder col-3 mb-3 rounded-pill"></span>
                                <span className="placeholder col-8 mb-2 d-block"></span>
                                <span className="placeholder col-12 mb-1 d-block"></span>
                                <span className="placeholder col-10 mb-4 d-block"></span>
                                <span className="placeholder col-4 rounded-pill"></span>
                            </div>
                        </div>
                    ))}
                </div>
            ) : tasks.length === 0 ? (
                <div className="tk-empty">
                    <div className="tk-empty-icon">
                        <i className="bi bi-clipboard-check"></i>
                    </div>
                    <h5>{status ? "Nothing here yet" : "No tasks yet"}</h5>
                    <p>
                        {status
                            ? `You have no ${STATUS_LABEL[status].toLowerCase()} tasks right now.`
                            : "Create your first task and start getting things done."}
                    </p>
                    <button className="btn btn-primary" onClick={() => navigate("/tasks/new")}>
                        <i className="bi bi-plus-lg me-2"></i>Create Task
                    </button>
                </div>
            ) : visibleTasks.length === 0 ? (
                <div className="tk-empty">
                    <div className="tk-empty-icon">
                        <i className="bi bi-search"></i>
                    </div>
                    <h5>No matching tasks</h5>
                    <p>Try a different keyword or clear the filters.</p>
                    <button className="btn btn-outline-primary" onClick={clearFilters}>
                        Clear filters
                    </button>
                </div>
            ) : (
                <>
                    <div className={`tk-grid ${view === "list" ? "tk-list" : ""}`}>
                        {visibleTasks.map(renderCard)}
                    </div>

                    {hasClientFilters && (
                        <p className="tk-filter-note">
                            Showing {visibleTasks.length} of {tasks.length} tasks on this page
                        </p>
                    )}
                </>
            )}

            {/* Pagination */}
            {!loading && pagination.last_page > 1 && (
                <div className="tk-pagination">
                    <span className="tk-pagination-info">
                        {pagination.from}–{pagination.to} of {pagination.total}
                    </span>
                    <ul className="pagination mb-0">
                        <li className={`page-item ${page <= 1 ? "disabled" : ""}`}>
                            <button
                                className="page-link"
                                aria-label="Previous page"
                                onClick={() => updateParams({ page: page - 1 > 1 ? String(page - 1) : "" })}
                            >
                                <i className="bi bi-chevron-left"></i>
                            </button>
                        </li>

                        {getPageList(pagination.current_page, pagination.last_page).map((p) =>
                            typeof p === "string" ? (
                                <li key={p} className="page-item disabled">
                                    <span className="page-link">…</span>
                                </li>
                            ) : (
                                <li
                                    key={p}
                                    className={`page-item ${pagination.current_page === p ? "active" : ""}`}
                                >
                                    <button
                                        className="page-link"
                                        onClick={() => updateParams({ page: p > 1 ? String(p) : "" })}
                                    >
                                        {p}
                                    </button>
                                </li>
                            ),
                        )}

                        <li className={`page-item ${page >= pagination.last_page ? "disabled" : ""}`}>
                            <button
                                className="page-link"
                                aria-label="Next page"
                                onClick={() => updateParams({ page: String(page + 1) })}
                            >
                                <i className="bi bi-chevron-right"></i>
                            </button>
                        </li>
                    </ul>
                </div>
            )}

            {/* Delete confirmation modal */}
            {toDelete && (
                <>
                    <div className="modal-backdrop fade show"></div>
                    <div
                        className="modal fade show d-block"
                        tabIndex="-1"
                        role="dialog"
                        onClick={() => !deleting && setToDelete(null)}
                    >
                        <div
                            className="modal-dialog modal-dialog-centered"
                            onClick={(e) => e.stopPropagation()}
                        >
                            <div className="modal-content tk-modal">
                                <div className="modal-body text-center p-4">
                                    <div className="tk-modal-icon">
                                        <i className="bi bi-trash3"></i>
                                    </div>
                                    <h5 className="mb-2">Delete this task?</h5>
                                    <p className="text-muted mb-4">
                                        <strong className="text-body">{toDelete.title}</strong> will be
                                        permanently removed. This can&apos;t be undone.
                                    </p>
                                    <div className="d-flex gap-2 justify-content-center">
                                        <button
                                            className="btn btn-light px-4"
                                            disabled={deleting}
                                            onClick={() => setToDelete(null)}
                                        >
                                            Cancel
                                        </button>
                                        <button
                                            className="btn btn-danger px-4"
                                            disabled={deleting}
                                            onClick={confirmDelete}
                                        >
                                            {deleting ? (
                                                <span className="spinner-border spinner-border-sm"></span>
                                            ) : (
                                                "Delete"
                                            )}
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </>
            )}
        </div>
    );
};

export default Tasks;
