import { getTodayKey, formatFriendlyDate, uid, escapeHtml } from '../utils/dates.js';

export const EXPENSE_CATEGORIES = [
  { id: 'food', name: 'Food & Drinks', icon: '🧋', color: '#f59e0b' },
  { id: 'shopping', name: 'Shopping', icon: '🛍️', color: '#ec4899' },
  { id: 'fun', name: 'Fun & Rewards', icon: '🎮', color: '#8b5cf6' },
  { id: 'transit', name: 'Transit', icon: '🚇', color: '#38bdf8' },
  { id: 'school', name: 'School', icon: '📚', color: '#6366f1' },
  { id: 'subs', name: 'Subscriptions', icon: '📱', color: '#14b8a6' },
  { id: 'health', name: 'Health', icon: '💊', color: '#ef4444' },
  { id: 'other', name: 'Other', icon: '✨', color: '#94a3b8' }
];

export const INCOME_CATEGORIES = [
  { id: 'allowance', name: 'Allowance', icon: '💵', color: '#10b981' },
  { id: 'work', name: 'Job / Tutoring', icon: '💼', color: '#22c55e' },
  { id: 'gift', name: 'Gift', icon: '🎁', color: '#34d399' },
  { id: 'refund', name: 'Refund / Sale', icon: '♻️', color: '#2dd4bf' },
  { id: 'income_other', name: 'Other Income', icon: '✨', color: '#6ee7b7' }
];

const ALL_CATEGORIES = [...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES];
const CAT_BY_ID = Object.fromEntries(ALL_CATEGORIES.map((c) => [c.id, c]));
// Legacy fallback for older 'income' category id
CAT_BY_ID.income = { id: 'allowance', name: 'Income', icon: '💵', color: '#10b981' };

function getCurrentMonthKey() {
  return getTodayKey().slice(0, 7);
}

