import React, { useEffect, useRef, useState } from "react";
import api from "../../services/api";
import { useToast } from "../../context/ToastContext";
import "./AuditLog.css";

const DEFAULT_FILTERS = {
    action: "",
    search: "",
    from_date: "",
    to_date: "",
    per_page: 15,
};

const ACTION_META = {
    login: { label: "Login", tone: "green", icon: "bi-box-arrow-in-right" },
    logout: { label: "Logout", tone: "slate", icon: "bi-box-arrow-right" },
    create: { label: "Create", tone: "blue", icon: "bi-plus-circle" },
    update: { label: "Update", tone: "amber", icon: "bi-pencil-square" },
    delete: { label: "Delete", tone: "red", icon: "bi-trash" },
};

const getActionMeta = (action = "") => {
    const key = action.toLowerCase();
    return ACTION_META[key] || {
        label: key ? key.charAt(0).toUpperCase() + key.slice(1) : "Unknown",
        tone: "violet",
        icon: "bi-activity",
    };
};

const formatDate = (dateString) => {
    if (!dateString) return "-";

    const date = new Date(dateString);
    if (Number.isNaN(date.getTime())) return "-";

    return date.toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
};

const getInitials = (name = "") => {
    const words = name.trim().split(/\s+/).filter(Boolean);
    if (!words.length) return "A";
    return words.slice(0, 2).map((word) => word[0].toUpperCase()).join("");
};

const getPageList = (current, last) => {
    if (!last || last <= 5) {
        return Array.from({ length: last || 0 }, (_, index) => index + 1);
    }

    const pages = new Set([1, last, current, current - 1, current + 1]);
    if (current <= 3) [2, 3, 4].forEach((page) => pages.add(page));
    if (current >= last - 2) [last - 3, last - 2, last - 1].forEach((page) => pages.add(page));

    const sorted = [...pages].filter((page) => page >= 1 && page <= last).sort((a, b) => a - b);
    const result = [];

    sorted.forEach((page, index) => {
        if (index > 0 && page - sorted[index - 1] > 1) result.push(`ellipsis-${page}`);
        result.push(page);
    });

    return result;
};

