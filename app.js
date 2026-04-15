const incomeCategories = ["Salary", "Freelance", "Investment", "Bonus", "Other"];
const expenseCategories = ["Rent", "Groceries", "Transport", "Utilities", "Dining", "Health", "Other"];
const chartRegistry = [];

const state = {
  transactions: [],
  settings: {
    currency: "USD",
    dateFormat: "en-US",
    theme: "light",
  },
};

const currencySymbols = { USD: "$", EUR: "EUR ", GBP: "GBP " };

function randomBetween(min, max) {
  return Math.random() * (max - min) + min;
}

function chooseRandom(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function formatMoney(value) {
  const symbol = currencySymbols[state.settings.currency] || "$";
  return `${symbol}${value.toLocaleString(undefined, { maximumFractionDigits: 2, minimumFractionDigits: 2 })}`;
}

function formatDate(dateObj) {
  return new Intl.DateTimeFormat(state.settings.dateFormat).format(dateObj);
}

function buildCategoryOptions() {
  const incomeSelect = document.getElementById("incomeCategory");
  const expenseSelect = document.getElementById("expenseCategory");
  incomeSelect.innerHTML = incomeCategories.map((cat) => `<option value="${cat}">${cat}</option>`).join("");
  expenseSelect.innerHTML = expenseCategories.map((cat) => `<option value="${cat}">${cat}</option>`).join("");
}

function generate60DayDemoData() {
  const transactions = [];
  const now = new Date();
  const start = new Date(now);
  start.setDate(now.getDate() - 59);

  for (let i = 0; i < 60; i += 1) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    const weekday = d.getDay();
    const weekendFactor = weekday === 0 || weekday === 6 ? 1.15 : 1;

    if (i % 7 === 0 || i % 15 === 0) {
      transactions.push({
        id: crypto.randomUUID(),
        type: "income",
        date: d.toISOString().slice(0, 10),
        amount: Number((randomBetween(280, 950) * weekendFactor).toFixed(2)),
        category: chooseRandom(incomeCategories.slice(0, 4)),
        description: "Automated periodic income",
      });
    }

    const expensesPerDay = Math.floor(randomBetween(1, 4));
    for (let e = 0; e < expensesPerDay; e += 1) {
      transactions.push({
        id: crypto.randomUUID(),
        type: "expense",
        date: d.toISOString().slice(0, 10),
        amount: Number((randomBetween(15, 240) * weekendFactor).toFixed(2)),
        category: chooseRandom(expenseCategories),
        description: "Routine expense",
      });
    }

    if (i % 20 === 0) {
      transactions.push({
        id: crypto.randomUUID(),
        type: "income",
        date: d.toISOString().slice(0, 10),
        amount: Number(randomBetween(700, 1600).toFixed(2)),
        category: "Bonus",
        description: "Performance bonus",
      });
    }
  }

  return transactions.sort((a, b) => new Date(a.date) - new Date(b.date));
}

function getSummary() {
  const income = state.transactions.filter((t) => t.type === "income");
  const expense = state.transactions.filter((t) => t.type === "expense");
  const totalIncome = income.reduce((sum, t) => sum + t.amount, 0);
  const totalExpense = expense.reduce((sum, t) => sum + t.amount, 0);
  return {
    totalIncome,
    totalExpense,
    net: totalIncome - totalExpense,
    count: state.transactions.length,
  };
}

function updateKpis() {
  const summary = getSummary();
  document.getElementById("incomeTotal").textContent = formatMoney(summary.totalIncome);
  document.getElementById("expenseTotal").textContent = formatMoney(summary.totalExpense);
  document.getElementById("netTotal").textContent = formatMoney(summary.net);
  document.getElementById("transactionCount").textContent = String(summary.count);
}

function aggregateByCategory(type) {
  const categories = {};
  state.transactions
    .filter((t) => t.type === type)
    .forEach((t) => {
      categories[t.category] = (categories[t.category] || 0) + t.amount;
    });
  return categories;
}

function aggregateDaily() {
  const map = new Map();
  state.transactions.forEach((t) => {
    const key = t.date;
    if (!map.has(key)) map.set(key, { income: 0, expense: 0 });
    const item = map.get(key);
    item[t.type] += t.amount;
  });
  return [...map.entries()].map(([date, values]) => ({
    date,
    label: formatDate(new Date(date)),
    income: values.income,
    expense: values.expense,
    net: values.income - values.expense,
  }));
}

