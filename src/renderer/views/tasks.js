import {
  getTodayKey,
  formatFriendlyDate,
  isOverdue,
  uid,
  escapeHtml,
  parseDateKey,
  RECURRENCE_OPTIONS,
  getRecurrenceLabel
} from '../utils/dates.js';
import {
  calculateTaskCoins,
  getTaskDifficulty,
  getPiggyLevelInfo,
  DIFFICULTY_META,
  DAILY_TASK_COIN_HARD_CAP
} from '../utils/coins.js';
import { renderPigSVG, COSTUME_PACKS, isPackAvailable } from '../utils/pigCostumes.js';

const PRIORITY_COLORS = {
  high: '#ef4444',
  medium: '#f59e0b',
  low: '#38bdf8'
};

const PRIORITY_RANK = { high: 0, medium: 1, low: 2 };

function getEffectiveTaskDate(task) {
  if (task.recurrence) return task.recurrenceDate || task.dueDate || '';
  return task.dueDate || '';
}

export function renderTasksView(container, app) {
  const { data, ui } = app;
  const today = getTodayKey();

  const projectsById = Object.fromEntries(data.projects.map((p) => [p.id, p]));

  // Filter tasks
  const filtered = data.tasks.filter((task) => {
    if (ui.selectedProject !== 'all' && task.projectId !== ui.selectedProject) {
      return false;
    }
    const effDate = getEffectiveTaskDate(task);
    if (ui.taskFilter === 'today') {
      return !task.completed && (!effDate || effDate <= today);
    }
    if (ui.taskFilter === 'upcoming') {
      return !task.completed && effDate && effDate > today;
    }
    if (ui.taskFilter === 'done') {
      return task.completed;
    }
    return true;
  });

  // Sort: incomplete first, overdue/earlier due date first, then priority, then newest
  filtered.sort((a, b) => {
    if (a.completed !== b.completed) return a.completed ? 1 : -1;
    const dateA = getEffectiveTaskDate(a) || '9999-99-99';
    const dateB = getEffectiveTaskDate(b) || '9999-99-99';
    if (dateA !== dateB) return dateA.localeCompare(dateB);
    const pDiff = (PRIORITY_RANK[a.priority] ?? 1) - (PRIORITY_RANK[b.priority] ?? 1);
    if (pDiff !== 0) return pDiff;
    return (b.createdAt || 0) - (a.createdAt || 0);
  });

  const defaultProject = ui.selectedProject !== 'all'
    ? ui.selectedProject
    : (data.projects[0]?.id || '');

  // Pig companion right at the top of the main page
  const g = data.gamification || { piggyName: 'Piggie', coins: 0, lifetimeCoins: 0, streakDays: 0, unlockedItems: ['color_pink'], equipped: {} };
  const lvl = getPiggyLevelInfo(g.lifetimeCoins || 0);
  const earnedToday = (g.dailyEarnedByDate && g.dailyEarnedByDate[today]) || 0;
  const unlockedSet = new Set(g.unlockedItems || ['color_pink']);
  const canBuyPack = COSTUME_PACKS.some(
    (p) => isPackAvailable(p) && g.coins >= p.coins && p.pool.some((id) => !unlockedSet.has(id))
  );

  let piggyMood = 'happy';
  let piggyLine = earnedToday > 0
    ? `+${earnedToday}🪙 earned today! Keep going!`
    : 'Complete tasks to earn coins for costume packs!';
  if (ui.piggyCelebrateUntil && Date.now() < ui.piggyCelebrateUntil) {
    piggyMood = 'celebrate';
    piggyLine = ui.piggyLastMessage || 'Oink! Coins added!';
  } else if (canBuyPack) {
    piggyMood = 'excited';
    piggyLine = 'You have enough coins to open a Mystery Pack!';
  }

  const christmasGift = app.getActiveChristmasGift ? app.getActiveChristmasGift() : null;
  const isQuickRecurring = Boolean(ui.quickRepeat);
  const isQuickUndated = Boolean(ui.quickNoDue || isQuickRecurring);

  container.innerHTML = `
    ${christmasGift && !christmasGift.claimed ? `
      <button type="button" id="btn-christmas-gift-banner" class="christmas-banner">
        <span class="christmas-banner-icon">🎄</span>
        <span class="christmas-banner-text">
          <strong>Merry Christmas!</strong>
          <span>Tap to redeem your free +${christmasGift.coins}🪙 gift</span>
        </span>
        <span class="christmas-banner-cta">🎁 Claim</span>
      </button>
    ` : ''}

    <!-- Pig Companion Banner (Home Page) -->
    <div class="piggy-home-banner">
      <div class="piggy-home-art" id="home-piggy-click" title="Open Pig Shop & Wardrobe">
        ${renderPigSVG(piggyMood, g.equipped, 68, 60)}
      </div>
      <div class="piggy-home-mid">
        <div class="piggy-home-top">
          <strong class="piggy-home-name">${escapeHtml(g.piggyName || 'Piggie')}</strong>
          <span class="piggy-lvl-badge" title="${lvl.toNext > 0 ? `${lvl.toNext} more lifetime coins to Lv.${lvl.level + 1}` : 'Max level!'}">Lv.${lvl.level}</span>
          <span class="piggy-streak-pill">🔥 ${g.streakDays || 0}d</span>
        </div>
        <div class="piggy-home-line">${escapeHtml(piggyLine)}</div>
        <div class="piggy-xp-bar" style="margin:4px 0 0; height:4px;">
          <div class="piggy-xp-fill" style="width:${lvl.progress}%"></div>
        </div>
      </div>
      <button id="btn-open-store-home" class="btn btn-sm ${canBuyPack ? 'btn-gold' : ''}" style="flex-shrink:0;" title="Open Costume Packs & Closet">
        🎁 Shop
      </button>
    </div>

    <!-- Quick Add Card -->
    <form id="quick-add-form" class="quick-add-card">
      <div class="quick-add-row">
        <input
          id="quick-task-input"
          class="quick-add-input"
          type="text"
          placeholder="Add a task… (Enter to save)"
          autocomplete="off"
        />
        <button type="submit" class="btn btn-primary btn-sm">Add</button>
      </div>
      <div class="quick-add-meta">
        <select id="quick-task-project" class="mini-select" title="Project / Category">
          ${data.projects.map((p) => `
            <option value="${escapeHtml(p.id)}" ${p.id === defaultProject ? 'selected' : ''}>
              ${escapeHtml(p.icon || '•')} ${escapeHtml(p.name)}
            </option>
          `).join('')}
        </select>

        <select id="quick-task-priority" class="mini-select" title="Priority">
          <option value="high">🔴 High</option>
          <option value="medium" selected>🟡 Medium</option>
          <option value="low">🔵 Low</option>
        </select>

        <select id="quick-task-repeat" class="mini-select" title="Repeat schedule (Daily, Weekly, Monthly, etc.)">
          ${RECURRENCE_OPTIONS.map((opt) => `
            <option value="${opt.value}" ${(ui.quickRepeat || '') === opt.value ? 'selected' : ''}>
              ${opt.value ? `🔁 ${opt.short}` : 'Once'}
            </option>
          `).join('')}
        </select>

        <span class="mini-select ai-auto-pill" title="AI automatically scores each task’s coin value based on real effort">
          ✨ Auto 🪙
        </span>

        <button
          type="button"
          id="quick-task-nodue"
          class="mini-select ${isQuickUndated ? 'active-chip-btn' : ''}"
          ${isQuickRecurring ? 'disabled' : ''}
          title="${isQuickRecurring ? 'Recurring tasks are automatically undated (full 100% coin rate)' : 'Toggle whether this task has a due date (undated one-time tasks earn 25% fewer coins)'}"
        >
          ${isQuickUndated ? '∞ Undated' : '📅 Dated'}
        </button>

        <input
          id="quick-task-due"
          class="mini-select ${isQuickUndated ? 'hidden' : ''}"
          type="date"
          value="${today}"
          title="Due date"
        />

        <input
          id="quick-task-reminder"
          class="mini-select ${ui.quickNoDue && !isQuickRecurring ? 'hidden' : ''}"
          type="time"
          title="Optional reminder time"
        />
      </div>
    </form>

    <!-- Project Filter Chips -->
    <div class="h-scroll" style="margin-bottom: 8px;">
      <button class="chip ${ui.selectedProject === 'all' ? 'active' : ''}" data-project="all">
        All Projects
      </button>
      ${data.projects.map((p) => `
        <button class="chip ${ui.selectedProject === p.id ? 'active' : ''}" data-project="${escapeHtml(p.id)}">
          <span class="dot" style="background:${escapeHtml(p.color)}"></span>
          <span>${escapeHtml(p.name)}</span>
        </button>
      `).join('')}
    </div>

    <!-- Status Filter Row -->
    <div class="filter-row">
      <div class="status-pills">
        ${[
          ['today', 'Today'],
          ['upcoming', 'Upcoming'],
          ['all', 'All'],
          ['done', 'Done']
        ].map(([key, label]) => `
          <button class="status-pill ${ui.taskFilter === key ? 'active' : ''}" data-status="${key}">
            ${label}
          </button>
        `).join('')}
      </div>

      ${ui.taskFilter === 'done' && filtered.length > 0 ? `
        <button id="btn-clear-done" class="btn btn-sm">Clear done</button>
      ` : `
        <span style="font-size:11px; color: var(--text-muted);">${filtered.length} item${filtered.length === 1 ? '' : 's'}</span>
      `}
    </div>

    <!-- Task List -->
    <div class="task-list">
      ${(() => {
        const earnedTaskToday = app.getTodayTaskCoinsEarned ? app.getTodayTaskCoinsEarned() : 0;
        if (earnedTaskToday < 150) return '';
        const atCap = earnedTaskToday >= DAILY_TASK_COIN_HARD_CAP;
        return `
          <div class="daily-cap-banner ${atCap ? 'capped' : ''}">
            ${atCap
              ? `Daily task coin cap (${DAILY_TASK_COIN_HARD_CAP}🪙) reached · Run Focus Timer 🎯 to keep earning!`
              : `Daily task coins: ${earnedTaskToday}/${DAILY_TASK_COIN_HARD_CAP}🪙 (reduced rate · Focus Timer 🎯 stays 100%)`}
          </div>
        `;
      })()}

      ${filtered.length === 0 ? `
        <div class="empty-state">
          <div class="empty-state-icon">${ui.taskFilter === 'done' ? '✨' : '🎉'}</div>
          <p>${ui.taskFilter === 'done' ? 'No completed tasks yet.' : 'All clear! Add a task above to get started.'}</p>
        </div>
      ` : filtered.map((task) => {
        const proj = projectsById[task.projectId];
        const overdue = !task.completed && !task.recurrence && isOverdue(task.dueDate);
        const nextRecurDate = task.recurrence ? (task.recurrenceDate || task.dueDate || '') : '';
        const expanded = ui.expandedTaskId === task.id;
        const earnedTaskToday = app.getTodayTaskCoinsEarned ? app.getTodayTaskCoinsEarned() : 0;
        const coinCalc = calculateTaskCoins(task, { earnedTaskCoinsToday: earnedTaskToday });
        const diffMeta = DIFFICULTY_META[coinCalc.difficulty] || DIFFICULTY_META.medium;
        const displayCoins = task.completed
          ? (Number(task.earnedCoins) || 0)
          : coinCalc.fullCoins;
        const coinTagHtml = task.aiEvaluating
          ? `<span class="meta-tag coin-tag ai-scoring">✨ Scoring…</span>`
          : coinCalc.difficulty === 'spam' || coinCalc.base === 0
            ? `<span class="meta-tag coin-tag flagged" title="${escapeHtml(coinCalc.breakdown)}">🚫 0🪙</span>`
            : `<span class="meta-tag coin-tag ${!task.completed && coinCalc.isWarmingUp ? 'warming' : ''}" title="${escapeHtml(coinCalc.breakdown)}">${diffMeta.icon} +${displayCoins}🪙${!task.completed && coinCalc.isWarmingUp ? ' ⏳' : ''}</span>`;
        return `
          <div class="task-card ${task.completed ? 'completed' : ''}" style="--priority-color: ${PRIORITY_COLORS[task.priority] || '#6366f1'}" data-task-id="${escapeHtml(task.id)}">
            <div class="task-main">
              <button class="task-check ${task.completed ? 'checked' : ''}" data-action="toggle" title="Toggle complete">
                ${task.completed ? '✓' : ''}
              </button>

              <div class="task-body" data-action="expand">
                <div class="task-title">${escapeHtml(task.title)}</div>
                <div class="task-meta">
                  ${proj ? `
                    <span class="meta-tag">
                      <span class="dot" style="background:${escapeHtml(proj.color)}"></span>
                      ${escapeHtml(proj.name)}
                    </span>
                  ` : ''}
                  ${task.recurrence ? `
                    <span class="meta-tag" title="Recurring task (undated · full 100% coin rate)">
                      ∞ Undated
                    </span>
                    <span class="meta-tag recur-tag" title="Repeats ${escapeHtml(getRecurrenceLabel(task.recurrence, false))}${nextRecurDate && nextRecurDate > today ? ` · Next: ${escapeHtml(formatFriendlyDate(nextRecurDate))}` : ''}">
                      🔁 ${escapeHtml(getRecurrenceLabel(task.recurrence, true))}
                    </span>
                  ` : task.dueDate ? `
                    <span class="meta-tag ${overdue ? 'overdue' : ''}">
                      ${overdue ? '⚠ ' : ''}${escapeHtml(formatFriendlyDate(task.dueDate))}
                    </span>
                  ` : `
                    <span class="meta-tag" title="Undated (-25% coin rate)">
                      ∞ Undated
                    </span>
                  `}
                  ${task.reminderTime ? `
                    <span class="meta-tag" title="Reminder set for ${escapeHtml(task.reminderTime)}">
                      🔔 ${escapeHtml(task.reminderTime)}
                    </span>
                  ` : ''}
                  ${coinTagHtml}
                </div>
                ${expanded && task.notes ? `
                  <div class="task-notes-preview">${escapeHtml(task.notes)}</div>
                ` : ''}
              </div>

              <div class="task-actions">
                ${!task.completed ? `
                  <button class="tiny-btn" data-action="focus" title="Start Focus Timer on this task">🎯</button>
                  <button class="tiny-btn" data-action="schedule" title="Add to Today's Schedule">🕒</button>
                ` : ''}
                <button class="tiny-btn" data-action="edit" title="Edit task">✎</button>
                <button class="tiny-btn danger" data-action="delete" title="Delete task">✕</button>
              </div>
            </div>
          </div>
        `;
      }).join('')}
    </div>
  `;

  // Christmas Special banner -> open redeem popup
  container.querySelector('#btn-christmas-gift-banner')?.addEventListener('click', () => {
    app.maybeShowChristmasGiftPopup(true);
  });

  // Piggy home banner -> open Reward Store
  container.querySelector('#btn-open-store-home')?.addEventListener('click', () => {
    app.openPiggyStore();
  });
  container.querySelector('#home-piggy-click')?.addEventListener('click', () => {
    app.openPiggyStore();
  });

  // Quick Add repeat change: recurring tasks are automatically undated
  container.querySelector('#quick-task-repeat')?.addEventListener('change', (e) => {
    const titleVal = container.querySelector('#quick-task-input')?.value || '';
    ui.quickRepeat = e.target.value || '';
    app.render();
    const nextInput = container.querySelector('#quick-task-input');
    if (nextInput) {
      nextInput.value = titleVal;
      nextInput.focus();
    }
  });

  // Toggle "Undated" in quick add (one-time tasks)
  container.querySelector('#quick-task-nodue')?.addEventListener('click', () => {
    if (ui.quickRepeat) return;
    const titleVal = container.querySelector('#quick-task-input')?.value || '';
    ui.quickNoDue = !ui.quickNoDue;
    app.render();
    const nextInput = container.querySelector('#quick-task-input');
    if (nextInput) {
      nextInput.value = titleVal;
      nextInput.focus();
    }
  });

  // Quick Add submit
  const form = container.querySelector('#quick-add-form');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const titleInput = container.querySelector('#quick-task-input');
    const title = titleInput.value.trim();
    if (!title) return;

    const projectId = container.querySelector('#quick-task-project').value;
    const priority = container.querySelector('#quick-task-priority').value;
    const recurrence = container.querySelector('#quick-task-repeat')?.value || '';
    const dueDate = recurrence
      ? ''
      : (ui.quickNoDue ? '' : container.querySelector('#quick-task-due').value);
    const recurrenceDate = recurrence ? today : '';
    const reminderTime = (ui.quickNoDue && !recurrence) ? '' : container.querySelector('#quick-task-reminder').value;
    const anchorDate = recurrence ? parseDateKey(today) : null;
    const newId = uid('task');

    const newTask = {
      id: newId,
      title,
      notes: '',
      priority,
      difficulty: 'medium',
      aiBaseCoins: null,
      aiReason: '',
      aiEvaluating: true,
      focusedSeconds: 0,
      projectId,
      dueDate,
      recurrence,
      recurrenceDate,
      recurrenceSeriesId: recurrence ? newId : '',
      recurrenceAnchorDay: recurrence && anchorDate ? anchorDate.getDate() : null,
      reminderTime,
      reminded: false,
      completed: false,
      earnedCoins: 0,
      createdAt: Date.now()
    };

    ui.quickRepeat = '';
    data.tasks.unshift(newTask);
    app.saveAndRender();
    app.evaluateTaskWithAI(newTask);
    app.showToast(
      recurrence
        ? `🔁 ${getRecurrenceLabel(recurrence, true)} task added · AI scoring coins…`
        : 'Task added · AI scoring coins…'
    );
    const nextInput = container.querySelector('#quick-task-input');
    if (nextInput) nextInput.focus();
  });

  // Project filter chips
  container.querySelectorAll('[data-project]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ui.selectedProject = btn.dataset.project;
      app.render();
    });
  });

  // Status filter pills
  container.querySelectorAll('[data-status]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ui.taskFilter = btn.dataset.status;
      app.render();
    });
  });

  // Clear done button
  const clearDone = container.querySelector('#btn-clear-done');
  if (clearDone) {
    clearDone.addEventListener('click', () => {
      data.tasks = data.tasks.filter((t) => !t.completed);
      app.saveAndRender();
      app.showToast('Cleared completed tasks');
    });
  }

  // Task item interactions
  container.querySelectorAll('.task-card').forEach((card) => {
    const taskId = card.dataset.taskId;
    const task = data.tasks.find((t) => t.id === taskId);
    if (!task) return;

    card.querySelectorAll('[data-action]').forEach((el) => {
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        const action = el.dataset.action;

        if (action === 'toggle') {
          app.toggleTaskComplete(task);
        } else if (action === 'expand') {
          ui.expandedTaskId = ui.expandedTaskId === taskId ? null : taskId;
          app.render();
        } else if (action === 'focus') {
          app.startFocusForTask(task.id);
        } else if (action === 'schedule') {
          app.openBlockModalForTask(task);
        } else if (action === 'edit') {
          openTaskEditModal(task, app);
        } else if (action === 'delete') {
          data.tasks = data.tasks.filter((t) => t.id !== taskId);
          app.saveAndRender();
          app.showToast('Task deleted');
        }
      });
    });
  });
}

