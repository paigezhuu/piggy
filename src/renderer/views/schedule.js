import {
  getTodayKey,
  shiftDateKey,
  formatFullDayLabel,
  minutesToTimeStr,
  minutesToInputValue,
  inputValueToMinutes,
  uid,
  escapeHtml,
  hexToRgba
} from '../utils/dates.js';

const START_HOUR = 6;
const END_HOUR = 23;
const HOUR_HEIGHT = 54;

/**
 * Simple column layout for overlapping timeline items so Google Calendar events
 * and local time blocks sit side-by-side cleanly when they overlap.
 */
function layoutTimelineItems(items) {
  const sorted = [...items].sort((a, b) => {
    if (a.startMinutes !== b.startMinutes) return a.startMinutes - b.startMinutes;
    return b.durationMinutes - a.durationMinutes;
  });

  const laidOut = [];
  let cluster = [];
  let clusterEnd = -1;

  const flushCluster = () => {
    if (cluster.length === 0) return;
    const colEnds = [];
    for (const item of cluster) {
      let col = colEnds.findIndex((end) => end <= item.startMinutes);
      if (col === -1) {
        col = colEnds.length;
        colEnds.push(item.startMinutes + item.durationMinutes);
      } else {
        colEnds[col] = item.startMinutes + item.durationMinutes;
      }
      item._col = col;
    }
    const totalCols = Math.max(1, colEnds.length);
    for (const item of cluster) {
      item._totalCols = totalCols;
      laidOut.push(item);
    }
    cluster = [];
    clusterEnd = -1;
  };

  for (const item of sorted) {
    const end = item.startMinutes + Math.max(20, item.durationMinutes);
    if (cluster.length === 0 || item.startMinutes < clusterEnd) {
      cluster.push(item);
      clusterEnd = Math.max(clusterEnd, end);
    } else {
      flushCluster();
      cluster.push(item);
      clusterEnd = end;
    }
  }
  flushCluster();
  return laidOut;
}

