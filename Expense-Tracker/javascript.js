"use strict";

/* =========================================================
   Expense Tracker - Vanilla JavaScript
   Concepts: state management, pure functions, array methods
   (filter/map/reduce/sort), event delegation, localStorage,
   Intl formatting, form validation, CSV export.
   ========================================================= */

const STORAGE_KEY = "expense-tracker:transactions";
const THEME_KEY = "expense-tracker:theme";
const CATEGORIES = ["Food", "Transport", "Bills", "Shopping", "Health", "Salary", "Other"];

const state = {
  transactions: loadTransactions(),
  editingId: null,
  filters: { search: "", type: "all", category: "all", month: "" },
  sortBy: "date-desc",
};

const $ = (id) => document.getElementById(id);
const el = {
  form: $("txForm"),
  formTitle: $("formTitle"),
  description: $("description"),
  amount: $("amount"),
  type: $("type"),
  category: $("category"),
  date: $("date"),
  error: $("formError"),
  submitBtn: $("submitBtn"),
  cancelEdit: $("cancelEdit"),
  list: $("txList"),
  empty: $("emptyState"),
  income: $("totalIncome"),
  expense: $("totalExpense"),
  balance: $("balance"),
  breakdown: $("breakdown"),
  search: $("search"),
  filterType: $("filterType"),
  filterCategory: $("filterCategory"),
  filterMonth: $("filterMonth"),
  sortBy: $("sortBy"),
  exportCsv: $("exportCsv"),
  clearAll: $("clearAll"),
  themeToggle: $("themeToggle"),
};

function loadTransactions() {
  try {
    const data = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

function saveTransactions() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.transactions));
}

const formatMoney = (n) =>
  new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);

const todayISO = () => new Date().toISOString().slice(0, 10);

const generateId = () =>
  (crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + Math.random()));

const escapeHTML = (str) =>
  str.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

function validate({ description, amount, date }) {
  if (!description.trim()) return "Description likhna zaroori hai.";
  if (!Number.isFinite(amount) || amount <= 0) return "Amount 0 se zyada hona chahiye.";
  if (!date) return "Date select karein.";
  return "";
}

function getVisibleTransactions(transactions, { search, type, category, month }, sortBy) {
  const q = search.trim().toLowerCase();

  const filtered = transactions.filter((t) => {
    if (type !== "all" && t.type !== type) return false;
    if (category !== "all" && t.category !== category) return false;
    if (month && !t.date.startsWith(month)) return false;
    if (q && !t.description.toLowerCase().includes(q)) return false;
    return true;
  });

  const sorters = {
    "date-desc": (a, b) => b.date.localeCompare(a.date),
    "date-asc": (a, b) => a.date.localeCompare(b.date),
    "amount-desc": (a, b) => b.amount - a.amount,
    "amount-asc": (a, b) => a.amount - b.amount,
  };
  return filtered.sort(sorters[sortBy]);
}

function calculateTotals(transactions) {
  return transactions.reduce(
    (acc, t) => {
      acc[t.type] += t.amount;
      return acc;
    },
    { income: 0, expense: 0 }
  );
}

function expensesByCategory(transactions) {
  const map = transactions
    .filter((t) => t.type === "expense")
    .reduce((acc, t) => {
      acc[t.category] = (acc[t.category] || 0) + t.amount;
      return acc;
    }, {});
  return Object.entries(map).sort((a, b) => b[1] - a[1]);
}

function renderCategoryOptions() {
  const opts = CATEGORIES.map((c) => `<option value="${c}">${c}</option>`).join("");
  el.category.innerHTML = opts;
  el.filterCategory.innerHTML = `<option value="all">All categories</option>${opts}`;
}

function renderSummary(visible) {
  const { income, expense } = calculateTotals(visible);
  el.income.textContent = formatMoney(income);
  el.expense.textContent = formatMoney(expense);
  const bal = income - expense;
  el.balance.textContent = formatMoney(bal);
  el.balance.style.color = bal < 0 ? "var(--expense)" : "var(--income)";
}

function renderBreakdown(visible) {
  const data = expensesByCategory(visible);
  if (!data.length) {
    el.breakdown.innerHTML = `<li class="tx__meta">Abhi koi expense nahi.</li>`;
    return;
  }
  const max = data[0][1];
  el.breakdown.innerHTML = data
    .map(([cat, total]) => `
      <li>
        <div class="breakdown__top"><span>${cat}</span><strong>${formatMoney(total)}</strong></div>
        <div class="bar"><span style="width:${(total / max) * 100}%"></span></div>
      </li>`)
    .join("");
}