function destroyCharts() {
  chartRegistry.forEach((c) => c.destroy());
  chartRegistry.length = 0;
}

function chartTextColor() {
  return getComputedStyle(document.body).getPropertyValue("--text").trim() || "#111827";
}

function buildCharts() {
  destroyCharts();
  const expenseByCat = aggregateByCategory("expense");
  const incomeByCat = aggregateByCategory("income");
  const daily = aggregateDaily();

  const commonLegend = {
    labels: { color: chartTextColor() },
  };

  const palette = ["#4f46e5", "#0891b2", "#ec4899", "#16a34a", "#f59e0b", "#ef4444", "#14b8a6", "#7c3aed"];

  const pieExpense = new Chart(document.getElementById("chart1"), {
    type: "pie",
    data: { labels: Object.keys(expenseByCat), datasets: [{ data: Object.values(expenseByCat), backgroundColor: palette }] },
    options: { plugins: { legend: commonLegend } },
  });
  const pieIncome = new Chart(document.getElementById("chart2"), {
    type: "pie",
    data: { labels: Object.keys(incomeByCat), datasets: [{ data: Object.values(incomeByCat), backgroundColor: palette }] },
    options: { plugins: { legend: commonLegend } },
  });

  const sortedExpense = Object.entries(expenseByCat).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const pieTopExpense = new Chart(document.getElementById("chart3"), {
    type: "pie",
    data: {
      labels: sortedExpense.map((x) => x[0]),
      datasets: [{ data: sortedExpense.map((x) => x[1]), backgroundColor: palette }],
    },
    options: { plugins: { legend: commonLegend } },
  });

  const lineNet = new Chart(document.getElementById("chart4"), {
    type: "line",
    data: {
      labels: daily.map((d) => d.label),
      datasets: [{ label: "Net", data: daily.map((d) => d.net), borderColor: "#4f46e5", tension: 0.33, fill: false }],
    },
    options: { plugins: { legend: commonLegend }, scales: { x: { ticks: { color: chartTextColor() } }, y: { ticks: { color: chartTextColor() } } } },
  });

  const lineIncome = new Chart(document.getElementById("chart5"), {
    type: "line",
    data: {
      labels: daily.map((d) => d.label),
      datasets: [{ label: "Income", data: daily.map((d) => d.income), borderColor: "#16a34a", tension: 0.33, fill: false }],
    },
    options: { plugins: { legend: commonLegend }, scales: { x: { ticks: { color: chartTextColor() } }, y: { ticks: { color: chartTextColor() } } } },
  });

  const lineExpense = new Chart(document.getElementById("chart6"), {
    type: "line",
    data: {
      labels: daily.map((d) => d.label),
      datasets: [{ label: "Expense", data: daily.map((d) => d.expense), borderColor: "#ef4444", tension: 0.33, fill: false }],
    },
    options: { plugins: { legend: commonLegend }, scales: { x: { ticks: { color: chartTextColor() } }, y: { ticks: { color: chartTextColor() } } } },
  });

  const donutIncome = new Chart(document.getElementById("chart7"), {
    type: "doughnut",
    data: { labels: Object.keys(incomeByCat), datasets: [{ data: Object.values(incomeByCat), backgroundColor: palette, cutout: "62%" }] },
    options: { plugins: { legend: commonLegend } },
  });

  const donutExpense = new Chart(document.getElementById("chart8"), {
    type: "doughnut",
    data: { labels: Object.keys(expenseByCat), datasets: [{ data: Object.values(expenseByCat), backgroundColor: palette, cutout: "62%" }] },
    options: { plugins: { legend: commonLegend } },
  });

  const summary = getSummary();
  const savingsSplit = [Math.max(summary.net, 0), summary.totalExpense, Math.max(summary.totalIncome - Math.max(summary.net, 0), 0)];
  const donutSavings = new Chart(document.getElementById("chart9"), {
    type: "doughnut",
    data: {
      labels: ["Net Savings", "Expenses", "Used Income"],
      datasets: [{ data: savingsSplit, backgroundColor: ["#16a34a", "#ef4444", "#0891b2"], cutout: "62%" }],
    },
    options: { plugins: { legend: commonLegend } },
  });

  chartRegistry.push(
    pieExpense,
    pieIncome,
    pieTopExpense,
    lineNet,
    lineIncome,
    lineExpense,
    donutIncome,
    donutExpense,
    donutSavings
  );
}