export function renderScheduleView(container, app) {
  const { data, ui, gcal } = app;
  const dateKey = ui.scheduleDate || getTodayKey();
  const today = getTodayKey();
  const isToday = dateKey === today;

  const projectsById = Object.fromEntries(data.projects.map((p) => [p.id, p]));
  const dayBlocks = data.blocks
    .filter((b) => b.date === dateKey)
    .sort((a, b) => a.startMinutes - b.startMinutes);

  const allGoogleEvents = app.getAllGoogleEvents();
  const dayGcalAllDay = allGoogleEvents.filter((ev) => {
    if (!ev.isAllDay) return false;
    if (ev.endDate && ev.endDate > ev.date) {
      return dateKey >= ev.date && dateKey < ev.endDate;
    }
    return ev.date === dateKey;
  });
  const dayGcalTimed = allGoogleEvents.filter((ev) => ev.date === dateKey && !ev.isAllDay);

  const timelineItems = layoutTimelineItems([
    ...dayBlocks.map((b) => ({
      kind: 'local',
      id: b.id,
      title: b.title,
      startMinutes: b.startMinutes,
      durationMinutes: b.durationMinutes,
      color: projectsById[b.projectId]?.color || '#6366f1',
      subtitle: projectsById[b.projectId]?.name || '',
      completed: Boolean(b.completed),
      raw: b
    })),
    ...dayGcalTimed.map((ev) => ({
      kind: 'gcal',
      id: ev.id,
      title: ev.title,
      startMinutes: ev.startMinutes,
      durationMinutes: ev.durationMinutes,
      color: ev.color || '#4285f4',
      subtitle: ev.location || ev.calendarName || 'Google Calendar',
      meetLink: ev.meetLink,
      completed: false,
      raw: ev
    }))
  ]);

  // Tasks due on this day (or earlier) that aren't scheduled yet
  const scheduledTaskIds = new Set(dayBlocks.map((b) => b.taskId).filter(Boolean));
  const unscheduledTasks = data.tasks.filter(
    (t) => !t.completed && !scheduledTaskIds.has(t.id) && (!t.dueDate || t.dueDate <= dateKey)
  ).slice(0, 6);

  const now = new Date();
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const nowOffset = ((nowMinutes - START_HOUR * 60) / 60) * HOUR_HEIGHT;
  const showNowLine = isToday && nowMinutes >= START_HOUR * 60 && nowMinutes <= END_HOUR * 60;

  const hours = [];
  for (let h = START_HOUR; h < END_HOUR; h++) {
    hours.push(h);
  }

  container.innerHTML = `
    <!-- Day Navigation -->
    <div class="day-nav">
      <div class="day-nav-controls">
        <button id="sched-prev" class="btn btn-sm" title="Previous day">‹</button>
        <span class="day-label">${escapeHtml(formatFullDayLabel(dateKey))}</span>
        <button id="sched-next" class="btn btn-sm" title="Next day">›</button>
        ${!isToday ? `<button id="sched-today" class="btn btn-sm">Today</button>` : ''}
      </div>
      <button id="sched-add" class="btn btn-primary btn-sm">+ Event</button>
    </div>

    <!-- Google Calendar Status Bar -->
    ${app.hasLiveGoogleSync() ? `
      <div class="gcal-bar">
        <div class="gcal-bar-left">
          <span class="gcal-badge">G</span>
          <span class="gcal-bar-text">
            ${gcal.loading
              ? 'Syncing Google Calendar…'
              : gcal.error
                ? `Sync error: ${escapeHtml(gcal.error)}`
                : gcal.status.connected
                  ? `Live · ${escapeHtml(gcal.status.userEmail || 'Google Calendar')}`
                  : `Live iCal · ${(gcal.status.icalFeeds || []).filter((f) => f.enabled !== false).length} calendar(s)`}
          </span>
        </div>
        <button id="btn-gcal-sync" class="btn btn-sm" style="padding:2px 8px; font-size:11px;" ${gcal.loading ? 'disabled' : ''}>
          ↻ Sync
        </button>
      </div>
    ` : (data.syncedEvents && data.syncedEvents.length > 0) ? `
      <div class="gcal-bar">
        <div class="gcal-bar-left">
          <span class="gcal-badge">G</span>
          <span class="gcal-bar-text">
            ${escapeHtml(data.syncedCalendarMeta?.accountEmail || 'Google Calendar')} · ${data.syncedEvents.length} events
          </span>
        </div>
        <button id="btn-gcal-setup" class="btn btn-sm" style="padding:2px 8px; font-size:11px;">
          Auto-Sync
        </button>
      </div>
    ` : `
      <div class="gcal-bar">
        <div class="gcal-bar-left">
          <span class="gcal-badge">G</span>
          <span class="gcal-bar-text">Link your Google Calendar</span>
        </div>
        <button id="btn-gcal-setup" class="btn btn-sm" style="padding:2px 8px; font-size:11px;">
          Connect
        </button>
      </div>
    `}

    <!-- All-Day Google Calendar Events -->
    ${dayGcalAllDay.length > 0 ? `
      <div class="allday-strip">
        ${dayGcalAllDay.map((ev) => `
          <button
            class="allday-pill"
            data-gcal-id="${escapeHtml(ev.id)}"
            data-cal-id="${escapeHtml(ev.calendarId)}"
            style="--block-color:${escapeHtml(ev.color)}; --block-bg:${hexToRgba(ev.color, 0.18)};"
            title="All-day · ${escapeHtml(ev.calendarName)}"
          >
            <span class="gcal-badge">G</span>
            <span>${escapeHtml(ev.title)}</span>
          </button>
        `).join('')}
      </div>
    ` : ''}

    <!-- Quick Schedule Unscheduled Tasks -->
    ${unscheduledTasks.length > 0 ? `
      <div class="unscheduled-strip">
        <div class="unscheduled-header">
          <span>Quick-schedule a task</span>
          <span style="color:var(--text-muted)">Click to place</span>
        </div>
        <div class="h-scroll">
          ${unscheduledTasks.map((t) => {
            const p = projectsById[t.projectId];
            return `
              <button class="chip" data-quick-schedule="${escapeHtml(t.id)}">
                <span class="dot" style="background:${escapeHtml(p?.color || '#6366f1')}"></span>
                <span>${escapeHtml(t.title.length > 24 ? t.title.slice(0, 24) + '…' : t.title)}</span>
              </button>
            `;
          }).join('')}
        </div>
      </div>
    ` : ''}

    <!-- Timeline Grid -->
    <div class="timeline-wrapper">
      <div class="timeline-grid" id="timeline-grid">
        ${hours.map((h) => {
          const label = h === 12 ? '12 PM' : h > 12 ? `${h - 12} PM` : `${h} AM`;
          return `
            <div class="hour-row" data-hour="${h}" title="Click to add event or block at ${label}">
              <div class="hour-label">${label}</div>
              <div class="hour-slot-line"></div>
            </div>
          `;
        }).join('')}

        ${showNowLine ? `<div class="now-line" style="top: ${nowOffset}px;"></div>` : ''}

        ${timelineItems.map((item) => {
          const clampedStart = Math.max(START_HOUR * 60, item.startMinutes);
          const top = ((clampedStart - START_HOUR * 60) / 60) * HOUR_HEIGHT + 2;
          const height = Math.max(24, (item.durationMinutes / 60) * HOUR_HEIGHT - 4);
          const endMins = item.startMinutes + item.durationMinutes;

          const colWidthPct = 100 / item._totalCols;
          const leftCss = `calc(56px + (100% - 64px) * ${(item._col * colWidthPct / 100).toFixed(4)})`;
          const widthCss = `calc((100% - 64px) * ${(colWidthPct / 100).toFixed(4)} - ${item._totalCols > 1 ? 3 : 0}px)`;

          if (item.kind === 'gcal') {
            return `
              <div
                class="time-block gcal-event"
                data-gcal-id="${escapeHtml(item.id)}"
                data-cal-id="${escapeHtml(item.raw.calendarId)}"
                style="
                  top: ${top}px;
                  height: ${height}px;
                  left: ${leftCss};
                  width: ${widthCss};
                  right: auto;
                  --block-color: ${escapeHtml(item.color)};
                  --block-bg: ${hexToRgba(item.color, 0.2)};
                "
              >
                <div class="time-block-top">
                  <span class="gcal-badge">G</span>
                  <div class="time-block-title">${escapeHtml(item.title)}</div>
                  ${item.meetLink ? `<span title="Has video meeting link" style="font-size:10px;">📹</span>` : ''}
                </div>
                ${height >= 34 ? `
                  <div class="time-block-time">
                    ${minutesToTimeStr(item.startMinutes)} – ${minutesToTimeStr(endMins)}
                    ${item.subtitle ? `· ${escapeHtml(item.subtitle)}` : ''}
                  </div>
                ` : ''}
              </div>
            `;
          }

          return `
            <div
              class="time-block ${item.completed ? 'done' : ''}"
              data-block-id="${escapeHtml(item.id)}"
              style="
                top: ${top}px;
                height: ${height}px;
                left: ${leftCss};
                width: ${widthCss};
                right: auto;
                --block-color: ${escapeHtml(item.color)};
                --block-bg: ${hexToRgba(item.color, 0.18)};
              "
            >
              <div class="time-block-title">
                ${item.completed ? '✓ ' : ''}${escapeHtml(item.title)}
              </div>
              ${height >= 34 ? `
                <div class="time-block-time">
                  ${minutesToTimeStr(item.startMinutes)} – ${minutesToTimeStr(endMins)}
                  ${item.subtitle ? `· ${escapeHtml(item.subtitle)}` : ''}
                </div>
              ` : ''}
            </div>
          `;
        }).join('')}
      </div>
    </div>
  `;

  // Navigation buttons
  container.querySelector('#sched-prev').addEventListener('click', () => {
    ui.scheduleDate = shiftDateKey(dateKey, -1);
    app.render();
    app.ensureGoogleCalendarDateLoaded(ui.scheduleDate);
  });

  container.querySelector('#sched-next').addEventListener('click', () => {
    ui.scheduleDate = shiftDateKey(dateKey, 1);
    app.render();
    app.ensureGoogleCalendarDateLoaded(ui.scheduleDate);
  });

  const todayBtn = container.querySelector('#sched-today');
  if (todayBtn) {
    todayBtn.addEventListener('click', () => {
      ui.scheduleDate = getTodayKey();
      app.render();
      app.ensureGoogleCalendarDateLoaded(ui.scheduleDate);
    });
  }

  container.querySelector('#sched-add').addEventListener('click', () => {
    const nextHour = Math.min(Math.max(new Date().getHours(), START_HOUR), END_HOUR - 1);
    openBlockModal(app, { date: dateKey, startMinutes: nextHour * 60, durationMinutes: 60 });
  });

  // Google Calendar bar buttons
  const syncBtn = container.querySelector('#btn-gcal-sync');
  if (syncBtn) {
    syncBtn.addEventListener('click', () => app.syncGoogleCalendar(false));
  }
  const setupBtn = container.querySelector('#btn-gcal-setup');
  if (setupBtn) {
    setupBtn.addEventListener('click', () => app.openGoogleCalendarSettings());
  }

  // Quick-schedule task chips
  container.querySelectorAll('[data-quick-schedule]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const task = data.tasks.find((t) => t.id === btn.dataset.quickSchedule);
      if (task) {
        const nextHour = Math.min(Math.max(new Date().getHours() + 1, START_HOUR), END_HOUR - 1);
        openBlockModal(app, {
          date: dateKey,
          title: task.title,
          projectId: task.projectId,
          taskId: task.id,
          startMinutes: nextHour * 60,
          durationMinutes: 45
        });
      }
    });
  });

  // Click empty hour slot
  container.querySelectorAll('.hour-row').forEach((row) => {
    row.addEventListener('click', () => {
      const h = Number(row.dataset.hour);
      openBlockModal(app, { date: dateKey, startMinutes: h * 60, durationMinutes: 60 });
    });
  });

  // Click existing local time block
  container.querySelectorAll('.time-block[data-block-id]').forEach((el) => {
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      const block = data.blocks.find((b) => b.id === el.dataset.blockId);
      if (block) openBlockModal(app, block, true);
    });
  });

  // Click existing Google Calendar event (all-day or timed)
  container.querySelectorAll('[data-gcal-id]').forEach((el) => {
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      const ev = allGoogleEvents.find(
        (item) => item.id === el.dataset.gcalId && item.calendarId === el.dataset.calId
      );
      if (ev) openGoogleEventModal(app, ev);
    });
  });

  if (ui.scrollScheduleToNow) {
    ui.scrollScheduleToNow = false;
    const targetTop = showNowLine ? Math.max(0, nowOffset - 110) : 2 * HOUR_HEIGHT;
    requestAnimationFrame(() => {
      container.scrollTop = targetTop;
    });
  }
}