export function openTaskEditModal(task, app) {
  const { data } = app;
  const currentDiff = getTaskDifficulty(task);
  const diffMeta = DIFFICULTY_META[currentDiff] || DIFFICULTY_META.medium;
  const coinCalc = calculateTaskCoins(task);
  const html = `
    <form id="edit-task-form" style="display:flex; flex-direction:column; gap:10px;">
      <div class="form-field">
        <label>Task Title</label>
        <input id="et-title" class="input" type="text" value="${escapeHtml(task.title)}" required />
      </div>

      <div class="form-field">
        <label>Notes / Details</label>
        <textarea id="et-notes" class="textarea" placeholder="Add details, links, or checklist items…">${escapeHtml(task.notes || '')}</textarea>
      </div>

      <div class="ai-valuation-box">
        <div style="display:flex; align-items:center; justify-content:space-between; gap:8px;">
          <span style="font-size:11px; font-weight:700; color:var(--text-primary);">
            ✨ AI Coin Valuation
          </span>
          <span style="font-family:var(--font-mono); font-size:11.5px; font-weight:800; color:#fbbf24;">
            ${diffMeta.icon} ${diffMeta.label} · ${coinCalc.base}🪙 base
          </span>
        </div>
        <div style="font-size:10.5px; color:var(--text-muted); margin-top:2px;">
          ${escapeHtml(task.aiReason || 'Auto-scored from title & notes. Re-scores if edited before completion.')}
        </div>
      </div>

      <div class="form-grid-2">
        <div class="form-field">
          <label>Project</label>
          <select id="et-project" class="select">
            ${data.projects.map((p) => `
              <option value="${escapeHtml(p.id)}" ${p.id === task.projectId ? 'selected' : ''}>
                ${escapeHtml(p.icon || '•')} ${escapeHtml(p.name)}
              </option>
            `).join('')}
          </select>
        </div>

        <div class="form-field">
          <label>Priority</label>
          <select id="et-priority" class="select">
            <option value="high" ${task.priority === 'high' ? 'selected' : ''}>🔴 High</option>
            <option value="medium" ${task.priority === 'medium' ? 'selected' : ''}>🟡 Medium</option>
            <option value="low" ${task.priority === 'low' ? 'selected' : ''}>🔵 Low</option>
          </select>
        </div>
      </div>

      <div class="form-grid-2">
        <div class="form-field">
          <div style="display:flex; align-items:center; justify-content:space-between;">
            <label>Due Date</label>
            <button type="button" id="et-clear-due" class="${task.recurrence ? 'hidden' : ''}" style="border:none; background:transparent; color:var(--accent); font-size:10.5px; cursor:pointer; padding:0;">Undated</button>
          </div>
          <input id="et-due" class="input ${task.recurrence ? 'hidden' : ''}" type="date" value="${escapeHtml(task.recurrence ? '' : (task.dueDate || ''))}" />
          <div id="et-due-undated" class="input ${task.recurrence ? '' : 'hidden'}" style="display:flex; align-items:center; color:var(--text-muted); font-size:12px;">
            ∞ Undated (recurring)
          </div>
        </div>

        <div class="form-field">
          <label>Reminder Time</label>
          <input id="et-reminder" class="input" type="time" value="${escapeHtml(task.reminderTime || '')}" />
        </div>
      </div>

      <div class="form-field">
        <label>🔁 Repeat</label>
        <select id="et-repeat" class="select">
          ${RECURRENCE_OPTIONS.map((opt) => `
            <option value="${opt.value}" ${(task.recurrence || '') === opt.value ? 'selected' : ''}>
              ${escapeHtml(opt.label)}
            </option>
          `).join('')}
        </select>
      </div>

      <div class="modal-footer">
        <button type="button" id="et-delete" class="btn btn-danger">Delete</button>
        <div style="display:flex; gap:6px;">
          <button type="button" id="et-cancel" class="btn">Cancel</button>
          <button type="submit" class="btn btn-primary">Save</button>
        </div>
      </div>
    </form>
  `;

  app.openModal('Edit Task', html, (body) => {
    const form = body.querySelector('#edit-task-form');
    const dueInput = body.querySelector('#et-due');
    const dueUndatedBox = body.querySelector('#et-due-undated');
    const clearDueBtn = body.querySelector('#et-clear-due');
    const repeatSelect = body.querySelector('#et-repeat');

    const syncDueUI = () => {
      const isRecur = Boolean(repeatSelect?.value);
      dueInput?.classList.toggle('hidden', isRecur);
      clearDueBtn?.classList.toggle('hidden', isRecur);
      dueUndatedBox?.classList.toggle('hidden', !isRecur);
      if (isRecur && dueInput) dueInput.value = '';
    };
    repeatSelect?.addEventListener('change', syncDueUI);

    body.querySelector('#et-title').focus();
    clearDueBtn?.addEventListener('click', () => {
      if (dueInput) dueInput.value = '';
    });

    body.querySelector('#et-cancel').addEventListener('click', () => app.closeModal());
    body.querySelector('#et-delete').addEventListener('click', () => {
      data.tasks = data.tasks.filter((t) => t.id !== task.id);
      app.closeModal();
      app.saveAndRender();
      app.showToast('Task deleted');
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const newTitle = body.querySelector('#et-title').value.trim();
      if (!newTitle) return;

      const newNotes = body.querySelector('#et-notes').value;
      const contentChanged = newTitle !== task.title || newNotes !== (task.notes || '');
      const oldReminder = `${task.recurrence ? task.recurrenceDate : task.dueDate}|${task.reminderTime}`;
      const prevDue = task.dueDate || '';
      task.title = newTitle;
      task.notes = newNotes;
      task.projectId = body.querySelector('#et-project').value;
      task.priority = body.querySelector('#et-priority').value;
      const newRepeat = repeatSelect?.value || '';
      task.recurrence = newRepeat;
      if (newRepeat) {
        task.dueDate = '';
        task.recurrenceDate = task.recurrenceDate || prevDue || getTodayKey();
        task.recurrenceSeriesId = task.recurrenceSeriesId || task.id;
        const anchorDate = parseDateKey(task.recurrenceDate);
        task.recurrenceAnchorDay = anchorDate ? anchorDate.getDate() : task.recurrenceAnchorDay || null;
      } else {
        task.dueDate = dueInput ? dueInput.value : '';
        task.recurrenceDate = '';
        task.recurrenceSeriesId = '';
        task.recurrenceAnchorDay = null;
      }
      task.reminderTime = body.querySelector('#et-reminder').value;
      if (`${task.recurrence ? task.recurrenceDate : task.dueDate}|${task.reminderTime}` !== oldReminder) {
        task.reminded = false;
      }

      app.closeModal();
      app.saveAndRender();
      if (contentChanged && !task.completed) {
        app.evaluateTaskWithAI(task);
      }
      app.showToast('Task updated');
    });
  });
}
