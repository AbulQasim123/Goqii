import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import "./Dashboard.css";

const STATUS_META = {
    todo: { label: "To Do", icon: "bi-circle", tone: "slate" },
    "in-progress": { label: "In Progress", icon: "bi-arrow-repeat", tone: "blue" },
    done: { label: "Done", icon: "bi-check2-circle", tone: "green" },
};

const PRIORITY_META = {
    high: { label: "High", tone: "red" },
    medium: { label: "Medium", tone: "amber" },
    low: { label: "Low", tone: "green" },
};

const getGreeting = () => {
    const h = new Date().getHours();
    if (h < 12) return "Good morning";
    if (h < 17) return "Good afternoon";
    return "Good evening";
};

const getInitials = (name = "") =>
    name
        .split(" ")
        .filter(Boolean)
        .slice(0, 2)
        .map((w) => w[0].toUpperCase())
        .join("") || "?";

// due_date is "YYYY-MM-DD" -> parse as local date (no timezone shift)
const parseLocalDate = (str) => {
    if (!str) return null;
    const [y, m, d] = String(str).slice(0, 10).split("-").map(Number);
    return new Date(y, m - 1, d);
};

const daysFromToday = (date) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return Math.round((date - today) / 86400000);
};

const getDueInfo = (task) => {
    const date = parseLocalDate(task.due_date);
    if (!date) return null;
    const diff = daysFromToday(date);
    const label = date.toLocaleDateString("en-IN", { day: "numeric", month: "short" });

    if (diff < 0) return { label: `${Math.abs(diff)}d overdue`, tone: "danger" };
    if (diff === 0) return { label: "Today", tone: "warning" };
    if (diff === 1) return { label: "Tomorrow", tone: "warning" };
    if (diff <= 7) return { label: `${label} · in ${diff}d`, tone: "info" };
    return { label, tone: "muted" };
};

const DonutRing = ({ percent }) => {
    const radius = 52;
    const circumference = 2 * Math.PI * radius;
    const offset = circumference * (1 - percent / 100);

    return (
        <svg
            viewBox="0 0 120 120"
            className="db-ring"
            role="img"
            aria-label={`${percent}% of tasks completed`}
        >
            <circle className="db-ring-bg" cx="60" cy="60" r={radius} />
            <circle
                className="db-ring-fg"
                cx="60"
                cy="60"
                r={radius}
                strokeDasharray={circumference}
                strokeDashoffset={offset}
                transform="rotate(-90 60 60)"
                style={{ "--db-ring-full": circumference }}
            />
            <text x="60" y="58" textAnchor="middle" className="db-ring-value">
                {percent}%
            </text>
            <text x="60" y="76" textAnchor="middle" className="db-ring-caption">
                completed
            </text>
        </svg>
    );
};