export function openBlockModal(app, initial = {}, isEditing = false) {
  const { data, gcal } = app;
  const date = initial.date || app.ui.scheduleDate || getTodayKey();
  const startMinutes = initial.startMinutes ?? 9 * 60;
  const durationMinutes = initial.durationMinutes ?? 60;
  const projectId = initial.projectId || data.projects[0]?.id || '';

  const writableCalendars = gcal.calendars.filter((c) => c.writable);
  const canSyncToGcal = !isEditing && gcal.status.connected;
  const defaultCalId = gcal.status.defaultCalendarId || writableCalendars[0]?.id || 'primary';

  const html = `
    <form id="block-form" style="display:flex; flex-direction:column; gap:10px;">
      <div class="form-field">
        <label>Title</label>
        <input id="bf-title" class="input" type="text" placeholder="e.g. Deep work, Team Sync, Gym" value="${escapeHtml(initial.title || '')}" required />
      </div>

      ${canSyncToGcal ? `
        <div class="settings-group" style="margin-bottom:0; padding:8px 10px;">
          <div style="display:flex; align-items:center; justify-content:space-between; gap:8px;">
            <label style="display:flex; align-items:center; gap:7px; cursor:pointer; font-size:12px; font-weight:600;">
              <input id="bf-sync-gcal" type="checkbox" checked />
              <span class="gcal-badge">G</span>
              <span>Create on Google Calendar</span>
            </label>
          </div>
          <div id="bf-gcal-extra" style="margin-top:8px; display:flex; flex-direction:column; gap:7px;">
            ${writableCalendars.length > 0 ? `
              <select id="bf-calendar" class="select">
                ${writableCalendars.map((c) => `
                  <option value="${escapeHtml(c.id)}" ${c.id === defaultCalId || (defaultCalId === 'primary' && c.primary) ? 'selected' : ''}>
                    ${escapeHtml(c.summary)}
                  </option>
                `).join('')}
              </select>
            ` : ''}
            <input id="bf-location" class="input" type="text" placeholder="Location or meeting link (optional)" />
          </div>
        </div>
      ` : ''}

      <div class="form-grid-2">
        <div class="form-field">
          <label>Date</label>
          <input id="bf-date" class="input" type="date" value="${escapeHtml(date)}" required />
        </div>

        <div class="form-field" id="bf-project-wrap">
          <label>Project</label>
          <select id="bf-project" class="select">
            ${data.projects.map((p) => `
              <option value="${escapeHtml(p.id)}" ${p.id === projectId ? 'selected' : ''}>
                ${escapeHtml(p.icon || '•')} ${escapeHtml(p.name)}
              </option>
            `).join('')}
          </select>
        </div>
      </div>

      <div class="form-grid-2">
        <div class="form-field">
          <label>Start Time</label>
          <input id="bf-start" class="input" type="time" value="${minutesToInputValue(startMinutes)}" required />
        </div>

        <div class="form-field">
          <label>Duration</label>
          <select id="bf-duration" class="select">
            ${[15, 30, 45, 60, 90, 120, 180].map((m) => `
              <option value="${m}" ${durationMinutes === m ? 'selected' : ''}>
                ${m < 60 ? `${m} min` : m % 60 === 0 ? `${m / 60} hr` : `${Math.floor(m / 60)}h ${m % 60}m`}
              </option>
            `).join('')}
          </select>
        </div>
      </div>

      ${!isEditing && !canSyncToGcal ? `
        <label style="display:flex; align-items:center; gap:7px; cursor:pointer; font-size:12px; color:var(--text-secondary);">
          <input id="bf-open-gcal-web" type="checkbox" />
          <span class="gcal-badge">G</span>
          <span>Also open in Google Calendar to save there</span>
        </label>
      ` : ''}

      ${isEditing ? `
        <div style="display:flex; gap:6px;">
          <button type="button" id="bf-toggle-done" class="btn btn-sm" style="flex:1;">
            ${initial.completed ? '↩ Mark Incomplete' : '✓ Mark Complete'}
          </button>
          <button type="button" id="bf-focus" class="btn btn-sm" style="flex:1;">
            🎯 Focus Now
          </button>
        </div>
      ` : ''}

      <div class="modal-footer">
        ${!isEditing && !canSyncToGcal ? `
        <label style="display:flex; align-items:center; gap:7px; cursor:pointer; font-size:12px; color:var(--text-secondary);">
          <input id="bf-open-gcal-web" type="checkbox" />
          <span class="gcal-badge">G</span>
          <span>Also open in Google Calendar to save there</span>
        </label>
      ` : ''}

      ${isEditing ? `<button type="button" id="bf-delete" class="btn btn-danger">Delete</button>` : `<span></span>`}
        <div style="display:flex; gap:6px;">
          <button type="button" id="bf-cancel" class="btn">Cancel</button>
          <button type="submit" id="bf-submit" class="btn btn-primary">${isEditing ? 'Save' : 'Save Event'}</button>
        </div>
      </div>
    </form>
  `;

  app.openModal(isEditing ? 'Edit Time Block' : 'Schedule Event / Block', html, (body) => {
    body.querySelector('#bf-title').focus();
    body.querySelector('#bf-cancel').addEventListener('click', () => app.closeModal());

    const syncToggle = body.querySelector('#bf-sync-gcal');
    const gcalExtra = body.querySelector('#bf-gcal-extra');
    if (syncToggle && gcalExtra) {
      syncToggle.addEventListener('change', () => {
        gcalExtra.classList.toggle('hidden', !syncToggle.checked);
      });
    }

    if (isEditing) {
      body.querySelector('#bf-delete').addEventListener('click', () => {
        data.blocks = data.blocks.filter((b) => b.id !== initial.id);
        app.closeModal();
        app.saveAndRender();
        app.showToast('Time block removed');
      });

      body.querySelector('#bf-toggle-done').addEventListener('click', () => {
        initial.completed = !initial.completed;
        app.closeModal();
        if (initial.taskId) {
          const linked = data.tasks.find((t) => t.id === initial.taskId);
          if (linked && linked.completed !== initial.completed) {
            app.toggleTaskComplete(linked);
            return;
          }
        }
        app.saveAndRender();
      });

      body.querySelector('#bf-focus').addEventListener('click', () => {
        app.closeModal();
        app.startFocusForBlock(initial);
      });
    }

    body.querySelector('#block-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const title = body.querySelector('#bf-title').value.trim();
      if (!title) return;

      const updated = {
        date: body.querySelector('#bf-date').value,
        title,
        projectId: body.querySelector('#bf-project').value,
        startMinutes: inputValueToMinutes(body.querySelector('#bf-start').value),
        durationMinutes: Number(body.querySelector('#bf-duration').value)
      };

      // Two-way create in Google Calendar
      if (syncToggle && syncToggle.checked) {
        const submitBtn = body.querySelector('#bf-submit');
        submitBtn.disabled = true;
        submitBtn.textContent = 'Saving…';

        const calendarId = body.querySelector('#bf-calendar')?.value || defaultCalId;
        const location = body.querySelector('#bf-location')?.value.trim() || '';
        const res = await window.plannerAPI.gcal.createEvent({
          calendarId,
          title: updated.title,
          location,
          date: updated.date,
          startMinutes: updated.startMinutes,
          durationMinutes: updated.durationMinutes,
          isAllDay: false
        });

        if (res.ok) {
          app.ui.scheduleDate = updated.date;
          app.closeModal();
          app.showToast('Added to Google Calendar');
          app.syncGoogleCalendar(true, updated.date);
        } else {
          submitBtn.disabled = false;
          submitBtn.textContent = 'Save Event';
          app.showToast(`Google Calendar error: ${res.error}`);
        }
        return;
      }

      if (isEditing) {
        const timeChanged = initial.date !== updated.date || initial.startMinutes !== updated.startMinutes;
        Object.assign(initial, updated);
        if (timeChanged) initial.reminded = false;
      } else {
        data.blocks.push({
          id: uid('block'),
          taskId: initial.taskId || null,
          completed: false,
          reminded: false,
          ...updated
        });
      }

      app.ui.scheduleDate = updated.date;
      app.closeModal();
      app.saveAndRender();
      app.showToast(isEditing ? 'Time block updated' : 'Time block scheduled');

      const openInGcal = body.querySelector('#bf-open-gcal-web');
      if (openInGcal && openInGcal.checked) {
        const [y, m, d] = updated.date.split('-').map(Number);
        const startDt = new Date(y, m - 1, d, Math.floor(updated.startMinutes / 60), updated.startMinutes % 60);
        const endDt = new Date(startDt.getTime() + updated.durationMinutes * 60000);
        const fmt = (dt) => dt.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
        const gcalUrl = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(updated.title)}&dates=${fmt(startDt)}/${fmt(endDt)}`;
        window.plannerAPI.openExternal(gcalUrl);
      }
    });
  });
}

function openGoogleEventModal(app, ev) {
  const canEdit = Boolean(ev.writable);

  const html = `
    <form id="gcal-event-form" style="display:flex; flex-direction:column; gap:10px;">
      <div style="display:flex; align-items:center; justify-content:space-between; gap:6px; font-size:11.5px; color:var(--text-secondary);">
        <span style="display:flex; align-items:center; gap:5px;">
          <span class="dot" style="background:${escapeHtml(ev.color)}"></span>
          ${escapeHtml(ev.calendarName)}
        </span>
        ${!canEdit ? `<span class="meta-tag">Read-only</span>` : ''}
      </div>

      <div class="form-field">
        <label>Event Title</label>
        <input id="ge-title" class="input" type="text" value="${escapeHtml(ev.title)}" ${canEdit ? '' : 'disabled'} required />
      </div>

      <div class="form-grid-2">
        <div class="form-field">
          <label>Date</label>
          <input id="ge-date" class="input" type="date" value="${escapeHtml(ev.date)}" ${canEdit ? '' : 'disabled'} required />
        </div>

        <div class="form-field" style="justify-content:flex-end;">
          <label style="display:flex; align-items:center; gap:6px; cursor:pointer; padding-bottom:6px;">
            <input id="ge-allday" type="checkbox" ${ev.isAllDay ? 'checked' : ''} ${canEdit ? '' : 'disabled'} />
            <span>All-day event</span>
          </label>
        </div>
      </div>

      <div id="ge-time-row" class="form-grid-2 ${ev.isAllDay ? 'hidden' : ''}">
        <div class="form-field">
          <label>Start Time</label>
          <input id="ge-start" class="input" type="time" value="${minutesToInputValue(ev.startMinutes)}" ${canEdit ? '' : 'disabled'} />
        </div>

        <div class="form-field">
          <label>Duration</label>
          <select id="ge-duration" class="select" ${canEdit ? '' : 'disabled'}>
            ${[15, 30, 45, 60, 90, 120, 180, 240].map((m) => `
              <option value="${m}" ${ev.durationMinutes === m ? 'selected' : ''}>
                ${m < 60 ? `${m} min` : m % 60 === 0 ? `${m / 60} hr` : `${Math.floor(m / 60)}h ${m % 60}m`}
              </option>
            `).join('')}
            ${![15, 30, 45, 60, 90, 120, 180, 240].includes(ev.durationMinutes) ? `
              <option value="${ev.durationMinutes}" selected>${ev.durationMinutes} min</option>
            ` : ''}
          </select>
        </div>
      </div>

      <div class="form-field">
        <label>Location</label>
        <input id="ge-location" class="input" type="text" value="${escapeHtml(ev.location || '')}" placeholder="Optional location" ${canEdit ? '' : 'disabled'} />
      </div>

      <div class="form-field">
        <label>Description</label>
        <textarea id="ge-desc" class="textarea" style="min-height:60px;" placeholder="Notes or agenda…" ${canEdit ? '' : 'disabled'}>${escapeHtml(ev.description || '')}</textarea>
      </div>

      <div style="display:flex; gap:6px; flex-wrap:wrap;">
        ${ev.meetLink ? `<button type="button" id="ge-join" class="btn btn-primary btn-sm" style="flex:1;">📹 Join Meeting</button>` : ''}
        ${ev.htmlLink ? `<button type="button" id="ge-open" class="btn btn-sm" style="flex:1;">↗ Open in Google</button>` : ''}
        <button type="button" id="ge-focus" class="btn btn-sm" style="flex:1;">🎯 Focus Now</button>
      </div>

      <div class="modal-footer">
        ${canEdit ? `<button type="button" id="ge-delete" class="btn btn-danger">Delete</button>` : `<span></span>`}
        <div style="display:flex; gap:6px;">
          <button type="button" id="ge-cancel" class="btn">Close</button>
          ${canEdit ? `<button type="submit" id="ge-save" class="btn btn-primary">Update</button>` : ''}
        </div>
      </div>
    </form>
  `;

  app.openModal('Google Calendar Event', html, (body) => {
    body.querySelector('#ge-cancel').addEventListener('click', () => app.closeModal());

    const joinBtn = body.querySelector('#ge-join');
    if (joinBtn) joinBtn.addEventListener('click', () => window.plannerAPI.openExternal(ev.meetLink));

    const openBtn = body.querySelector('#ge-open');
    if (openBtn) openBtn.addEventListener('click', () => window.plannerAPI.openExternal(ev.htmlLink));

    body.querySelector('#ge-focus').addEventListener('click', () => {
      app.closeModal();
      app.startFocusForBlock({ title: ev.title, durationMinutes: ev.isAllDay ? 25 : ev.durationMinutes });
    });

    const alldayCb = body.querySelector('#ge-allday');
    const timeRow = body.querySelector('#ge-time-row');
    if (alldayCb && timeRow) {
      alldayCb.addEventListener('change', () => {
        timeRow.classList.toggle('hidden', alldayCb.checked);
      });
    }

    if (canEdit) {
      body.querySelector('#ge-delete').addEventListener('click', async () => {
        const btn = body.querySelector('#ge-delete');
        btn.disabled = true;
        btn.textContent = 'Deleting…';
        const res = await window.plannerAPI.gcal.deleteEvent({
          calendarId: ev.calendarId,
          eventId: ev.id
        });
        if (res.ok) {
          app.closeModal();
          app.showToast('Deleted from Google Calendar');
          app.syncGoogleCalendar(true);
        } else {
          btn.disabled = false;
          btn.textContent = 'Delete';
          app.showToast(`Delete failed: ${res.error}`);
        }
      });

      body.querySelector('#gcal-event-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const saveBtn = body.querySelector('#ge-save');
        saveBtn.disabled = true;
        saveBtn.textContent = 'Updating…';

        const isAllDay = body.querySelector('#ge-allday').checked;
        const date = body.querySelector('#ge-date').value;
        const res = await window.plannerAPI.gcal.updateEvent({
          calendarId: ev.calendarId,
          eventId: ev.id,
          title: body.querySelector('#ge-title').value.trim(),
          location: body.querySelector('#ge-location').value.trim(),
          description: body.querySelector('#ge-desc').value,
          date,
          isAllDay,
          startMinutes: inputValueToMinutes(body.querySelector('#ge-start').value),
          durationMinutes: Number(body.querySelector('#ge-duration').value)
        });

        if (res.ok) {
          app.ui.scheduleDate = date;
          app.closeModal();
          app.showToast('Updated in Google Calendar');
          app.syncGoogleCalendar(true, date);
        } else {
          saveBtn.disabled = false;
          saveBtn.textContent = 'Update';
          app.showToast(`Update failed: ${res.error}`);
        }
      });
    }
  });
}