const AuditLog = () => {
    const [logs, setLogs] = useState([]);
    const [pagination, setPagination] = useState({
        current_page: 1,
        last_page: 1,
        total: 0,
    });
    const [loading, setLoading] = useState(true);
    const [actions, setActions] = useState([]);
    const [filters, setFilters] = useState(DEFAULT_FILTERS);
    const requestId = useRef(0);
    const { showToast } = useToast();

    useEffect(() => {
        fetchActions();
        fetchLogs(1, DEFAULT_FILTERS);

        // Initial load only. Filter changes are applied through the Filter button.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const fetchActions = async () => {
        try {
            const res = await api.get("/audit-logs/actions");
            setActions(Array.isArray(res.data?.data) ? res.data.data : []);
        } catch (err) {
            console.error("Failed to fetch actions", err);
            showToast("Failed to fetch audit log actions", "error");
        }
    };

    const fetchLogs = async (page = 1, customFilters = filters) => {
        const currentRequest = ++requestId.current;
        const startTime = Date.now();
        setLoading(true);

        try {
            const params = new URLSearchParams({
                page: String(page),
                per_page: String(customFilters.per_page),
            });

            if (customFilters.action) params.set("action", customFilters.action);
            if (customFilters.search.trim()) params.set("search", customFilters.search.trim());
            if (customFilters.from_date) params.set("from_date", customFilters.from_date);
            if (customFilters.to_date) params.set("to_date", customFilters.to_date);

            const res = await api.get(`/audit-logs?${params.toString()}`);

            if (currentRequest !== requestId.current) return;

            // API response shape: { data: { data: [], current_page, last_page, total } }
            const paginationData = res.data?.data || {};

            setLogs(Array.isArray(paginationData.data) ? paginationData.data : []);
            setPagination({
                current_page: Number(paginationData.current_page) || 1,
                last_page: Number(paginationData.last_page) || 1,
                total: Number(paginationData.total) || 0,
            });
        } catch (err) {
            if (currentRequest !== requestId.current) return;
            console.error("Failed to fetch audit logs", err);
            showToast("Failed to fetch audit logs", "error");
        } finally {
            if (currentRequest === requestId.current) {
                // Keep the skeleton visible long enough, even when the API responds quickly.
                const elapsed = Date.now() - startTime;
                const remaining = Math.max(0, 600 - elapsed);

                if (remaining > 0) {
                    await new Promise((resolve) => window.setTimeout(resolve, remaining));
                }

                // Ignore this request if a newer filter/page request has started.
                if (currentRequest === requestId.current) {
                    setLoading(false);
                }
            }
        }
    };

    const handleFilterChange = (event) => {
        const { name, value } = event.target;
        setFilters((current) => ({ ...current, [name]: value }));
    };

    const applyFilters = (event) => {
        event.preventDefault();
        fetchLogs(1, filters);
    };

    const clearFilters = () => {
        setFilters(DEFAULT_FILTERS);
        fetchLogs(1, DEFAULT_FILTERS);
    };

    const handleRefresh = () => fetchLogs(pagination.current_page || 1, filters);

    const startItem = pagination.total === 0
        ? 0
        : (pagination.current_page - 1) * Number(filters.per_page) + 1;
    const endItem = Math.min(pagination.current_page * Number(filters.per_page), pagination.total);

    return (
        <div className="al-page">
            {/* Page header */}
            <div className="al-header">
                <div>
                    <h4 className="al-heading">Audit Logs</h4>
                    <p className="al-subheading">
                        Track account activity and changes across your workspace.
                    </p>
                </div>

                <div className="al-header-actions">
                    <div className="al-total">
                        <span className="al-total-label">Total events</span>
                        <strong>{pagination.total.toLocaleString("en-IN")}</strong>
                    </div>
                    <button
                        type="button"
                        className="btn btn-light al-icon-btn"
                        onClick={handleRefresh}
                        title="Refresh audit logs"
                        aria-label="Refresh audit logs"
                        disabled={loading}
                    >
                        <i className={`bi bi-arrow-clockwise ${loading ? "al-spin" : ""}`}></i>
                    </button>
                </div>
            </div>

            {/* Filters */}
            <form className="al-card al-filter-card" onSubmit={applyFilters}>
                <div className="al-card-heading">
                    <div className="al-section-icon">
                        <i className="bi bi-funnel"></i>
                    </div>
                    <div>
                        <h6 className="al-card-title">Filter activity</h6>
                        <p className="al-card-description">Narrow down events by action, keyword, or date.</p>
                    </div>
                </div>

                <div className="al-filter-grid">
                    <div className="al-field al-field-action">
                        <label htmlFor="al-action">Action</label>
                        <select
                            id="al-action"
                            className="form-select"
                            name="action"
                            value={filters.action}
                            onChange={handleFilterChange}
                        >
                            <option value="">All actions</option>
                            {actions.map((action) => (
                                <option key={action} value={action}>
                                    {action.charAt(0).toUpperCase() + action.slice(1)}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="al-field al-field-search">
                        <label htmlFor="al-search">Search</label>
                        <div className="al-input-wrap">
                            <i className="bi bi-search"></i>
                            <input
                                id="al-search"
                                type="search"
                                className="form-control"
                                name="search"
                                placeholder="Search descriptions..."
                                value={filters.search}
                                onChange={handleFilterChange}
                            />
                        </div>
                    </div>

                    <div className="al-field">
                        <label htmlFor="al-from-date">From date</label>
                        <input
                            id="al-from-date"
                            type="date"
                            className="form-control"
                            name="from_date"
                            value={filters.from_date}
                            onChange={handleFilterChange}
                        />
                    </div>

                    <div className="al-field">
                        <label htmlFor="al-to-date">To date</label>
                        <input
                            id="al-to-date"
                            type="date"
                            className="form-control"
                            name="to_date"
                            min={filters.from_date || undefined}
                            value={filters.to_date}
                            onChange={handleFilterChange}
                        />
                    </div>

                    <div className="al-field al-field-per-page">
                        <label htmlFor="al-per-page">Rows</label>
                        <select
                            id="al-per-page"
                            className="form-select"
                            name="per_page"
                            value={filters.per_page}
                            onChange={handleFilterChange}
                        >
                            <option value={10}>10</option>
                            <option value={15}>15</option>
                            <option value={25}>25</option>
                            <option value={50}>50</option>
                        </select>
                    </div>

                    <div className="al-filter-actions">
                        <button type="submit" className="btn btn-primary al-apply-btn" disabled={loading}>
                            <i className="bi bi-funnel me-2"></i>
                            Apply filters
                        </button>
                        <button
                            type="button"
                            className="btn btn-light al-clear-btn"
                            onClick={clearFilters}
                            title="Clear filters"
                            aria-label="Clear filters"
                        >
                            <i className="bi bi-arrow-counterclockwise"></i>
                        </button>
                    </div>
                </div>
            </form>

            {/* Activity table */}
            <section className="al-card al-table-card">
                <div className="al-table-heading">
                    <div>
                        <h6 className="al-card-title">Activity history</h6>
                        <p className="al-card-description">
                            {loading
                                ? "Fetching the latest activity..."
                                : pagination.total > 0
                                    ? `Showing ${startItem}–${endItem} of ${pagination.total} events`
                                    : "No activity to display"}
                        </p>
                    </div>
                    <span className="al-live-indicator">
                        <span></span>
                        Audit trail
                    </span>
                </div>

                {loading ? (
                    <div className="al-skeleton-wrap" aria-label="Loading audit logs" aria-busy="true">
                        <div className="al-skeleton-head">
                            {Array.from({ length: 7 }).map((_, index) => (
                                <span key={index} className="al-skeleton-line al-skeleton-heading-line"></span>
                            ))}
                        </div>
                        {Array.from({ length: 6 }).map((_, rowIndex) => (
                            <div className="al-skeleton-row" key={rowIndex}>
                                <span className="al-skeleton-line al-skeleton-short"></span>
                                <span className="al-skeleton-line al-skeleton-user"></span>
                                <span className="al-skeleton-line al-skeleton-medium"></span>
                                <span className="al-skeleton-line al-skeleton-medium"></span>
                                <span className="al-skeleton-line al-skeleton-long"></span>
                                <span className="al-skeleton-line al-skeleton-medium"></span>
                                <span className="al-skeleton-line al-skeleton-long"></span>
                            </div>
                        ))}
                    </div>
                ) : logs.length === 0 ? (
                    <div className="al-empty">
                        <div className="al-empty-icon">
                            <i className="bi bi-journal-x"></i>
                        </div>
                        <h6>No audit logs found</h6>
                        <p>Try changing your filters or clearing them to see more activity.</p>
                        <button type="button" className="btn btn-outline-primary" onClick={clearFilters}>
                            Clear filters
                        </button>
                    </div>
                ) : (
                    <div className="table-responsive al-table-responsive">
                        <table className="table al-table align-middle mb-0">
                            <thead>
                                <tr>
                                    <th className="al-number-col">#</th>
                                    <th>Admin user</th>
                                    <th>Action</th>
                                    <th>Entity</th>
                                    <th>Description</th>
                                    <th>IP address</th>
                                    <th>Timestamp</th>
                                </tr>
                            </thead>
                            <tbody>
                                {logs.map((log, index) => {
                                    const actionMeta = getActionMeta(log.action);
                                    const rowNumber = (pagination.current_page - 1) * Number(filters.per_page) + index + 1;

                                    return (
                                        <tr key={log.id}>
                                            <td className="al-row-number">{rowNumber}</td>
                                            <td>
                                                <div className="al-user">
                                                    <span className="al-avatar">{getInitials(log.user?.name)}</span>
                                                    <span className="al-user-info">
                                                        <strong>{log.user?.name || "Unknown user"}</strong>
                                                        <small>{log.user?.email || "—"}</small>
                                                    </span>
                                                </div>
                                            </td>
                                            <td>
                                                <span className={`al-action-badge al-tone-${actionMeta.tone}`}>
                                                    <i className={`bi ${actionMeta.icon}`}></i>
                                                    {actionMeta.label}
                                                </span>
                                            </td>
                                            <td>
                                                {log.entity_type ? (
                                                    <span className="al-entity">
                                                        <span>{log.entity_type}</span>
                                                        {log.entity_id != null && <small>#{log.entity_id}</small>}
                                                    </span>
                                                ) : (
                                                    <span className="al-muted">—</span>
                                                )}
                                            </td>
                                            <td>
                                                <span className="al-description" title={log.description || ""}>
                                                    {log.description || "—"}
                                                </span>
                                            </td>
                                            <td>
                                                <code className="al-ip">{log.ip_address || "—"}</code>
                                            </td>
                                            <td>
                                                <span className="al-date">{formatDate(log.created_at)}</span>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>

            {/* Pagination */}
            {!loading && pagination.last_page > 1 && (
                <div className="al-pagination">
                    <span className="al-pagination-info">
                        Page {pagination.current_page} of {pagination.last_page}
                    </span>
                    <nav aria-label="Audit log pagination">
                        <ul className="pagination mb-0">
                            <li className={`page-item ${pagination.current_page <= 1 ? "disabled" : ""}`}>
                                <button
                                    type="button"
                                    className="page-link"
                                    aria-label="Previous page"
                                    disabled={pagination.current_page <= 1}
                                    onClick={() => fetchLogs(pagination.current_page - 1)}
                                >
                                    <i className="bi bi-chevron-left"></i>
                                </button>
                            </li>

                            {getPageList(pagination.current_page, pagination.last_page).map((page) => (
                                typeof page === "string" ? (
                                    <li key={page} className="page-item disabled">
                                        <span className="page-link">…</span>
                                    </li>
                                ) : (
                                    <li key={page} className={`page-item ${pagination.current_page === page ? "active" : ""}`}>
                                        <button
                                            type="button"
                                            className="page-link"
                                            onClick={() => fetchLogs(page)}
                                        >
                                            {page}
                                        </button>
                                    </li>
                                )
                            ))}

                            <li className={`page-item ${pagination.current_page >= pagination.last_page ? "disabled" : ""}`}>
                                <button
                                    type="button"
                                    className="page-link"
                                    aria-label="Next page"
                                    disabled={pagination.current_page >= pagination.last_page}
                                    onClick={() => fetchLogs(pagination.current_page + 1)}
                                >
                                    <i className="bi bi-chevron-right"></i>
                                </button>
                            </li>
                        </ul>
                    </nav>
                </div>
            )}
        </div>
    );
};

export default AuditLog;