const Dashboard = () => {
    const [counts, setCounts] = useState({ todo: 0, "in-progress": 0, done: 0 });
    const [userCounts, setUserCounts] = useState([]);
    const [tasks, setTasks] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);

    const { user, isAdmin } = useAuth();
    const navigate = useNavigate();

    const loadDashboard = useCallback(async () => {
        setLoading(true);
        setError(false);
        const startTime = Date.now();

        // stats = exact numbers, tasks = sample used for deadlines / priority widgets
        const [statsRes, tasksRes] = await Promise.allSettled([
            api.get("/tasks/stats"),
            api.get("/tasks?per_page=100"),
        ]);

        if (statsRes.status === "fulfilled") {
            const next = { todo: 0, "in-progress": 0, done: 0 };
            (statsRes.value.data.data?.status_counts || []).forEach((row) => {
                next[row.status] = Number(row.count);
            });
            setCounts(next);
            setUserCounts(
                (statsRes.value.data.data?.user_counts || []).map((u) => ({
                    name: u.name,
                    task_count: Number(u.task_count),
                })),
            );
        } else {
            console.error(statsRes.reason);
            setError(true);
        }

        if (tasksRes.status === "fulfilled") {
            setTasks(tasksRes.value.data.data || []);
        } else {
            console.error(tasksRes.reason);
        }

        // setLoading(false);
        const elapsed = Date.now() - startTime;
        const remaining = Math.max(0, 600 - elapsed);

        setTimeout(() => {
            setLoading(false);
        }, remaining);
    }, []);

    useEffect(() => {
        loadDashboard();
    }, [loadDashboard]);

    const total = counts.todo + counts["in-progress"] + counts.done;
    const completion = total ? Math.round((counts.done / total) * 100) : 0;

    const insights = useMemo(() => {
        const open = tasks.filter((t) => t.status !== "done");

        let overdue = 0;
        let dueThisWeek = 0;
        open.forEach((t) => {
            const d = parseLocalDate(t.due_date);
            if (!d) return;
            const diff = daysFromToday(d);
            if (diff < 0) overdue++;
            else if (diff <= 7) dueThisWeek++;
        });

        const priority = { high: 0, medium: 0, low: 0 };
        open.forEach((t) => {
            if (priority[t.priority] !== undefined) priority[t.priority]++;
        });

        // open tasks that have a due date, earliest first (overdue ones come first)
        const deadlines = open
            .filter((t) => t.due_date)
            .sort((a, b) => parseLocalDate(a.due_date) - parseLocalDate(b.due_date))
            .slice(0, 5);

        const recent = [...tasks]
            .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
            .slice(0, 5);

        return {
            overdue,
            dueThisWeek,
            highOpen: priority.high,
            priority,
            openCount: open.length,
            deadlines,
            recent,
        };
    }, [tasks]);

    const maxUserCount = Math.max(1, ...userCounts.map((u) => u.task_count));
    const maxPriority = Math.max(1, ...Object.values(insights.priority));

    const today = new Date().toLocaleDateString("en-IN", {
        weekday: "long",
        day: "numeric",
        month: "long",
    });

    const firstName = user?.name?.split(" ")[0];

    const renderTaskRow = (task, showDue = true) => {
        const due = showDue ? getDueInfo(task) : null;
        return (
            <li key={task.id}>
                <button className="db-task-row" onClick={() => navigate(`/tasks/edit/${task.id}`)}>
                    <span className={`db-dot db-dot-${PRIORITY_META[task.priority]?.tone || "slate"}`}></span>
                    <span className="db-task-main">
                        <span className="db-task-title">{task.title}</span>
                        <span className="db-task-sub">
                            <span className={`db-chip db-chip-${STATUS_META[task.status]?.tone}`}>
                                {STATUS_META[task.status]?.label}
                            </span>
                            {isAdmin && task.user?.name && <span>· {task.user.name}</span>}
                        </span>
                    </span>
                    {due && <span className={`db-due db-due-${due.tone}`}>{due.label}</span>}
                    <i className="bi bi-chevron-right db-task-arrow"></i>
                </button>
            </li>
        );
    };

    if (loading) {
        return (
            <div className="db-page" aria-busy="true">
                <div className="placeholder-glow mb-4">
                    <span className="placeholder col-4 mb-2 d-block" style={{ height: 28 }}></span>
                    <span className="placeholder col-2 d-block"></span>
                </div>
                <div className="row g-3 mb-3">
                    {Array.from({ length: 4 }).map((_, i) => (
                        <div className="col-6 col-xl-3" key={i}>
                            <div className="db-card" style={{ height: 118 }}>
                                <div className="placeholder-glow">
                                    <span className="placeholder col-5 mb-3 d-block"></span>
                                    <span className="placeholder col-3 d-block" style={{ height: 30 }}></span>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
                <div className="row g-3">
                    <div className="col-lg-4">
                        <div className="db-card" style={{ height: 260 }}></div>
                    </div>
                    <div className="col-lg-8">
                        <div className="db-card" style={{ height: 260 }}></div>
                    </div>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="db-page">
                <div className="db-card db-error">
                    <i className="bi bi-wifi-off"></i>
                    <h5>Couldn&apos;t load dashboard</h5>
                    <p>Something went wrong while fetching your stats.</p>
                    <button className="btn btn-primary" onClick={loadDashboard}>
                        <i className="bi bi-arrow-clockwise me-2"></i>Try again
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="db-page">
            {/* Header */}
            <div className="db-header">
                <div>
                    <h4 className="db-heading">
                        {getGreeting()}
                        {firstName ? `, ${firstName}` : ""}
                    </h4>
                    <p className="db-subheading">
                        {today} ·{" "}
                        {insights.openCount > 0 ? (
                            <span className="db-highlight-warning">
                                {counts.todo + counts["in-progress"]} tasks waiting for you
                            </span>
                        ) : (
                            <span className="db-highlight-success">
                                you're all caught up
                            </span>
                        )}
                    </p>
                </div>
                <div className="d-flex gap-2">
                    <button className="btn btn-light db-btn" onClick={loadDashboard} title="Refresh">
                        <i className="bi bi-arrow-clockwise"></i>
                    </button>
                    <button className="btn btn-primary db-btn" onClick={() => navigate("/tasks/new")}>
                        <i className="bi bi-plus-lg me-2"></i>New Task
                    </button>
                </div>
            </div>

            {total === 0 ? (
                <div className="db-card db-empty">
                    <div className="db-empty-icon">
                        <i className="bi bi-rocket-takeoff"></i>
                    </div>
                    <h5>Let&apos;s get started</h5>
                    <p>No tasks yet. Create your first task and your dashboard will light up.</p>
                    <button className="btn btn-primary" onClick={() => navigate("/tasks/new")}>
                        <i className="bi bi-plus-lg me-2"></i>Create your first task
                    </button>
                </div>
            ) : (
                <>
                    {/* Stat cards */}
                    <div className="row g-3 mb-3">
                        <div className="col-6 col-xl-3">
                            <Link to="/tasks" className="db-card db-stat db-stat-link">
                                <span className="db-stat-icon db-tone-violet">
                                    <i className="bi bi-collection"></i>
                                </span>
                                <span className="db-stat-label">Total tasks</span>
                                <span className="db-stat-value">{total}</span>
                                <span className="db-stat-foot">View all →</span>
                            </Link>
                        </div>

                        {Object.entries(STATUS_META).map(([status, meta]) => (
                            <div className="col-6 col-xl-3" key={status}>
                                <Link
                                    to={`/tasks?status=${status}`}
                                    className="db-card db-stat db-stat-link"
                                >
                                    <span className={`db-stat-icon db-tone-${meta.tone}`}>
                                        <i className={`bi ${meta.icon}`}></i>
                                    </span>
                                    <span className="db-stat-label">{meta.label}</span>
                                    <span className="db-stat-value">{counts[status]}</span>
                                    <span className="db-stat-foot">
                                        {Math.round((counts[status] / total) * 100)}% of all tasks
                                    </span>
                                </Link>
                            </div>
                        ))}
                    </div>

                    {/* Progress + attention + priority */}
                    <div className="row g-3 mb-3">
                        <div className="col-lg-4">
                            <div className="db-card h-100">
                                <h6 className="db-card-title">Overall progress</h6>
                                <div className="db-progress">
                                    <DonutRing percent={completion} />
                                    <ul className="db-legend">
                                        {Object.entries(STATUS_META).map(([status, meta]) => (
                                            <li key={status}>
                                                <span className={`db-legend-dot db-bg-${meta.tone}`}></span>
                                                <span className="flex-grow-1">{meta.label}</span>
                                                <strong>{counts[status]}</strong>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                                <div className="db-segbar" aria-hidden="true">
                                    {Object.entries(STATUS_META).map(([status, meta]) => (
                                        <span
                                            key={status}
                                            className={`db-bg-${meta.tone}`}
                                            style={{ width: `${(counts[status] / total) * 100}%` }}
                                        ></span>
                                    ))}
                                </div>
                            </div>
                        </div>

                        <div className="col-lg-8">
                            <div className="row g-3 h-100">
                                <div className="col-sm-4">
                                    <div className="db-card db-attn">
                                        <span className="db-stat-icon db-tone-red">
                                            <i className="bi bi-exclamation-triangle"></i>
                                        </span>
                                        <span className="db-attn-value">{insights.overdue}</span>
                                        <span className="db-attn-label">Overdue</span>
                                    </div>
                                </div>
                                <div className="col-sm-4">
                                    <div className="db-card db-attn">
                                        <span className="db-stat-icon db-tone-amber">
                                            <i className="bi bi-calendar-week"></i>
                                        </span>
                                        <span className="db-attn-value">{insights.dueThisWeek}</span>
                                        <span className="db-attn-label">Due in 7 days</span>
                                    </div>
                                </div>
                                <div className="col-sm-4">
                                    <div className="db-card db-attn">
                                        <span className="db-stat-icon db-tone-red">
                                            <i className="bi bi-flag"></i>
                                        </span>
                                        <span className="db-attn-value">{insights.highOpen}</span>
                                        <span className="db-attn-label">High priority open</span>
                                    </div>
                                </div>

                                <div className="col-12">
                                    <div className="db-card">
                                        <h6 className="db-card-title">Open tasks by priority</h6>
                                        {insights.openCount === 0 ? (
                                            <p className="db-muted mb-0">No open tasks — nice work!</p>
                                        ) : (
                                            Object.entries(PRIORITY_META).map(([key, meta]) => (
                                                <div className="db-bar-row" key={key}>
                                                    <span className="db-bar-label">{meta.label}</span>
                                                    <div className="db-bar-track">
                                                        <div
                                                            className={`db-bar-fill db-bg-${meta.tone}`}
                                                            style={{
                                                                width: `${(insights.priority[key] / maxPriority) * 100}%`,
                                                            }}
                                                        ></div>
                                                    </div>
                                                    <strong className="db-bar-count">{insights.priority[key]}</strong>
                                                </div>
                                            ))
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Lists */}
                    <div className="row g-3 mb-3">
                        <div className="col-lg-6">
                            <div className="db-card h-100">
                                <div className="db-card-head">
                                    <h6 className="db-card-title mb-0">Upcoming &amp; overdue</h6>
                                    <Link to="/tasks" className="db-link">
                                        View all
                                    </Link>
                                </div>
                                {insights.deadlines.length === 0 ? (
                                    <p className="db-muted mb-0">No open tasks with a due date.</p>
                                ) : (
                                    <ul className="db-list">{insights.deadlines.map((t) => renderTaskRow(t))}</ul>
                                )}
                            </div>
                        </div>

                        <div className="col-lg-6">
                            <div className="db-card h-100">
                                <div className="db-card-head">
                                    <h6 className="db-card-title mb-0">Recently added</h6>
                                    <Link to="/tasks" className="db-link">
                                        View all
                                    </Link>
                                </div>
                                {insights.recent.length === 0 ? (
                                    <p className="db-muted mb-0">Nothing added yet.</p>
                                ) : (
                                    <ul className="db-list">{insights.recent.map((t) => renderTaskRow(t, false))}</ul>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Admin: tasks per user */}
                    {isAdmin && userCounts.length > 0 && (
                        <div className="db-card">
                            <div className="db-card-head">
                                <h6 className="db-card-title mb-0">Tasks per user</h6>
                                <span className="db-muted">{userCounts.length} users</span>
                            </div>
                            <ul className="db-users">
                                {[...userCounts]
                                    .sort((a, b) => b.task_count - a.task_count)
                                    .map((u) => (
                                        <li key={u.name}>
                                            <span className="db-avatar">{getInitials(u.name)}</span>
                                            <span className="db-user-name">{u.name}</span>
                                            <div className="db-bar-track">
                                                <div
                                                    className="db-bar-fill db-bg-violet"
                                                    style={{ width: `${(u.task_count / maxUserCount) * 100}%` }}
                                                ></div>
                                            </div>
                                            <strong className="db-bar-count">{u.task_count}</strong>
                                        </li>
                                    ))}
                            </ul>
                        </div>
                    )}
                </>
            )}
        </div>
    );
};

export default Dashboard;