import React, { useState, useEffect, useMemo } from 'react';

// Base API URL matching your Express backend in backend/server.js
const API_URL = 'http://localhost:5000/api/expenses';

// Exact category enum values defined in backend/models/Expense.js
const CATEGORIES = [
  'Food & Dining',
  'Transportation',
  'Bills & Utilities',
  'Shopping',
  'Education',
  'Entertainment',
  'Other',
];

// Category badge colors for clean visual distinction
const CATEGORY_COLORS = {
  'Food & Dining': { bg: '#fef3c7', text: '#92400e', border: '#fcd34d' },
  'Transportation': { bg: '#dbeafe', text: '#1e40af', border: '#93c5fd' },
  'Bills & Utilities': { bg: '#fee2e2', text: '#991b1b', border: '#fca5a5' },
  'Shopping': { bg: '#f3e8ff', text: '#6b21a8', border: '#d8b4fe' },
  'Education': { bg: '#d1fae5', text: '#065f46', border: '#6ee7b7' },
  'Entertainment': { bg: '#fce7f3', text: '#9d174d', border: '#f9a8d4' },
  'Other': { bg: '#f1f5f9', text: '#334155', border: '#cbd5e1' },
};

function App() {
  // Application State
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Budget State (persisted in localStorage so user can set a monthly target)
  const [monthlyBudget, setMonthlyBudget] = useState(() => {
    const saved = localStorage.getItem('spendwise_budget');
    return saved ? Number(saved) : 15000;
  });
  const [isEditingBudget, setIsEditingBudget] = useState(false);
  const [budgetInput, setBudgetInput] = useState(monthlyBudget);

  // Filter & Search State (wired to backend query params ?category=...&search=...)
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  // Form State (Create & Edit modes)
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({
    title: '',
    amount: '',
    category: 'Food & Dining',
    date: new Date().toISOString().split('T')[0],
    notes: '',
  });

  // Delete Confirmation Modal State (replaces browser confirm())
  const [deleteTarget, setDeleteTarget] = useState(null);

  // Helper to show temporary status banners
  const showBanner = (msg, isError = false) => {
    if (isError) {
      setError(msg);
      setSuccessMsg('');
    } else {
      setSuccessMsg(msg);
      setError('');
      setTimeout(() => setSuccessMsg(''), 3500);
    }
  };

  // Fetch expenses from Express backend with optional category & search filters
  const fetchExpenses = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (selectedCategory && selectedCategory !== 'All') {
        params.append('category', selectedCategory);
      }
      if (searchQuery.trim()) {
        params.append('search', searchQuery.trim());
      }

      const queryString = params.toString();
      const url = queryString ? `${API_URL}?${queryString}` : API_URL;

      const response = await fetch(url);
      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.error || 'Failed to fetch expenses');
      }

      setExpenses(result.data || []);
      setError('');
    } catch (err) {
      setError(
        err.message === 'Failed to fetch'
          ? 'Cannot connect to backend server at http://localhost:5000. Make sure "node server.js" is running!'
          : err.message
      );
    } finally {
      setLoading(false);
    }
  };

  // Re-fetch whenever category filter or search query changes
  useEffect(() => {
    const debounceTimer = setTimeout(() => {
      fetchExpenses();
    }, 250);
    return () => clearTimeout(debounceTimer);
  }, [selectedCategory, searchQuery]);

  // Handle form field changes
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  // Reset form back to Add mode
  const resetForm = () => {
    setEditingId(null);
    setFormData({
      title: '',
      amount: '',
      category: 'Food & Dining',
      date: new Date().toISOString().split('T')[0],
      notes: '',
    });
  };

  // Create or Update Expense (POST /api/expenses or PUT /api/expenses/:id)
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!formData.title.trim() || !formData.amount || Number(formData.amount) <= 0) {
      showBanner('Please enter a valid title and an amount greater than 0.', true);
      return;
    }

    try {
      setSubmitting(true);
      const payload = {
        title: formData.title.trim(),
        amount: parseFloat(formData.amount),
        category: formData.category,
        date: formData.date,
        notes: formData.notes.trim(),
      };

      const endpoint = editingId ? `${API_URL}/${editingId}` : API_URL;
      const method = editingId ? 'PUT' : 'POST';

      const response = await fetch(endpoint, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.error || 'Failed to save expense');
      }

      showBanner(editingId ? 'Expense updated successfully!' : 'Expense added to SpendWise!');
      resetForm();
      fetchExpenses();
    } catch (err) {
      showBanner(err.message, true);
    } finally {
      setSubmitting(false);
    }
  };

  // Populate form for editing an existing expense
  const handleEditClick = (expense) => {
    setEditingId(expense._id);
    setFormData({
      title: expense.title,
      amount: expense.amount,
      category: expense.category,
      date: expense.date,
      notes: expense.notes || '',
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Confirm and delete expense (DELETE /api/expenses/:id)
  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      const response = await fetch(`${API_URL}/${deleteTarget._id}`, {
        method: 'DELETE',
      });
      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.error || 'Failed to delete expense');
      }

      if (editingId === deleteTarget._id) {
        resetForm();
      }
      setDeleteTarget(null);
      showBanner('Expense deleted successfully.');
      fetchExpenses();
    } catch (err) {
      setDeleteTarget(null);
      showBanner(err.message, true);
    }
  };

  // Save updated monthly budget
  const handleSaveBudget = () => {
    const parsed = Number(budgetInput);
    if (parsed > 0) {
      setMonthlyBudget(parsed);
      localStorage.setItem('spendwise_budget', String(parsed));
      setIsEditingBudget(false);
      showBanner('Monthly budget updated!');
    }
  };

  // Computed summary metrics
  const totalSpent = useMemo(() => {
    return expenses.reduce((sum, item) => sum + Number(item.amount || 0), 0);
  }, [expenses]);

  const remainingBudget = monthlyBudget - totalSpent;
  const budgetPercentage = Math.min(100, Math.round((totalSpent / monthlyBudget) * 100));

  // Highest spending category breakdown
  const topCategory = useMemo(() => {
    if (expenses.length === 0) return 'None';
    const totals = {};
    expenses.forEach((e) => {
      totals[e.category] = (totals[e.category] || 0) + Number(e.amount || 0);
    });
    return Object.entries(totals).sort((a, b) => b[1] - a[1])[0][0];
  }, [expenses]);

  // Format currency in INR (₹)
  const formatCurrency = (val) =>
    new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 2,
    }).format(val);

  return (
    <div style={styles.page}>
      {/* Top Navigation Header */}
      <header style={styles.header}>
        <div style={styles.headerInner}>
          <div>
            <div style={styles.brandRow}>
              <span style={styles.logoBadge}>₹</span>
              <h1 style={styles.brandTitle}>SpendWise</h1>
            </div>
            <p style={styles.brandSubtitle}>Smart Personal Expense & Budget Tracker</p>
          </div>
          <div style={styles.statusPill}>
            <span style={styles.statusDot}></span>
            MERN Localhost Connected
          </div>
        </div>
      </header>

      <main style={styles.container}>
        {/* Status / Error Alerts */}
        {error && (
          <div style={styles.errorBanner}>
            <strong>Error:</strong> {error}
          </div>
        )}
        {successMsg && (
          <div style={styles.successBanner}>
            <strong>Done:</strong> {successMsg}
          </div>
        )}

        {/* Summary KPI Cards */}
        <section style={styles.statsGrid}>
          <div style={styles.statCard}>
            <span style={styles.statLabel}>Total Spent</span>
            <h2 style={styles.statValue}>{formatCurrency(totalSpent)}</h2>
            <span style={styles.statHint}>{expenses.length} recorded transaction(s)</span>
          </div>

          <div style={styles.statCard}>
            <div style={styles.budgetHeader}>
              <span style={styles.statLabel}>Monthly Budget</span>
              {!isEditingBudget ? (
                <button
                  type="button"
                  onClick={() => {
                    setBudgetInput(monthlyBudget);
                    setIsEditingBudget(true);
                  }}
                  style={styles.linkBtn}
                >
                  Edit
                </button>
              ) : (
                <button type="button" onClick={handleSaveBudget} style={styles.linkBtn}>
                  Save
                </button>
              )}
            </div>
            {!isEditingBudget ? (
              <h2 style={styles.statValue}>{formatCurrency(monthlyBudget)}</h2>
            ) : (
              <input
                type="number"
                value={budgetInput}
                onChange={(e) => setBudgetInput(e.target.value)}
                style={styles.budgetInput}
                min="1"
              />
            )}
            <div style={styles.progressTrack}>
              <div
                style={{
                  ...styles.progressFill,
                  width: `${budgetPercentage}%`,
                  backgroundColor: budgetPercentage > 90 ? '#ef4444' : '#10b981',
                }}
              />
            </div>
          </div>

          <div style={styles.statCard}>
            <span style={styles.statLabel}>Remaining Balance</span>
            <h2
              style={{
                ...styles.statValue,
                color: remainingBudget < 0 ? '#dc2626' : '#059669',
              }}
            >
              {formatCurrency(remainingBudget)}
            </h2>
            <span style={styles.statHint}>Top Category: {topCategory}</span>
          </div>
        </section>

        {/* Main 2-Column Workspace: Form on Left, History on Right */}
        <div style={styles.mainGrid}>
          {/* Add / Edit Expense Form */}
          <section style={styles.card}>
            <h3 style={styles.cardTitle}>
              {editingId ? 'Edit Expense' : 'Add New Expense'}
            </h3>
            <form onSubmit={handleSubmit} style={styles.form}>
              <div style={styles.fieldGroup}>
                <label style={styles.label}>Expense Title *</label>
                <input
                  type="text"
                  name="title"
                  placeholder="e.g., Lunch at Campus Cafe"
                  value={formData.title}
                  onChange={handleInputChange}
                  maxLength={100}
                  required
                  style={styles.input}
                />
              </div>

              <div style={styles.rowTwo}>
                <div style={styles.fieldGroup}>
                  <label style={styles.label}>Amount (₹) *</label>
                  <input
                    type="number"
                    name="amount"
                    placeholder="0.00"
                    step="0.01"
                    min="0.01"
                    value={formData.amount}
                    onChange={handleInputChange}
                    required
                    style={styles.input}
                  />
                </div>

                <div style={styles.fieldGroup}>
                  <label style={styles.label}>Date *</label>
                  <input
                    type="date"
                    name="date"
                    value={formData.date}
                    onChange={handleInputChange}
                    required
                    style={styles.input}
                  />
                </div>
              </div>

              <div style={styles.fieldGroup}>
                <label style={styles.label}>Category *</label>
                <select
                  name="category"
                  value={formData.category}
                  onChange={handleInputChange}
                  style={styles.input}
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div style={styles.fieldGroup}>
                <label style={styles.label}>Notes (Optional)</label>
                <textarea
                  name="notes"
                  rows="2"
                  placeholder="Add receipt details or payment method..."
                  value={formData.notes}
                  onChange={handleInputChange}
                  maxLength={300}
                  style={{ ...styles.input, resize: 'vertical' }}
                />
              </div>

              <div style={styles.btnRow}>
                <button type="submit" disabled={submitting} style={styles.primaryBtn}>
                  {submitting
                    ? 'Saving...'
                    : editingId
                    ? 'Update Expense'
                    : '+ Add Expense'}
                </button>
                {editingId && (
                  <button type="button" onClick={resetForm} style={styles.secondaryBtn}>
                    Cancel
                  </button>
                )}
              </div>
            </form>
          </section>

          {/* Expense History & Filters */}
          <section style={styles.card}>
            <div style={styles.listHeader}>
              <h3 style={styles.cardTitle}>Expense History</h3>
              <span style={styles.countBadge}>{expenses.length} items</span>
            </div>

            {/* Search & Category Filter Bar */}
            <div style={styles.filterBar}>
              <input
                type="text"
                placeholder="Search title or notes..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{ ...styles.input, flex: 1 }}
              />
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                style={{ ...styles.input, width: '190px' }}
              >
                <option value="All">All Categories</option>
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            {/* Expense List */}
            {loading ? (
              <div style={styles.emptyState}>Loading expenses from MongoDB...</div>
            ) : expenses.length === 0 ? (
              <div style={styles.emptyState}>
                No expenses found. Add your first expense using the form!
              </div>
            ) : (
              <div style={styles.expenseList}>
                {expenses.map((expense) => {
                  const badge = CATEGORY_COLORS[expense.category] || CATEGORY_COLORS.Other;
                  return (
                    <div key={expense._id} style={styles.expenseItem}>
                      <div style={styles.expenseMain}>
                        <div style={styles.expenseTopRow}>
                          <span style={styles.expenseTitle}>{expense.title}</span>
                          <span
                            style={{
                              ...styles.categoryTag,
                              backgroundColor: badge.bg,
                              color: badge.text,
                              borderColor: badge.border,
                            }}
                          >
                            {expense.category}
                          </span>
                        </div>
                        <div style={styles.expenseMeta}>
                          <span>Date: {expense.date}</span>
                          {expense.notes && <span>• {expense.notes}</span>}
                        </div>
                      </div>

                      <div style={styles.expenseRight}>
                        <span style={styles.expenseAmount}>
                          {formatCurrency(expense.amount)}
                        </span>
                        <div style={styles.actionBtns}>
                          <button
                            type="button"
                            onClick={() => handleEditClick(expense)}
                            style={styles.editBtn}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(expense)}
                            style={styles.deleteBtn}
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </main>

      {/* Custom Delete Confirmation Modal */}
      {deleteTarget && (
        <div style={styles.modalOverlay}>
          <div style={styles.modalBox}>
            <h4 style={{ margin: '0 0 8px 0', fontSize: '18px', color: '#0f172a' }}>
              Delete Expense?
            </h4>
            <p style={{ margin: '0 0 20px 0', color: '#475569', fontSize: '14px' }}>
              Are you sure you want to remove <strong>{deleteTarget.title}</strong> (
              {formatCurrency(deleteTarget.amount)})? This cannot be undone.
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                style={styles.secondaryBtn}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                style={{ ...styles.primaryBtn, backgroundColor: '#dc2626' }}
              >
                Yes, Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Clean, responsive inline styles (works out-of-the-box without external CSS dependencies)
const styles = {
  page: {
    minHeight: '100vh',
    backgroundColor: '#f8fafc',
    color: '#0f172a',
    fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
  },
  header: {
    backgroundColor: '#0f172a',
    color: '#ffffff',
    padding: '20px 24px',
    borderBottom: '1px solid #1e293b',
  },
  headerInner: {
    maxWidth: '1120px',
    margin: '0 auto',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '12px',
  },
  brandRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
  },
  logoBadge: {
    backgroundColor: '#10b981',
    color: '#ffffff',
    width: '34px',
    height: '34px',
    borderRadius: '8px',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontWeight: '700',
    fontSize: '18px',
  },
  brandTitle: {
    margin: 0,
    fontSize: '22px',
    fontWeight: '700',
    letterSpacing: '-0.02em',
  },
  brandSubtitle: {
    margin: '4px 0 0 0',
    fontSize: '13px',
    color: '#94a3b8',
  },
  statusPill: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '8px',
    backgroundColor: '#1e293b',
    padding: '6px 12px',
    borderRadius: '999px',
    fontSize: '12px',
    color: '#cbd5e1',
  },
  statusDot: {
    width: '8px',
    height: '8px',
    borderRadius: '50%',
    backgroundColor: '#10b981',
  },
  container: {
    maxWidth: '1120px',
    margin: '0 auto',
    padding: '24px 20px 48px',
  },
  errorBanner: {
    backgroundColor: '#fef2f2',
    border: '1px solid #fecaca',
    color: '#991b1b',
    padding: '12px 16px',
    borderRadius: '10px',
    marginBottom: '20px',
    fontSize: '14px',
  },
  successBanner: {
    backgroundColor: '#ecfdf5',
    border: '1px solid #a7f3d0',
    color: '#065f46',
    padding: '12px 16px',
    borderRadius: '10px',
    marginBottom: '20px',
    fontSize: '14px',
  },
  statsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
    gap: '16px',
    marginBottom: '24px',
  },
  statCard: {
    backgroundColor: '#ffffff',
    border: '1px solid #e2e8f0',
    borderRadius: '12px',
    padding: '20px',
    boxShadow: '0 1px 3px rgba(15, 23, 42, 0.04)',
  },
  statLabel: {
    fontSize: '13px',
    fontWeight: '600',
    color: '#64748b',
    textTransform: 'uppercase',
    letterSpacing: '0.04em',
  },
  statValue: {
    margin: '8px 0 4px 0',
    fontSize: '26px',
    fontWeight: '700',
    color: '#0f172a',
  },
  statHint: {
    fontSize: '12px',
    color: '#64748b',
  },
  budgetHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  linkBtn: {
    background: 'none',
    border: 'none',
    color: '#059669',
    fontWeight: '600',
    fontSize: '13px',
    cursor: 'pointer',
    padding: 0,
  },
  budgetInput: {
    margin: '8px 0',
    padding: '6px 10px',
    fontSize: '18px',
    fontWeight: '600',
    border: '1px solid #cbd5e1',
    borderRadius: '6px',
    width: '140px',
  },
  progressTrack: {
    height: '6px',
    backgroundColor: '#e2e8f0',
    borderRadius: '999px',
    overflow: 'hidden',
    marginTop: '10px',
  },
  progressFill: {
    height: '100%',
    transition: 'width 0.3s ease',
  },
  mainGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
    gap: '24px',
    alignItems: 'start',
  },
  card: {
    backgroundColor: '#ffffff',
    border: '1px solid #e2e8f0',
    borderRadius: '12px',
    padding: '22px',
    boxShadow: '0 1px 3px rgba(15, 23, 42, 0.04)',
  },
  cardTitle: {
    margin: '0 0 16px 0',
    fontSize: '18px',
    fontWeight: '700',
    color: '#0f172a',
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '14px',
  },
  fieldGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
  },
  rowTwo: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '12px',
  },
  label: {
    fontSize: '13px',
    fontWeight: '600',
    color: '#334155',
  },
  input: {
    padding: '10px 12px',
    borderRadius: '8px',
    border: '1px solid #cbd5e1',
    fontSize: '14px',
    color: '#0f172a',
    backgroundColor: '#ffffff',
    outline: 'none',
  },
  btnRow: {
    display: 'flex',
    gap: '10px',
    marginTop: '4px',
  },
  primaryBtn: {
    flex: 1,
    padding: '11px 16px',
    backgroundColor: '#059669',
    color: '#ffffff',
    border: 'none',
    borderRadius: '8px',
    fontWeight: '600',
    fontSize: '14px',
    cursor: 'pointer',
  },
  secondaryBtn: {
    padding: '11px 16px',
    backgroundColor: '#f1f5f9',
    color: '#334155',
    border: '1px solid #cbd5e1',
    borderRadius: '8px',
    fontWeight: '600',
    fontSize: '14px',
    cursor: 'pointer',
  },
  listHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '12px',
  },
  countBadge: {
    backgroundColor: '#f1f5f9',
    color: '#475569',
    padding: '4px 10px',
    borderRadius: '999px',
    fontSize: '12px',
    fontWeight: '600',
  },
  filterBar: {
    display: 'flex',
    gap: '10px',
    marginBottom: '16px',
    flexWrap: 'wrap',
  },
  expenseList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
    maxHeight: '520px',
    overflowY: 'auto',
  },
  expenseItem: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '12px',
    padding: '14px',
    borderRadius: '10px',
    border: '1px solid #e2e8f0',
    backgroundColor: '#f8fafc',
  },
  expenseMain: {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
    minWidth: 0,
  },
  expenseTopRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    flexWrap: 'wrap',
  },
  expenseTitle: {
    fontWeight: '600',
    fontSize: '15px',
    color: '#0f172a',
  },
  categoryTag: {
    fontSize: '11px',
    fontWeight: '600',
    padding: '2px 8px',
    borderRadius: '999px',
    border: '1px solid',
  },
  expenseMeta: {
    display: 'flex',
    gap: '8px',
    fontSize: '12px',
    color: '#64748b',
    flexWrap: 'wrap',
  },
  expenseRight: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-end',
    gap: '6px',
    flexShrink: 0,
  },
  expenseAmount: {
    fontWeight: '700',
    fontSize: '16px',
    color: '#0f172a',
  },
  actionBtns: {
    display: 'flex',
    gap: '6px',
  },
  editBtn: {
    padding: '4px 10px',
    fontSize: '12px',
    fontWeight: '600',
    backgroundColor: '#e0f2fe',
    color: '#0369a1',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
  },
  deleteBtn: {
    padding: '4px 10px',
    fontSize: '12px',
    fontWeight: '600',
    backgroundColor: '#fee2e2',
    color: '#b91c1c',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
  },
  emptyState: {
    textAlign: 'center',
    padding: '36px 16px',
    color: '#64748b',
    fontSize: '14px',
    backgroundColor: '#f8fafc',
    borderRadius: '10px',
    border: '1px dashed #cbd5e1',
  },
  modalOverlay: {
    position: 'fixed',
    inset: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '16px',
    zIndex: 50,
  },
  modalBox: {
    backgroundColor: '#ffffff',
    borderRadius: '12px',
    padding: '24px',
    maxWidth: '400px',
    width: '100%',
    boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
  },
};

export default App;