function renderList(visible) {
  el.empty.hidden = visible.length > 0;
  el.list.innerHTML = visible
    .map((t) => `
      <li class="tx tx--${t.type}" data-id="${t.id}">
        <div>
          <div class="tx__title">${escapeHTML(t.description)}</div>
          <div class="tx__meta">${t.category} • ${t.date}</div>
        </div>
        <div class="tx__amount">${t.type === "expense" ? "-" : "+"}${formatMoney(t.amount)}</div>
        <div class="tx__actions">
          <button class="icon-btn" data-action="edit" aria-label="Edit">✏️</button>
          <button class="icon-btn" data-action="delete" aria-label="Delete">🗑️</button>
        </div>
      </li>`)
    .join("");
}

function render() {
  const visible = getVisibleTransactions(state.transactions, state.filters, state.sortBy);
  renderList(visible);
  renderSummary(visible);
  renderBreakdown(visible);
}

function resetForm() {
  el.form.reset();
  el.date.value = todayISO();
  el.error.textContent = "";
  state.editingId = null;
  el.formTitle.textContent = "Add Transaction";
  el.submitBtn.textContent = "Add";
  el.cancelEdit.hidden = true;
}

function startEdit(id) {
  const t = state.transactions.find((tx) => tx.id === id);
  if (!t) return;
  state.editingId = id;
  el.description.value = t.description;
  el.amount.value = t.amount;
  el.type.value = t.type;
  el.category.value = t.category;
  el.date.value = t.date;
  el.formTitle.textContent = "Edit Transaction";
  el.submitBtn.textContent = "Update";
  el.cancelEdit.hidden = false;
  el.description.focus();
}

function handleSubmit(e) {
  e.preventDefault();

  const data = {
    description: el.description.value.trim(),
    amount: parseFloat(el.amount.value),
    type: el.type.value,
    category: el.category.value,
    date: el.date.value,
  };

  const error = validate(data);
  if (error) {
    el.error.textContent = error;
    return;
  }

  if (state.editingId) {
    state.transactions = state.transactions.map((t) =>
      t.id === state.editingId ? { ...t, ...data } : t
    );
  } else {
    state.transactions.push({ id: generateId(), ...data });
  }

  saveTransactions();
  resetForm();
  render();
}

function deleteTransaction(id) {
  if (!confirm("Is transaction ko delete karna hai?")) return;
  state.transactions = state.transactions.filter((t) => t.id !== id);
  if (state.editingId === id) resetForm();
  saveTransactions();
  render();
}

function exportCSV() {
  const visible = getVisibleTransactions(state.transactions, state.filters, state.sortBy);
  if (!visible.length) return alert("Export karne ke liye koi data nahi.");

  const header = ["Date", "Description", "Type", "Category", "Amount"];
  const rows = visible.map((t) =>
    [t.date, `"${t.description.replace(/"/g, '""')}"`, t.type, t.category, t.amount.toFixed(2)].join(",")
  );
  const blob = new Blob([[header.join(","), ...rows].join("\n")], { type: "text/csv;charset=utf-8;" });

  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `expenses-${todayISO()}.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
}

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  el.themeToggle.textContent = theme === "dark" ? "☀️" : "🌙";
  localStorage.setItem(THEME_KEY, theme);
}

el.form.addEventListener("submit", handleSubmit);
el.cancelEdit.addEventListener("click", resetForm);

el.list.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-action]");
  if (!btn) return;
  const id = btn.closest(".tx").dataset.id;
  btn.dataset.action === "edit" ? startEdit(id) : deleteTransaction(id);
});

const bindFilter = (node, key) =>
  node.addEventListener("input", () => {
    state.filters[key] = node.value;
    render();
  });
bindFilter(el.search, "search");
bindFilter(el.filterType, "type");
bindFilter(el.filterCategory, "category");
bindFilter(el.filterMonth, "month");

el.sortBy.addEventListener("change", () => {
  state.sortBy = el.sortBy.value;
  render();
});

el.exportCsv.addEventListener("click", exportCSV);

el.clearAll.addEventListener("click", () => {
  if (!state.transactions.length) return;
  if (!confirm("Saari transactions delete ho jayengi. Pakka?")) return;
  state.transactions = [];
  saveTransactions();
  resetForm();
  render();
});

el.themeToggle.addEventListener("click", () => {
  applyTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark");
});

(function init() {
  renderCategoryOptions();
  applyTheme(
    localStorage.getItem(THEME_KEY) ||
      (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light")
  );
  resetForm();
  render();
})();