function shiftMonthKey(monthKey, delta) {
  const [y, m] = monthKey.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function formatMonthLabel(monthKey) {
  const [y, m] = monthKey.split('-').map(Number);
  const d = new Date(y, m - 1, 1);
  return d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
}

function formatShortMonth(monthKey) {
  const [y, m] = monthKey.split('-').map(Number);
  const d = new Date(y, m - 1, 1);
  return d.toLocaleDateString('en-US', { month: 'short' });
}

function fmtMoney(n) {
  const val = Number(n) || 0;
  return `$${Math.abs(val).toFixed(2)}`;
}

function fmtCompactMoney(n) {
  const val = Math.abs(Number(n) || 0);
  if (val >= 1000) return `$${(val / 1000).toFixed(1)}k`;
  if (val >= 100 || Number.isInteger(val)) return `$${Math.round(val)}`;
  return `$${val.toFixed(0)}`;
}

/**
 * Renders an interactive SVG Donut Chart for Expense or Income breakdown.
 */
function renderDonutChartSVG(slices, total, mode, activeCatId) {
  const size = 126;
  const cx = size / 2;
  const cy = size / 2;
  const r = 46;
  const circumference = 2 * Math.PI * r;

  if (total <= 0 || slices.length === 0) {
    return `
      <div class="chart-empty">
        <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
          <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="var(--bg-subtle)" stroke-width="14"></circle>
          <text x="${cx}" y="${cy - 2}" text-anchor="middle" fill="var(--text-muted)" font-size="11" font-weight="700">$0</text>
          <text x="${cx}" y="${cy + 12}" text-anchor="middle" fill="var(--text-muted)" font-size="9">No ${mode}s</text>
        </svg>
        <div class="chart-empty-note">Add an ${mode} below to see your live breakdown chart!</div>
      </div>
    `;
  }

  let offset = 0;
  const arcs = slices.map((s) => {
    const frac = s.amount / total;
    const segLen = Math.max(2, frac * circumference - (slices.length > 1 ? 2.5 : 0));
    const dashArray = `${segLen.toFixed(2)} ${(circumference - segLen).toFixed(2)}`;
    const dashOffset = (-offset).toFixed(2);
    offset += frac * circumference;
    const isDimmed = activeCatId && activeCatId !== 'all' && activeCatId !== s.cat.id;
    return `
      <circle
        class="donut-arc"
        data-filter-cat="${escapeHtml(s.cat.id)}"
        cx="${cx}" cy="${cy}" r="${r}"
        fill="none"
        stroke="${s.cat.color}"
        stroke-width="${activeCatId === s.cat.id ? 16 : 13.5}"
        stroke-dasharray="${dashArray}"
        stroke-dashoffset="${dashOffset}"
        opacity="${isDimmed ? 0.3 : 1}"
      >
        <title>${escapeHtml(s.cat.name)}: ${fmtMoney(s.amount)} (${s.pct}%)</title>
      </circle>
    `;
  }).join('');

  return `
    <div class="donut-layout">
      <div class="donut-svg-wrap">
        <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
          <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="var(--bg-subtle)" stroke-width="13.5"></circle>
          <g transform="rotate(-90 ${cx} ${cy})">
            ${arcs}
          </g>
          <text x="${cx}" y="${cy - 2}" text-anchor="middle" fill="var(--text-primary)" font-size="13.5" font-weight="800">
            ${fmtCompactMoney(total)}
          </text>
          <text x="${cx}" y="${cy + 12}" text-anchor="middle" fill="var(--text-muted)" font-size="9" font-weight="600">
            ${mode === 'income' ? 'INCOME' : 'SPENT'}
          </text>
        </svg>
      </div>

      <div class="donut-legend">
        ${slices.slice(0, 5).map((s) => `
          <button
            type="button"
            class="legend-row ${activeCatId === s.cat.id ? 'active' : ''}"
            data-filter-cat="${escapeHtml(s.cat.id)}"
            title="Filter by ${escapeHtml(s.cat.name)}"
          >
            <span class="legend-left">
              <span class="dot" style="background:${s.cat.color}"></span>
              <span class="legend-name">${s.cat.icon} ${escapeHtml(s.cat.name)}</span>
            </span>
            <span class="legend-val">${fmtMoney(s.amount)} <span class="legend-pct">${s.pct}%</span></span>
          </button>
        `).join('')}
      </div>
    </div>
  `;
}

/**
 * Renders a 6-Month Grouped Bar Chart (Income vs Expenses).
 */
function renderCashflowChartSVG(allTxs, anchorMonthKey) {
  const months = [];
  for (let i = -5; i <= 0; i++) {
    const mk = shiftMonthKey(anchorMonthKey, i);
    const txs = allTxs.filter((t) => (t.date || '').startsWith(mk));
    const income = txs.filter((t) => t.type === 'income').reduce((s, t) => s + (Number(t.amount) || 0), 0);
    const expense = txs.filter((t) => t.type === 'expense').reduce((s, t) => s + (Number(t.amount) || 0), 0);
    months.push({ mk, label: formatShortMonth(mk), income, expense });
  }

  const maxVal = Math.max(50, ...months.flatMap((m) => [m.income, m.expense]));
  const w = 360;
  const h = 128;
  const padL = 32;
  const padR = 8;
  const padT = 12;
  const padB = 22;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;
  const groupW = plotW / months.length;
  const barW = 12;

  const gridLines = [0, 0.5, 1].map((frac) => {
    const y = padT + plotH * (1 - frac);
    const val = Math.round(maxVal * frac);
    return `
      <line x1="${padL}" y1="${y}" x2="${w - padR}" y2="${y}" stroke="var(--border)" stroke-dasharray="${frac === 0 ? '' : '3 3'}" />
      <text x="${padL - 5}" y="${y + 3}" text-anchor="end" fill="var(--text-muted)" font-size="8.5">${fmtCompactMoney(val)}</text>
    `;
  }).join('');

  const bars = months.map((m, idx) => {
    const cx = padL + idx * groupW + groupW / 2;
    const incH = Math.max(m.income > 0 ? 3 : 0, (m.income / maxVal) * plotH);
    const expH = Math.max(m.expense > 0 ? 3 : 0, (m.expense / maxVal) * plotH);
    const incY = padT + plotH - incH;
    const expY = padT + plotH - expH;
    const isSelected = m.mk === anchorMonthKey;

    return `
      <g>
        <rect x="${(cx - barW - 1.5).toFixed(1)}" y="${incY.toFixed(1)}" width="${barW}" height="${incH.toFixed(1)}" rx="3" fill="#10b981" opacity="${isSelected ? 1 : 0.72}">
          <title>${m.label} Income: ${fmtMoney(m.income)}</title>
        </rect>
        <rect x="${(cx + 1.5).toFixed(1)}" y="${expY.toFixed(1)}" width="${barW}" height="${expH.toFixed(1)}" rx="3" fill="#f87171" opacity="${isSelected ? 1 : 0.72}">
          <title>${m.label} Spent: ${fmtMoney(m.expense)}</title>
        </rect>
        <text x="${cx.toFixed(1)}" y="${h - 6}" text-anchor="middle" fill="${isSelected ? 'var(--text-primary)' : 'var(--text-muted)'}" font-size="9.5" font-weight="${isSelected ? '700' : '500'}">
          ${m.label}
        </text>
      </g>
    `;
  }).join('');

  return `
    <div class="svg-chart-box">
      <div class="chart-key-row">
        <span><span class="dot" style="display:inline-block; background:#10b981; margin-right:4px;"></span>Income</span>
        <span><span class="dot" style="display:inline-block; background:#f87171; margin-right:4px;"></span>Expenses</span>
      </div>
      <svg viewBox="0 0 ${w} ${h}" width="100%" height="${h}">
        ${gridLines}
        ${bars}
      </svg>
    </div>
  `;
}

/**
 * Renders a smooth Daily Spending Area/Line Chart for the selected month.
 */
function renderDailySparklineSVG(monthTxs, monthKey) {
  const [y, m] = monthKey.split('-').map(Number);
  const daysInMonth = new Date(y, m, 0).getDate();
  const totals = new Array(daysInMonth).fill(0);

  for (const tx of monthTxs) {
    if (tx.type !== 'expense' || !tx.date) continue;
    const day = Number(tx.date.slice(8, 10));
    if (day >= 1 && day <= daysInMonth) {
      totals[day - 1] += Number(tx.amount) || 0;
    }
  }

  const maxVal = Math.max(20, ...totals);
  const w = 360;
  const h = 124;
  const padL = 32;
  const padR = 10;
  const padT = 14;
  const padB = 20;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const pts = totals.map((val, i) => {
    const x = padL + (i / Math.max(1, daysInMonth - 1)) * plotW;
    const yPos = padT + plotH - (val / maxVal) * plotH;
    return { day: i + 1, val, x, y: yPos };
  });

  const linePath = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const areaPath = `${linePath} L${pts[pts.length - 1].x.toFixed(1)},${(padT + plotH).toFixed(1)} L${pts[0].x.toFixed(1)},${(padT + plotH).toFixed(1)} Z`;

  const activeDots = pts
    .filter((p) => p.val > 0)
    .map((p) => `
      <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="3.4" fill="#f59e0b" stroke="var(--bg-surface)" stroke-width="1.5">
        <title>Day ${p.day}: ${fmtMoney(p.val)} spent</title>
      </circle>
    `).join('');

  const xLabels = [1, Math.round(daysInMonth / 2), daysInMonth].map((d) => {
    const p = pts[d - 1];
    return `<text x="${p.x.toFixed(1)}" y="${h - 5}" text-anchor="middle" fill="var(--text-muted)" font-size="9">${formatShortMonth(monthKey)} ${d}</text>`;
  }).join('');

  return `
    <div class="svg-chart-box">
      <div class="chart-key-row">
        <span>Daily Spending Curve</span>
        <span style="color:var(--text-muted);">Peak: ${fmtMoney(Math.max(...totals))}</span>
      </div>
      <svg viewBox="0 0 ${w} ${h}" width="100%" height="${h}">
        <defs>
          <linearGradient id="spendAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#f59e0b" stop-opacity="0.38" />
            <stop offset="100%" stop-color="#f59e0b" stop-opacity="0.02" />
          </linearGradient>
        </defs>
        <line x1="${padL}" y1="${padT}" x2="${w - padR}" y2="${padT}" stroke="var(--border)" stroke-dasharray="3 3" />
        <line x1="${padL}" y1="${padT + plotH}" x2="${w - padR}" y2="${padT + plotH}" stroke="var(--border)" />
        <text x="${padL - 5}" y="${padT + 3}" text-anchor="end" fill="var(--text-muted)" font-size="8.5">${fmtCompactMoney(maxVal)}</text>
        <text x="${padL - 5}" y="${padT + plotH + 3}" text-anchor="end" fill="var(--text-muted)" font-size="8.5">$0</text>
        <path d="${areaPath}" fill="url(#spendAreaGrad)" />
        <path d="${linePath}" fill="none" stroke="#f59e0b" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" />
        ${activeDots}
        ${xLabels}
      </svg>
    </div>
  `;
}

export function renderBudgetView(container, app) {
  const { data, ui } = app;
  const budget = data.budget || { monthlyLimit: 200, autoLogRewards: true, transactions: [] };
  data.budget = budget;

  const monthKey = ui.budgetMonth || getCurrentMonthKey();
  const filterType = ui.budgetFilter || 'all';
  const txTypeDraft = ui.budgetDraftType || 'expense';
  const chartTab = ui.budgetChartTab || 'donut'; // 'donut' | 'trend' | 'daily'
  const donutMode = ui.budgetDonutMode || 'expense'; // 'expense' | 'income'
  const today = getTodayKey();

  const allTxs = budget.transactions || [];
  const monthTxs = allTxs
    .filter((tx) => (tx.date || '').startsWith(monthKey))
    .sort((a, b) => {
      if (a.date !== b.date) return b.date.localeCompare(a.date);
      return (b.createdAt || 0) - (a.createdAt || 0);
    });

  const totalSpent = monthTxs
    .filter((t) => t.type === 'expense')
    .reduce((sum, t) => sum + (Number(t.amount) || 0), 0);

  const totalIncome = monthTxs
    .filter((t) => t.type === 'income')
    .reduce((sum, t) => sum + (Number(t.amount) || 0), 0);

  const limit = Math.max(0, Number(budget.monthlyLimit) || 0);
  const remaining = limit - totalSpent;
  const netFlow = totalIncome - totalSpent;
  const pctUsed = limit > 0 ? Math.min(100, Math.round((totalSpent / limit) * 100)) : 0;
  const barStatus = remaining < 0 ? 'over' : pctUsed >= 80 ? 'warn' : 'ok';

  // Category slices for Donut chart (supports both Expenses and separate Income sources!)
  const byCategory = {};
  const donutTotal = donutMode === 'income' ? totalIncome : totalSpent;
  for (const tx of monthTxs) {
    if (tx.type !== donutMode) continue;
    const cid = tx.category || (donutMode === 'income' ? 'allowance' : 'other');
    byCategory[cid] = (byCategory[cid] || 0) + (Number(tx.amount) || 0);
  }
  const donutSlices = Object.entries(byCategory)
    .map(([cid, amt]) => ({
      cat: CAT_BY_ID[cid] || (donutMode === 'income' ? INCOME_CATEGORIES[0] : EXPENSE_CATEGORIES[EXPENSE_CATEGORIES.length - 1]),
      amount: amt,
      pct: donutTotal > 0 ? Math.round((amt / donutTotal) * 100) : 0
    }))
    .sort((a, b) => b.amount - a.amount);

  const visibleTxs = monthTxs.filter((tx) => {
    if (filterType === 'expense' && tx.type !== 'expense') return false;
    if (filterType === 'income' && tx.type !== 'income') return false;
    if (ui.budgetCategoryFilter && ui.budgetCategoryFilter !== 'all' && tx.category !== ui.budgetCategoryFilter) {
      return false;
    }
    return true;
  });

  const draftCategories = txTypeDraft === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  let chartHTML = '';
  if (chartTab === 'donut') {
    chartHTML = renderDonutChartSVG(donutSlices, donutTotal, donutMode, ui.budgetCategoryFilter);
  } else if (chartTab === 'trend') {
    chartHTML = renderCashflowChartSVG(allTxs, monthKey);
  } else {
    chartHTML = renderDailySparklineSVG(monthTxs, monthKey);
  }

  container.innerHTML = `
    <!-- Month Switcher & Separate Income / Budget Overview -->
    <div class="budget-hero">
      <div class="budget-month-row">
        <div style="display:flex; align-items:center; gap:5px;">
          <button id="bud-prev-month" class="btn btn-sm" style="padding:2px 7px;" title="Previous month">‹</button>
          <strong style="font-size:12.5px;">${escapeHtml(formatMonthLabel(monthKey))}</strong>
          <button id="bud-next-month" class="btn btn-sm" style="padding:2px 7px;" title="Next month">›</button>
        </div>
        <button id="bud-edit-limit" class="btn btn-sm" style="padding:2px 8px; font-size:11px;">
          Limit: ${fmtMoney(limit)} ✎
        </button>
      </div>

      <div class="budget-kpi-grid">
        <div class="kpi-box">
          <div class="kpi-label">Income</div>
          <div class="kpi-val income">+${fmtMoney(totalIncome)}</div>
        </div>
        <div class="kpi-box">
          <div class="kpi-label">Spent</div>
          <div class="kpi-val expense">-${fmtMoney(totalSpent)}</div>
        </div>
        <div class="kpi-box">
          <div class="kpi-label">${remaining >= 0 ? 'Budget Left' : 'Over Limit'}</div>
          <div class="kpi-val ${barStatus}">${remaining < 0 ? '-' : ''}${fmtMoney(remaining)}</div>
        </div>
      </div>

      <div class="budget-bar-track" title="${pctUsed}% of ${fmtMoney(limit)} monthly budget used">
        <div class="budget-bar-fill ${barStatus}" style="width:${pctUsed}%"></div>
      </div>
      <div class="budget-bar-meta">
        <span>${pctUsed}% of ${fmtMoney(limit)} limit</span>
        <span>Net Cashflow: <strong style="color:${netFlow >= 0 ? '#34d399' : '#f87171'};">${netFlow >= 0 ? '+' : '-'}${fmtMoney(netFlow)}</strong></span>
      </div>
    </div>

    <!-- Interactive Charts & Graphs Card -->
    <div class="chart-card">
      <div class="chart-header">
        <div class="status-pills">
          <button class="status-pill ${chartTab === 'donut' ? 'active' : ''}" data-chart-tab="donut">🍩 Breakdown</button>
          <button class="status-pill ${chartTab === 'trend' ? 'active' : ''}" data-chart-tab="trend">📊 6-Mo</button>
          <button class="status-pill ${chartTab === 'daily' ? 'active' : ''}" data-chart-tab="daily">📈 Daily</button>
        </div>

        ${chartTab === 'donut' ? `
          <div class="status-pills">
            <button class="status-pill ${donutMode === 'expense' ? 'active' : ''}" data-donut-mode="expense">Spent</button>
            <button class="status-pill ${donutMode === 'income' ? 'active' : ''}" data-donut-mode="income">Income</button>
          </div>
        ` : ''}
      </div>

      ${chartHTML}
    </div>

    <!-- Quick Add Expense / Income -->
    <form id="budget-add-form" class="quick-add-card" style="margin-bottom:9px;">
      <div style="display:flex; align-items:center; gap:5px; margin-bottom:7px;">
        <div class="status-pills" style="flex-shrink:0;">
          <button type="button" class="status-pill ${txTypeDraft === 'expense' ? 'active' : ''}" data-tx-type="expense">- Expense</button>
          <button type="button" class="status-pill ${txTypeDraft === 'income' ? 'active' : ''}" data-tx-type="income">+ Income</button>
        </div>
        <input
          id="bud-amount"
          class="input"
          type="number"
          step="0.01"
          min="0.01"
          placeholder="$0.00"
          style="width:82px; padding:4px 7px; font-weight:700;"
          required
        />
        <input
          id="bud-title"
          class="input"
          type="text"
          placeholder="${txTypeDraft === 'income' ? 'Allowance, tutoring…' : 'Boba, lunch, item…'}"
          style="flex:1; padding:4px 7px;"
          required
        />
      </div>

      <div style="display:flex; align-items:center; gap:5px;">
        <select id="bud-category" class="mini-select" style="flex:1;">
          ${draftCategories.map((c) => `
            <option value="${c.id}">${c.icon} ${c.name}</option>
          `).join('')}
        </select>
        <input id="bud-date" class="mini-select" type="date" value="${today}" />
        <button type="submit" class="btn btn-primary btn-sm">Add</button>
      </div>
    </form>

    <!-- Filter & Auto-Log Toggle -->
    <div class="filter-row">
      <div class="status-pills">
        ${[
          ['all', 'All'],
          ['expense', 'Expenses'],
          ['income', 'Income']
        ].map(([k, lbl]) => `
          <button class="status-pill ${filterType === k ? 'active' : ''}" data-bud-filter="${k}">${lbl}</button>
        `).join('')}
      </div>

      ${ui.budgetCategoryFilter && ui.budgetCategoryFilter !== 'all' ? `
        <button id="bud-clear-cat" class="btn btn-sm" style="padding:2px 7px; font-size:10.5px;">Clear filter ✕</button>
      ` : `
        <span style="font-size:11px; color:var(--text-muted);">${visibleTxs.length} entr${visibleTxs.length === 1 ? 'y' : 'ies'}</span>
      `}
    </div>

    <!-- Transactions List -->
    <div class="tx-list">
      ${visibleTxs.length === 0 ? `
        <div class="empty-state" style="padding:18px 12px;">
          <div class="empty-state-icon">💵</div>
          <p>No ${filterType === 'all' ? 'transactions' : `${filterType}s`} for ${escapeHtml(formatMonthLabel(monthKey))} yet.</p>
        </div>
      ` : visibleTxs.map((tx) => {
        const cat = CAT_BY_ID[tx.category] || (tx.type === 'income' ? INCOME_CATEGORIES[0] : EXPENSE_CATEGORIES[EXPENSE_CATEGORIES.length - 1]);
        const isInc = tx.type === 'income';
        return `
          <div class="tx-card" data-tx-id="${escapeHtml(tx.id)}">
            <div class="tx-left">
              <span class="tx-icon" style="background:${cat.color}22;">${cat.icon}</span>
              <div style="min-width:0;">
                <div class="tx-title">${escapeHtml(tx.title)}</div>
                <div class="tx-meta">
                  <span>${escapeHtml(cat.name)}</span> · <span>${escapeHtml(formatFriendlyDate(tx.date))}</span>
                </div>
              </div>
            </div>
            <div class="tx-right">
              <span class="tx-amount ${isInc ? 'income' : 'expense'}">
                ${isInc ? '+' : '-'}${fmtMoney(tx.amount)}
              </span>
              <button class="tiny-btn" data-tx-act="edit" title="Edit">✎</button>
              <button class="tiny-btn danger" data-tx-act="delete" title="Delete">✕</button>
            </div>
          </div>
        `;
      }).join('')}
    </div>
  `;

  // Month switcher
  container.querySelector('#bud-prev-month').addEventListener('click', () => {
    ui.budgetMonth = shiftMonthKey(monthKey, -1);
    app.render();
  });
  container.querySelector('#bud-next-month').addEventListener('click', () => {
    ui.budgetMonth = shiftMonthKey(monthKey, 1);
    app.render();
  });

  // Edit monthly budget limit
  container.querySelector('#bud-edit-limit').addEventListener('click', () => {
    openBudgetLimitModal(app);
  });

  // Chart tab switcher
  container.querySelectorAll('[data-chart-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ui.budgetChartTab = btn.dataset.chartTab;
      app.render();
    });
  });

  // Donut Expense / Income mode toggle
  container.querySelectorAll('[data-donut-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ui.budgetDonutMode = btn.dataset.donutMode;
      ui.budgetCategoryFilter = 'all';
      app.render();
    });
  });

  // Donut slice & legend category filter clicks
  container.querySelectorAll('[data-filter-cat]').forEach((el) => {
    el.addEventListener('click', () => {
      const cid = el.dataset.filterCat;
      ui.budgetCategoryFilter = ui.budgetCategoryFilter === cid ? 'all' : cid;
      app.render();
    });
  });

  container.querySelector('#bud-clear-cat')?.addEventListener('click', () => {
    ui.budgetCategoryFilter = 'all';
    app.render();
  });

  // Expense/Income toggle in quick add
  container.querySelectorAll('[data-tx-type]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ui.budgetDraftType = btn.dataset.txType;
      app.render();
      const amt = container.querySelector('#bud-amount');
      if (amt) amt.focus();
    });
  });

  // Submit new transaction
  container.querySelector('#budget-add-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const amount = Math.round((Number(container.querySelector('#bud-amount').value) || 0) * 100) / 100;
    const title = container.querySelector('#bud-title').value.trim();
    const category = container.querySelector('#bud-category').value;
    const date = container.querySelector('#bud-date').value || today;
    if (amount <= 0 || !title) return;

    budget.transactions.unshift({
      id: uid('tx'),
      type: txTypeDraft,
      amount,
      title,
      category,
      date,
      createdAt: Date.now()
    });

    ui.budgetMonth = date.slice(0, 7);
    app.saveAndRender();
    app.showToast(txTypeDraft === 'income' ? `Logged +${fmtMoney(amount)}` : `Logged -${fmtMoney(amount)}`);
  });

  // Type filters
  container.querySelectorAll('[data-bud-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ui.budgetFilter = btn.dataset.budFilter;
      app.render();
    });
  });

  // Transaction actions
  container.querySelectorAll('.tx-card').forEach((card) => {
    const tx = budget.transactions.find((t) => t.id === card.dataset.txId);
    if (!tx) return;
    card.querySelectorAll('[data-tx-act]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (btn.dataset.txAct === 'delete') {
          budget.transactions = budget.transactions.filter((t) => t.id !== tx.id);
          app.saveAndRender();
          app.showToast('Transaction deleted');
        } else if (btn.dataset.txAct === 'edit') {
          openEditTxModal(app, tx);
        }
      });
    });
  });
}