function showToast(message) {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.classList.remove("hidden");
  setTimeout(() => toast.classList.add("hidden"), 1700);
}

function rerender() {
  updateKpis();
  buildCharts();
}

function bindForms() {
  const incomeForm = document.getElementById("incomeForm");
  const expenseForm = document.getElementById("expenseForm");

  function onSubmit(type, form, okText) {
    const formData = new FormData(form);
    const tx = {
      id: crypto.randomUUID(),
      type,
      date: formData.get("date"),
      amount: Number(formData.get("amount")),
      category: formData.get("category"),
      description: formData.get("description").trim(),
    };
    if (!tx.date || !tx.category || !tx.description || !(tx.amount > 0)) {
      showToast("Please complete all fields with valid values.");
      return;
    }
    state.transactions.push(tx);
    state.transactions.sort((a, b) => new Date(a.date) - new Date(b.date));
    rerender();
    form.reset();
    showToast(okText);
  }

  incomeForm.addEventListener("submit", (e) => {
    e.preventDefault();
    onSubmit("income", incomeForm, "Income added");
  });
  expenseForm.addEventListener("submit", (e) => {
    e.preventDefault();
    onSubmit("expense", expenseForm, "Expense added");
  });
}

function applyTheme(theme) {
  document.body.classList.toggle("dark", theme === "dark");
  state.settings.theme = theme;
  localStorage.setItem("dashboard-theme", theme);
  if (chartRegistry.length) buildCharts();
}

function bindNavigation() {
  const dashboardView = document.getElementById("dashboardView");
  const settingsView = document.getElementById("settingsView");
  const showDashboardBtn = document.getElementById("showDashboardBtn");
  const showSettingsBtn = document.getElementById("showSettingsBtn");

  showDashboardBtn.addEventListener("click", () => {
    showDashboardBtn.classList.add("active");
    showSettingsBtn.classList.remove("active");
    dashboardView.classList.remove("hidden");
    settingsView.classList.add("hidden");
  });

  showSettingsBtn.addEventListener("click", () => {
    showSettingsBtn.classList.add("active");
    showDashboardBtn.classList.remove("active");
    settingsView.classList.remove("hidden");
    dashboardView.classList.add("hidden");
  });
}

function bindSettings() {
  const currencySelect = document.getElementById("currencySelect");
  const dateFormatSelect = document.getElementById("dateFormatSelect");
  const themePreferenceSelect = document.getElementById("themePreferenceSelect");
  const saveSettingsBtn = document.getElementById("saveSettingsBtn");
  const themeToggleBtn = document.getElementById("themeToggleBtn");

  currencySelect.value = state.settings.currency;
  dateFormatSelect.value = state.settings.dateFormat;
  themePreferenceSelect.value = state.settings.theme;

  saveSettingsBtn.addEventListener("click", () => {
    state.settings.currency = currencySelect.value;
    state.settings.dateFormat = dateFormatSelect.value;
    applyTheme(themePreferenceSelect.value);
    localStorage.setItem("dashboard-settings", JSON.stringify(state.settings));
    rerender();
    showToast("Settings saved");
  });

  themeToggleBtn.addEventListener("click", () => {
    const nextTheme = state.settings.theme === "dark" ? "light" : "dark";
    themePreferenceSelect.value = nextTheme;
    applyTheme(nextTheme);
    localStorage.setItem("dashboard-settings", JSON.stringify(state.settings));
  });
}

function loadStoredSettings() {
  const savedSettings = localStorage.getItem("dashboard-settings");
  if (savedSettings) {
    try {
      state.settings = { ...state.settings, ...JSON.parse(savedSettings) };
    } catch {
      /* ignore invalid local settings */
    }
  } else {
    const savedTheme = localStorage.getItem("dashboard-theme");
    if (savedTheme === "dark" || savedTheme === "light") state.settings.theme = savedTheme;
  }
  applyTheme(state.settings.theme);
}

function init() {
  loadStoredSettings();
  buildCategoryOptions();
  state.transactions = generate60DayDemoData();
  bindNavigation();
  bindForms();
  bindSettings();
  rerender();
}

init();
