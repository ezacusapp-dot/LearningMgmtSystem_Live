"use client";

// app/(your-admin-route)/school-subscription-master/page.tsx

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

const API = "/api/school-subscription-master";
const LIMIT = 10;

type DiscountType = "NONE" | "PERCENT" | "FLAT";

interface Plan {
  id: string;
  name: string;
  minStudents: number;
  maxStudents: number;
  price: number;
  discountType: DiscountType;
  discountValue: number;
  isActive: boolean;
  createdAt: string;
}

interface PaginatedResponse {
  success: boolean;
  data: Plan[];
  total: number;
  page: number;
  limit: number;
  totalPages?: number;
  message?: string;
}

const emptyForm = {
  name: "",
  minStudents: "",
  maxStudents: "",
  price: "",
  discountType: "NONE" as DiscountType,
  discountValue: "",
  isActive: true,
};

const inr = (n: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(n);

const calcFinal = (price: number, type: DiscountType, value: number) => {
  if (type === "PERCENT") return Math.max(0, price - (price * value) / 100);
  if (type === "FLAT") return Math.max(0, price - value);
  return price;
};

export default function SchoolSubscriptionMasterPage() {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState(""); // what the user types
  const [search, setSearch] = useState(""); // debounced value sent to API
  const [loading, setLoading] = useState(false);
  const [listError, setListError] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<Plan | null>(null);
  const [deleteItem, setDeleteItem] = useState<Plan | null>(null);

  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");
  const [deleteError, setDeleteError] = useState("");
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [toast, setToast] = useState<{ text: string; type: "ok" | "err" } | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const requestId = useRef(0); // guards against out-of-order responses
  const appliedSearch = useRef(""); // last search value pushed to the API

  const totalPages = Math.max(1, Math.ceil(total / LIMIT));

  const showToast = (text: string, type: "ok" | "err" = "ok") => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast({ text, type });
    toastTimer.current = setTimeout(() => setToast(null), 3000);
  };

  /* ───────────── LIST ───────────── */
  const fetchData = useCallback(async () => {
    const myId = ++requestId.current;
    setLoading(true);
    setListError("");
    try {
      const res = await fetch(
        `${API}?page=${page}&limit=${LIMIT}&search=${encodeURIComponent(search)}`,
        { cache: "no-store" }
      );
      const json: PaginatedResponse = await res.json();
      if (myId !== requestId.current) return; // a newer request superseded this one

      if (!json.success) {
        setListError(json.message || "Failed to load plans");
        return;
      }

      // e.g. last item on the last page was deleted → step back one page
      const pages = Math.max(1, Math.ceil(json.total / LIMIT));
      if (page > pages) {
        setPage(pages);
        return;
      }

      setPlans(json.data);
      setTotal(json.total);
    } catch (e) {
      if (myId !== requestId.current) return;
      console.error(e);
      setListError("Network error, could not load plans");
    } finally {
      if (myId === requestId.current) setLoading(false);
    }
  }, [page, search]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  /* debounce the search box (400ms) */
  useEffect(() => {
    const t = setTimeout(() => {
      const next = searchInput.trim();
      if (next !== appliedSearch.current) {
        appliedSearch.current = next;
        setSearch(next);
        setPage(1);
      }
    }, 400);
    return () => clearTimeout(t);
  }, [searchInput]);

  /* live preview of final price in the modal */
  const preview = useMemo(() => {
    const price = Number(form.price);
    if (!form.price || isNaN(price)) return null;
    const dv = Number(form.discountValue) || 0;
    const final = calcFinal(price, form.discountType, dv);
    return { price, final, saved: price - final };
  }, [form.price, form.discountType, form.discountValue]);

  /* ───────────── MODAL HELPERS ───────────── */
  const openAdd = () => {
    setEditItem(null);
    setForm(emptyForm);
    setError("");
    setModalOpen(true);
  };

  const openEdit = (item: Plan) => {
    setEditItem(item);
    setForm({
      name: item.name,
      minStudents: String(item.minStudents),
      maxStudents: String(item.maxStudents),
      price: String(item.price),
      discountType: item.discountType,
      discountValue: item.discountType === "NONE" ? "" : String(item.discountValue),
      isActive: item.isActive,
    });
    setError("");
    setModalOpen(true);
  };

  const closeModal = () => {
    if (saving) return;
    setModalOpen(false);
    setEditItem(null);
    setError("");
  };

  const openDelete = (item: Plan) => {
    setDeleteError("");
    setDeleteItem(item);
  };

  const closeDelete = () => {
    if (deleting) return;
    setDeleteItem(null);
    setDeleteError("");
  };

  /* ───────────── CREATE / UPDATE ───────────── */
  const validate = (): string => {
    if (!form.name.trim()) return "Plan name is required";
    if (form.minStudents === "" || form.maxStudents === "")
      return "Student range (min and max) is required";
    const min = Number(form.minStudents);
    const max = Number(form.maxStudents);
    if (!Number.isInteger(min) || !Number.isInteger(max))
      return "Student range must be whole numbers";
    if (min < 0 || max < 0) return "Student range cannot be negative";
    if (min > max) return "Min students cannot be greater than max students";
    if (form.price === "" || isNaN(Number(form.price)) || Number(form.price) < 0)
      return "Valid price is required";
    if (form.discountType !== "NONE") {
      const dv = Number(form.discountValue);
      if (form.discountValue === "" || isNaN(dv) || dv < 0)
        return "Enter a valid discount value";
      if (form.discountType === "PERCENT" && dv > 100)
        return "Percentage discount cannot exceed 100";
      if (form.discountType === "FLAT" && dv > Number(form.price))
        return "Flat discount cannot exceed the price";
    }
    return "";
  };

  const handleSave = async () => {
    if (saving) return;
    const msg = validate();
    if (msg) {
      setError(msg);
      return;
    }
    setSaving(true);
    setError("");
    try {
      const payload = {
        name: form.name.trim(),
        minStudents: Number(form.minStudents),
        maxStudents: Number(form.maxStudents),
        price: Number(form.price),
        discountType: form.discountType,
        discountValue:
          form.discountType === "NONE" ? 0 : Number(form.discountValue),
        isActive: editItem ? form.isActive : true,
      };

      const res = await fetch(editItem ? `${API}/${editItem.id}` : API, {
        method: editItem ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();

      if (!json.success) {
        // validation / duplicate name / "Student range overlaps…" etc.
        setError(json.message || "Something went wrong");
        return;
      }

      setModalOpen(false);
      setEditItem(null);
      showToast(json.message || (editItem ? "Plan Updated Successfully" : "Plan Added Successfully"));
      fetchData();
    } catch (e) {
      console.error(e);
      setError("Network error, please try again");
    } finally {
      setSaving(false);
    }
  };

  /* ───────────── DELETE ───────────── */
  const handleDelete = async () => {
    if (!deleteItem || deleting) return;
    setDeleting(true);
    setDeleteError("");
    try {
      const res = await fetch(`${API}/${deleteItem.id}`, { method: "DELETE" });
      const json = await res.json();

      if (!json.success) {
        setDeleteError(json.message || "Failed to delete plan");
        return;
      }

      setDeleteItem(null);
      showToast(json.message || "Plan Deleted Successfully");

      // deleted the only row on this page → go back a page (fetchData also guards this)
      if (plans.length === 1 && page > 1) setPage((p) => p - 1);
      else fetchData();
    } catch (e) {
      console.error(e);
      setDeleteError("Network error, please try again");
    } finally {
      setDeleting(false);
    }
  };

  /* ───────────── RENDER ───────────── */
  return (
    <div className="sp-page">
      {/* ── Header ── */}
      <div className="sp-header">
        <div>
          <h1 className="sp-title">Subscription Plans</h1>
          <p className="sp-subtitle">
            Manage school subscription pricing by student range
          </p>
        </div>
        <button className="sp-btn-add" onClick={openAdd}>
          <span className="sp-btn-icon">+</span>
          Add Plan
        </button>
      </div>

      {/* ── Toolbar ── */}
      <div className="sp-toolbar">
        <div className="sp-search-wrap">
          <SearchIcon />
          <input
            className="sp-search"
            placeholder="Search plans..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
        </div>
        <span className="sp-count">
          {total} {total === 1 ? "record" : "records"}
        </span>
      </div>

      {listError && (
        <div className="sp-list-error">
          <span>{listError}</span>
          <button onClick={fetchData}>Retry</button>
        </div>
      )}

      {/* ── Table ── */}
      <div className="sp-table-wrap">
        <table className="sp-table">
          <thead>
            <tr>
              <th className="sp-th sp-th-no">Sr.No</th>
              <th className="sp-th">Plan Name</th>
              <th className="sp-th sp-th-center">Student Range</th>
              <th className="sp-th sp-th-right">Price</th>
              <th className="sp-th sp-th-center">Discount</th>
              <th className="sp-th sp-th-right">Final Price</th>
              <th className="sp-th sp-th-center">Status</th>
              <th className="sp-th">Created At</th>
              <th className="sp-th sp-th-center">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={9} className="sp-empty">
                  <div className="sp-spinner" />
                </td>
              </tr>
            ) : plans.length === 0 ? (
              <tr>
                <td colSpan={9} className="sp-empty">
                  <EmptyIcon />
                  <p>No plans found</p>
                </td>
              </tr>
            ) : (
              plans.map((plan, idx) => {
                const final = calcFinal(plan.price, plan.discountType, plan.discountValue);
                return (
                  <tr key={plan.id} className="sp-tr">
                    <td className="sp-td sp-td-no">{(page - 1) * LIMIT + idx + 1}</td>
                    <td className="sp-td sp-td-name">{plan.name}</td>
                    <td className="sp-td sp-td-center">
                      <span className="sp-badge-range">
                        {plan.minStudents} – {plan.maxStudents}
                      </span>
                    </td>
                    <td className="sp-td sp-td-right">{inr(plan.price)}</td>
                    <td className="sp-td sp-td-center">
                      {plan.discountType === "NONE" ? (
                        <span className="sp-dash">—</span>
                      ) : (
                        <span className="sp-badge-discount">
                          {plan.discountType === "PERCENT"
                            ? `${plan.discountValue}%`
                            : inr(plan.discountValue)}
                        </span>
                      )}
                    </td>
                    <td className="sp-td sp-td-right sp-td-final">{inr(final)}</td>
                    <td className="sp-td sp-td-center">
                      <span
                        className={`sp-badge-status ${plan.isActive ? "active" : "inactive"}`}
                      >
                        {plan.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="sp-td sp-td-date">
                      {new Date(plan.createdAt).toLocaleDateString("en-IN", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })}
                    </td>
                    <td className="sp-td sp-td-actions">
                      <button
                        className="sp-icon-btn edit"
                        title="Edit"
                        onClick={() => openEdit(plan)}
                      >
                        <EditIcon />
                      </button>
                      <button
                        className="sp-icon-btn delete"
                        title="Delete"
                        onClick={() => openDelete(plan)}
                      >
                        <DeleteIcon />
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* ── Pagination ── */}
      {totalPages > 1 && (
        <div className="sp-pagination">
          <button
            className="sp-page-btn"
            disabled={page === 1}
            onClick={() => setPage((p) => p - 1)}
          >
            ‹ Prev
          </button>
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
            <button
              key={p}
              className={`sp-page-btn ${p === page ? "active" : ""}`}
              onClick={() => setPage(p)}
            >
              {p}
            </button>
          ))}
          <button
            className="sp-page-btn"
            disabled={page === totalPages}
            onClick={() => setPage((p) => p + 1)}
          >
            Next ›
          </button>
        </div>
      )}

      {/* ── Add / Edit Modal ── */}
      {modalOpen && (
        <div className="sp-overlay" onClick={closeModal}>
          <div className="sp-modal" onClick={(e) => e.stopPropagation()}>
            <div className="sp-modal-header">
              <h2 className="sp-modal-title">{editItem ? "Edit Plan" : "Add Plan"}</h2>
              <button className="sp-modal-close" onClick={closeModal}>
                ✕
              </button>
            </div>

            <div className="sp-modal-body">
              {error && <div className="sp-error">{error}</div>}

              <div className="sp-field">
                <label className="sp-label">
                  Plan Name <span className="sp-req">*</span>
                </label>
                <input
                  className="sp-input"
                  placeholder="e.g. Starter"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>

              <div className="sp-field-row-2">
                <div className="sp-field">
                  <label className="sp-label">
                    Min Students <span className="sp-req">*</span>
                  </label>
                  <input
                    className="sp-input"
                    type="number"
                    min={0}
                    placeholder="e.g. 0"
                    value={form.minStudents}
                    onChange={(e) => setForm({ ...form, minStudents: e.target.value })}
                  />
                </div>
                <div className="sp-field">
                  <label className="sp-label">
                    Max Students <span className="sp-req">*</span>
                  </label>
                  <input
                    className="sp-input"
                    type="number"
                    min={0}
                    placeholder="e.g. 100"
                    value={form.maxStudents}
                    onChange={(e) => setForm({ ...form, maxStudents: e.target.value })}
                  />
                </div>
              </div>

              <div className="sp-field">
                <label className="sp-label">
                  Price (₹) <span className="sp-req">*</span>
                </label>
                <input
                  className="sp-input"
                  type="number"
                  min={0}
                  placeholder="e.g. 5000"
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                />
              </div>

              <div className="sp-field-row-2">
                <div className="sp-field">
                  <label className="sp-label">Discount Type</label>
                  <select
                    className="sp-input"
                    value={form.discountType}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        discountType: e.target.value as DiscountType,
                        discountValue: "",
                      })
                    }
                  >
                    <option value="NONE">No discount</option>
                    <option value="PERCENT">Percentage (%)</option>
                    <option value="FLAT">Flat amount (₹)</option>
                  </select>
                </div>
                <div className="sp-field">
                  <label className="sp-label">Discount Value</label>
                  <input
                    className="sp-input"
                    type="number"
                    min={0}
                    max={form.discountType === "PERCENT" ? 100 : undefined}
                    disabled={form.discountType === "NONE"}
                    placeholder={form.discountType === "PERCENT" ? "e.g. 10" : "e.g. 500"}
                    value={form.discountValue}
                    onChange={(e) => setForm({ ...form, discountValue: e.target.value })}
                  />
                </div>
              </div>

              {preview && (
                <div className="sp-preview">
                  <div className="sp-preview-row">
                    <span>Price</span>
                    <span>{inr(preview.price)}</span>
                  </div>
                  {preview.saved > 0 && (
                    <div className="sp-preview-row sp-preview-save">
                      <span>Discount</span>
                      <span>− {inr(preview.saved)}</span>
                    </div>
                  )}
                  <div className="sp-preview-row sp-preview-final">
                    <span>Final Price</span>
                    <span>{inr(preview.final)}</span>
                  </div>
                </div>
              )}

              {editItem && (
                <div className="sp-field sp-field-inline">
                  <label className="sp-label">Status</label>
                  <div className="sp-toggle-wrap">
                    <button
                      type="button"
                      className={`sp-toggle ${form.isActive ? "on" : ""}`}
                      onClick={() => setForm({ ...form, isActive: !form.isActive })}
                    >
                      <span className="sp-toggle-knob" />
                    </button>
                    <span className="sp-toggle-label">
                      {form.isActive ? "Active" : "Inactive"}
                    </span>
                  </div>
                </div>
              )}
            </div>

            <div className="sp-modal-footer">
              <button className="sp-btn-cancel" onClick={closeModal} disabled={saving}>
                Cancel
              </button>
              <button className="sp-btn-save" onClick={handleSave} disabled={saving}>
                {saving ? "Saving..." : editItem ? "Update" : "Create"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Delete Confirm Modal ── */}
      {deleteItem && (
        <div className="sp-overlay" onClick={closeDelete}>
          <div className="sp-modal sp-modal-sm" onClick={(e) => e.stopPropagation()}>
            <div className="sp-modal-header">
              <h2 className="sp-modal-title">Confirm Delete</h2>
              <button className="sp-modal-close" onClick={closeDelete}>
                ✕
              </button>
            </div>
            <div className="sp-modal-body">
              {deleteError && <div className="sp-error">{deleteError}</div>}
              <div className="sp-delete-warn">
                <WarnIcon />
                <p>
                  Are you sure you want to delete <strong>{deleteItem.name}</strong> (
                  {deleteItem.minStudents}–{deleteItem.maxStudents} students)? This
                  action cannot be undone.
                </p>
              </div>
            </div>
            <div className="sp-modal-footer">
              <button className="sp-btn-cancel" onClick={closeDelete} disabled={deleting}>
                Cancel
              </button>
              <button className="sp-btn-danger" onClick={handleDelete} disabled={deleting}>
                {deleting ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Toast ── */}
      {toast && <div className={`sp-toast ${toast.type}`}>{toast.text}</div>}

      <style>{styles}</style>
    </div>
  );
}

/* ──────────────────────────────────────────────
   Inline SVG Icons
────────────────────────────────────────────── */

function SearchIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
  );
}

function EditIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
    </svg>
  );
}

function DeleteIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="3 6 5 6 21 6" /><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
      <path d="M10 11v6" /><path d="M14 11v6" />
      <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
    </svg>
  );
}

function EmptyIcon() {
  return (
    <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ opacity: 0.3, marginBottom: 8 }}>
      <rect x="2" y="3" width="20" height="14" rx="2" ry="2" />
      <line x1="8" y1="21" x2="16" y2="21" />
      <line x1="12" y1="17" x2="12" y2="21" />
    </svg>
  );
}

function WarnIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0, color: "#e24b4a" }}>
      <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
      <line x1="12" y1="9" x2="12" y2="13" /><line x1="12" y1="17" x2="12.01" y2="17" />
    </svg>
  );
}

/* ──────────────────────────────────────────────
   Styles
────────────────────────────────────────────── */

const styles = `
  .sp-page {
    padding: 2rem 2.5rem;
    min-height: 100vh;
    background: #0f1117;
    color: #e2e8f0;
    font-family: 'DM Sans', 'Segoe UI', sans-serif;
  }

  .sp-header {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    margin-bottom: 2rem;
  }
  .sp-title {
    font-size: 1.6rem;
    font-weight: 600;
    color: #f1f5f9;
    margin: 0 0 4px;
    letter-spacing: -0.3px;
  }
  .sp-subtitle { font-size: 0.85rem; color: #64748b; margin: 0; }

  .sp-btn-add {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 0.55rem 1.1rem;
    background: #3b6d11;
    color: #c0dd97;
    border: 1px solid #639922;
    border-radius: 8px;
    font-size: 0.875rem;
    font-weight: 500;
    cursor: pointer;
    transition: background 0.15s, transform 0.1s;
    white-space: nowrap;
  }
  .sp-btn-add:hover { background: #27500a; }
  .sp-btn-add:active { transform: scale(0.97); }
  .sp-btn-icon { font-size: 1.15rem; line-height: 1; font-weight: 400; }

  .sp-toolbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    margin-bottom: 1.25rem;
  }
  .sp-search-wrap { position: relative; flex: 1; max-width: 360px; color: #64748b; }
  .sp-search-wrap svg {
    position: absolute; left: 12px; top: 50%;
    transform: translateY(-50%); pointer-events: none;
  }
  .sp-search {
    width: 100%;
    padding: 0.5rem 0.75rem 0.5rem 2.4rem;
    background: #1e2230;
    border: 1px solid #2d3448;
    border-radius: 8px;
    color: #e2e8f0;
    font-size: 0.875rem;
    outline: none;
    transition: border-color 0.15s;
    box-sizing: border-box;
  }
  .sp-search::placeholder { color: #475569; }
  .sp-search:focus { border-color: #639922; }
  .sp-count { font-size: 0.8rem; color: #475569; white-space: nowrap; }

  .sp-list-error {
    display: flex; align-items: center; justify-content: space-between; gap: 12px;
    margin-bottom: 1rem;
    padding: 0.6rem 0.85rem;
    background: #2a1212;
    border: 1px solid #7f1d1d;
    border-radius: 8px;
    color: #fca5a5;
    font-size: 0.82rem;
  }
  .sp-list-error button {
    background: transparent; border: 1px solid #7f1d1d; color: #fca5a5;
    border-radius: 6px; padding: 2px 10px; font-size: 0.78rem; cursor: pointer;
  }
  .sp-list-error button:hover { background: #3a1818; }

  .sp-table-wrap {
    background: #161b27;
    border: 1px solid #2d3448;
    border-radius: 12px;
    overflow-x: auto;
  }
  .sp-table { width: 100%; border-collapse: collapse; font-size: 0.875rem; }
  .sp-th {
    padding: 0.85rem 1.1rem;
    text-align: left;
    font-size: 0.78rem;
    font-weight: 500;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: #64748b;
    border-bottom: 1px solid #2d3448;
    background: #1a2030;
    white-space: nowrap;
  }
  .sp-th-no { width: 56px; }
  .sp-th-center { text-align: center; }
  .sp-th-right { text-align: right; }

  .sp-tr { transition: background 0.12s; }
  .sp-tr:hover { background: #1c2235; }
  .sp-tr:not(:last-child) td { border-bottom: 1px solid #1f2537; }

  .sp-td { padding: 0.85rem 1.1rem; color: #cbd5e1; vertical-align: middle; }
  .sp-td-no { color: #475569; font-size: 0.8rem; }
  .sp-td-name { font-weight: 500; color: #e2e8f0; }
  .sp-td-center { text-align: center; }
  .sp-td-right { text-align: right; font-variant-numeric: tabular-nums; }
  .sp-td-final { font-weight: 600; color: #c0dd97; }
  .sp-td-date { font-size: 0.82rem; color: #64748b; white-space: nowrap; }
  .sp-td-actions { text-align: center; white-space: nowrap; }

  .sp-badge-range {
    display: inline-block;
    padding: 2px 10px;
    background: #1e2a40;
    color: #7dd3fc;
    border: 1px solid #1e4a72;
    border-radius: 20px;
    font-size: 0.78rem;
    font-weight: 500;
    white-space: nowrap;
  }
  .sp-badge-discount {
    display: inline-block;
    padding: 2px 10px;
    background: #2a2210;
    color: #fbbf24;
    border: 1px solid #6b4e0f;
    border-radius: 20px;
    font-size: 0.78rem;
    font-weight: 500;
  }
  .sp-dash { color: #334155; font-size: 0.9rem; }
  .sp-badge-status {
    display: inline-block;
    padding: 3px 12px;
    border-radius: 20px;
    font-size: 0.78rem;
    font-weight: 500;
  }
  .sp-badge-status.active { background: #0f2d1a; color: #4ade80; border: 1px solid #166534; }
  .sp-badge-status.inactive { background: #2a1a1a; color: #f87171; border: 1px solid #7f1d1d; }

  .sp-icon-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    border-radius: 7px;
    border: 1px solid transparent;
    background: transparent;
    cursor: pointer;
    transition: background 0.15s, border-color 0.15s, transform 0.1s;
    margin: 0 2px;
  }
  .sp-icon-btn.edit { color: #60a5fa; }
  .sp-icon-btn.edit:hover { background: #0c253d; border-color: #1e4a72; color: #93c5fd; }
  .sp-icon-btn.delete { color: #f87171; }
  .sp-icon-btn.delete:hover { background: #2a0d0d; border-color: #7f1d1d; color: #fca5a5; }
  .sp-icon-btn:active { transform: scale(0.9); }

  .sp-empty { padding: 3.5rem 1rem; text-align: center; color: #475569; font-size: 0.875rem; }
  .sp-empty p { margin: 0; }
  .sp-spinner {
    width: 28px; height: 28px;
    border: 2px solid #2d3448;
    border-top-color: #639922;
    border-radius: 50%;
    animation: sp-spin 0.7s linear infinite;
    margin: 0 auto;
  }
  @keyframes sp-spin { to { transform: rotate(360deg); } }

  .sp-pagination { display: flex; justify-content: center; gap: 6px; margin-top: 1.5rem; flex-wrap: wrap; }
  .sp-page-btn {
    padding: 0.4rem 0.85rem;
    background: #1e2230;
    border: 1px solid #2d3448;
    border-radius: 7px;
    color: #94a3b8;
    font-size: 0.82rem;
    cursor: pointer;
    transition: background 0.12s, color 0.12s;
  }
  .sp-page-btn:hover:not(:disabled) { background: #1c2235; color: #e2e8f0; }
  .sp-page-btn.active { background: #27500a; border-color: #3b6d11; color: #c0dd97; font-weight: 500; }
  .sp-page-btn:disabled { opacity: 0.35; cursor: not-allowed; }

  .sp-overlay {
    position: fixed; inset: 0;
    background: rgba(0, 0, 0, 0.65);
    display: flex; align-items: center; justify-content: center;
    z-index: 50;
    backdrop-filter: blur(3px);
    animation: sp-fadeIn 0.15s ease;
  }
  @keyframes sp-fadeIn { from { opacity: 0; } to { opacity: 1; } }

  .sp-modal {
    background: #161b27;
    border: 1px solid #2d3448;
    border-radius: 14px;
    width: 100%;
    max-width: 500px;
    max-height: 92vh;
    overflow-y: auto;
    margin: 1rem;
    animation: sp-slideUp 0.2s ease;
  }
  .sp-modal-sm { max-width: 400px; }
  @keyframes sp-slideUp {
    from { opacity: 0; transform: translateY(16px); }
    to { opacity: 1; transform: translateY(0); }
  }

  .sp-modal-header {
    display: flex; align-items: center; justify-content: space-between;
    padding: 1.1rem 1.4rem;
    border-bottom: 1px solid #2d3448;
  }
  .sp-modal-title { font-size: 1rem; font-weight: 600; color: #f1f5f9; margin: 0; }
  .sp-modal-close {
    background: transparent; border: none; color: #64748b;
    font-size: 1rem; cursor: pointer; line-height: 1;
    padding: 4px; border-radius: 5px;
    transition: color 0.12s, background 0.12s;
  }
  .sp-modal-close:hover { color: #e2e8f0; background: #2d3448; }

  .sp-modal-body { padding: 1.4rem; }
  .sp-modal-footer {
    display: flex; justify-content: flex-end; gap: 10px;
    padding: 1rem 1.4rem;
    border-top: 1px solid #2d3448;
  }

  .sp-error {
    margin-bottom: 1.1rem;
    padding: 0.6rem 0.85rem;
    background: #2a1212;
    border: 1px solid #7f1d1d;
    border-radius: 8px;
    color: #fca5a5;
    font-size: 0.82rem;
  }

  .sp-field { margin-bottom: 1.1rem; }
  .sp-field:last-child { margin-bottom: 0; }
  .sp-field-row-2 {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 12px;
    margin-bottom: 1.1rem;
  }
  .sp-field-row-2 .sp-field { margin-bottom: 0; }
  .sp-field-inline { display: flex; align-items: center; justify-content: space-between; }
  .sp-label { display: block; font-size: 0.82rem; font-weight: 500; color: #94a3b8; margin-bottom: 6px; }
  .sp-field-inline .sp-label { margin-bottom: 0; }
  .sp-req { color: #f87171; }
  .sp-input {
    width: 100%;
    padding: 0.55rem 0.85rem;
    background: #1a2030;
    border: 1px solid #2d3448;
    border-radius: 8px;
    color: #e2e8f0;
    font-size: 0.875rem;
    outline: none;
    transition: border-color 0.15s;
    box-sizing: border-box;
  }
  .sp-input::placeholder { color: #475569; }
  .sp-input:focus { border-color: #639922; }
  .sp-input:disabled { opacity: 0.4; cursor: not-allowed; }
  select.sp-input { appearance: none; cursor: pointer; }

  .sp-preview {
    margin-bottom: 1.1rem;
    padding: 0.75rem 0.95rem;
    background: #1a2030;
    border: 1px dashed #2d3448;
    border-radius: 8px;
    font-size: 0.85rem;
  }
  .sp-preview-row { display: flex; justify-content: space-between; padding: 2px 0; color: #94a3b8; }
  .sp-preview-save { color: #fbbf24; }
  .sp-preview-final {
    margin-top: 6px; padding-top: 8px;
    border-top: 1px solid #2d3448;
    color: #c0dd97; font-weight: 600;
  }

  .sp-toggle-wrap { display: flex; align-items: center; gap: 10px; }
  .sp-toggle {
    width: 40px; height: 22px; border-radius: 11px;
    background: #2d3448; border: none; cursor: pointer;
    position: relative; transition: background 0.2s; padding: 0;
  }
  .sp-toggle.on { background: #3b6d11; }
  .sp-toggle-knob {
    position: absolute; top: 3px; left: 3px;
    width: 16px; height: 16px; border-radius: 50%;
    background: #fff; transition: transform 0.2s;
  }
  .sp-toggle.on .sp-toggle-knob { transform: translateX(18px); }
  .sp-toggle-label { font-size: 0.82rem; color: #94a3b8; }

  .sp-btn-cancel {
    padding: 0.5rem 1.1rem;
    background: transparent;
    border: 1px solid #2d3448;
    border-radius: 8px;
    color: #94a3b8;
    font-size: 0.875rem;
    cursor: pointer;
    transition: background 0.12s, color 0.12s;
  }
  .sp-btn-cancel:hover:not(:disabled) { background: #1e2230; color: #e2e8f0; }
  .sp-btn-cancel:disabled { opacity: 0.45; cursor: not-allowed; }

  .sp-btn-save {
    padding: 0.5rem 1.4rem;
    background: #3b6d11;
    border: 1px solid #639922;
    border-radius: 8px;
    color: #c0dd97;
    font-size: 0.875rem;
    font-weight: 500;
    cursor: pointer;
    transition: background 0.12s;
  }
  .sp-btn-save:hover:not(:disabled) { background: #27500a; }
  .sp-btn-save:disabled { opacity: 0.45; cursor: not-allowed; }

  .sp-btn-danger {
    padding: 0.5rem 1.4rem;
    background: #7f1d1d;
    border: 1px solid #991b1b;
    border-radius: 8px;
    color: #fca5a5;
    font-size: 0.875rem;
    font-weight: 500;
    cursor: pointer;
    transition: background 0.12s;
  }
  .sp-btn-danger:hover:not(:disabled) { background: #6b1a1a; }
  .sp-btn-danger:disabled { opacity: 0.45; cursor: not-allowed; }

  .sp-delete-warn { display: flex; gap: 14px; align-items: flex-start; }
  .sp-delete-warn p { font-size: 0.875rem; color: #94a3b8; margin: 0; line-height: 1.6; }
  .sp-delete-warn strong { color: #e2e8f0; }

  .sp-toast {
    position: fixed; bottom: 24px; right: 24px; z-index: 60;
    padding: 0.65rem 1rem;
    border-radius: 8px;
    font-size: 0.85rem;
    animation: sp-slideUp 0.2s ease;
    box-shadow: 0 8px 24px rgba(0,0,0,0.4);
  }
  .sp-toast.ok { background: #0f2d1a; color: #4ade80; border: 1px solid #166534; }
  .sp-toast.err { background: #2a1212; color: #fca5a5; border: 1px solid #7f1d1d; }
`;