function openBudgetLimitModal(app) {
  const budget = app.data.budget;
  const html = `
    <form id="bud-limit-form" style="display:flex; flex-direction:column; gap:10px;">
      <div class="form-field">
        <label>Monthly Spending Limit ($ USD)</label>
        <input id="bl-amount" class="input" type="number" step="1" min="1" value="${budget.monthlyLimit || 200}" required />
      </div>
      <div class="modal-footer">
        <span></span>
        <div style="display:flex; gap:6px;">
          <button type="button" id="bl-cancel" class="btn">Cancel</button>
          <button type="submit" class="btn btn-primary">Save Limit</button>
        </div>
      </div>
    </form>
  `;
  app.openModal('Monthly Spending Limit', html, (body) => {
    body.querySelector('#bl-amount').focus();
    body.querySelector('#bl-cancel').addEventListener('click', () => app.closeModal());
    body.querySelector('#bud-limit-form').addEventListener('submit', (e) => {
      e.preventDefault();
      budget.monthlyLimit = Math.max(1, Number(body.querySelector('#bl-amount').value) || 200);
      app.closeModal();
      app.saveAndRender();
      app.showToast(`Monthly limit set to ${fmtMoney(budget.monthlyLimit)}`);
    });
  });
}

function openEditTxModal(app, tx) {
  const getCatOptions = (type, selectedId) => {
    const list = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
    return list.map((c) => `
      <option value="${c.id}" ${c.id === selectedId ? 'selected' : ''}>${c.icon} ${c.name}</option>
    `).join('');
  };

  const html = `
    <form id="tx-edit-form" style="display:flex; flex-direction:column; gap:10px;">
      <div class="form-grid-2">
        <div class="form-field">
          <label>Type</label>
          <select id="te-type" class="select">
            <option value="expense" ${tx.type === 'expense' ? 'selected' : ''}>Expense (-)</option>
            <option value="income" ${tx.type === 'income' ? 'selected' : ''}>Income (+)</option>
          </select>
        </div>
        <div class="form-field">
          <label>Amount ($)</label>
          <input id="te-amount" class="input" type="number" step="0.01" min="0.01" value="${tx.amount}" required />
        </div>
      </div>

      <div class="form-field">
        <label>Description</label>
        <input id="te-title" class="input" type="text" value="${escapeHtml(tx.title)}" required />
      </div>

      <div class="form-grid-2">
        <div class="form-field">
          <label>Category</label>
          <select id="te-cat" class="select">
            ${getCatOptions(tx.type, tx.category)}
          </select>
        </div>
        <div class="form-field">
          <label>Date</label>
          <input id="te-date" class="input" type="date" value="${escapeHtml(tx.date)}" required />
        </div>
      </div>

      <div class="modal-footer">
        <button type="button" id="te-delete" class="btn btn-danger">Delete</button>
        <div style="display:flex; gap:6px;">
          <button type="button" id="te-cancel" class="btn">Cancel</button>
          <button type="submit" class="btn btn-primary">Save</button>
        </div>
      </div>
    </form>
  `;

  app.openModal('Edit Transaction', html, (body) => {
    const typeSel = body.querySelector('#te-type');
    const catSel = body.querySelector('#te-cat');
    typeSel.addEventListener('change', () => {
      catSel.innerHTML = getCatOptions(typeSel.value, '');
    });

    body.querySelector('#te-cancel').addEventListener('click', () => app.closeModal());
    body.querySelector('#te-delete').addEventListener('click', () => {
      app.data.budget.transactions = app.data.budget.transactions.filter((t) => t.id !== tx.id);
      app.closeModal();
      app.saveAndRender();
      app.showToast('Transaction deleted');
    });
    body.querySelector('#tx-edit-form').addEventListener('submit', (e) => {
      e.preventDefault();
      tx.type = typeSel.value;
      tx.amount = Math.round((Number(body.querySelector('#te-amount').value) || 0) * 100) / 100;
      tx.title = body.querySelector('#te-title').value.trim();
      tx.category = catSel.value;
      tx.date = body.querySelector('#te-date').value;
      app.closeModal();
      app.saveAndRender();
      app.showToast('Transaction updated');
    });
  });
}
