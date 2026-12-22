import {
  formatRelativeTime,
  uid,
  escapeHtml
} from '../utils/dates.js';

let scratchpadSaveTimer = null;

export function renderNotesView(container, app) {
  const { data, ui } = app;
  const projectsById = Object.fromEntries(data.projects.map((p) => [p.id, p]));
  const query = (ui.noteSearch || '').trim().toLowerCase();

  const filteredNotes = data.notes
    .filter((n) => {
      if (!query) return true;
      return (
        (n.title || '').toLowerCase().includes(query) ||
        (n.content || '').toLowerCase().includes(query)
      );
    })
    .sort((a, b) => {
      if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
      return (b.updatedAt || 0) - (a.updatedAt || 0);
    });

  container.innerHTML = `
    <!-- Quick Scratchpad -->
    <div class="scratchpad-card">
      <div class="scratchpad-header">
        <div class="scratchpad-title">⚡ Quick Scratchpad</div>
        <div style="display:flex; align-items:center; gap:6px;">
          <span id="scratchpad-status" class="scratchpad-status">Auto-saved</span>
          <button id="btn-promote-note" class="btn btn-sm" style="padding:2px 7px; font-size:10.5px;" title="Save scratchpad as a note">
            Save as Note
          </button>
        </div>
      </div>
      <textarea
        id="scratchpad-input"
        class="scratchpad-area"
        placeholder="Begin typing..."
      >${escapeHtml(data.scratchpad || '')}</textarea>
    </div>

    <!-- Notes Toolbar -->
    <div class="notes-toolbar">
      <input
        id="notes-search"
        class="input"
        type="search"
        placeholder="Search notes…"
        value="${escapeHtml(ui.noteSearch || '')}"
      />
      <button id="btn-new-note" class="btn btn-primary btn-sm" style="white-space:nowrap;">+ Note</button>
    </div>

    <!-- Notes List -->
    <div class="note-list">
      ${filteredNotes.length === 0 ? `
        <div class="empty-state">
          <div class="empty-state-icon">📝</div>
          <p>${query ? 'No notes match your search.' : 'No saved notes yet. Click "+ Note" to create one.'}</p>
        </div>
      ` : filteredNotes.map((note) => {
        const proj = projectsById[note.projectId];
        return `
          <div class="note-card" data-note-id="${escapeHtml(note.id)}">
            <div class="note-card-top">
              <div class="note-card-title">
                ${note.pinned ? '📌 ' : ''}${escapeHtml(note.title || 'Untitled Note')}
              </div>
              <div style="display:flex; gap:2px;">
                <button class="tiny-btn" data-note-action="pin" title="${note.pinned ? 'Unpin' : 'Pin to top'}">
                  ${note.pinned ? '★' : '☆'}
                </button>
                <button class="tiny-btn danger" data-note-action="delete" title="Delete note">✕</button>
              </div>
            </div>
            ${note.content ? `<div class="note-card-snippet">${escapeHtml(note.content)}</div>` : ''}
            <div class="note-card-footer">
              <span>
                ${proj ? `<span class="dot" style="display:inline-block; background:${escapeHtml(proj.color)}; margin-right:4px;"></span>${escapeHtml(proj.name)}` : 'General'}
              </span>
              <span>${formatRelativeTime(note.updatedAt || Date.now())}</span>
            </div>
          </div>
        `;
      }).join('')}
    </div>
  `;

  // Scratchpad auto-save
  const scratchInput = container.querySelector('#scratchpad-input');
  const scratchStatus = container.querySelector('#scratchpad-status');
  scratchInput.addEventListener('input', () => {
    data.scratchpad = scratchInput.value;
    scratchStatus.textContent = 'Saving…';
    clearTimeout(scratchpadSaveTimer);
    scratchpadSaveTimer = setTimeout(() => {
      app.saveOnly();
      scratchStatus.textContent = 'Auto-saved';
    }, 350);
  });

  // Promote scratchpad to saved note
  container.querySelector('#btn-promote-note').addEventListener('click', () => {
    const content = (data.scratchpad || '').trim();
    if (!content) {
      app.showToast('Scratchpad is empty');
      return;
    }
    const firstLine = content.split('\n')[0].slice(0, 48);
    data.notes.unshift({
      id: uid('note'),
      title: firstLine || 'Quick Note',
      content,
      projectId: data.projects[0]?.id || '',
      pinned: false,
      updatedAt: Date.now()
    });
    data.scratchpad = '';
    app.saveAndRender();
    app.showToast('Saved to Notes');
  });

  // Search notes
  const searchInput = container.querySelector('#notes-search');
  searchInput.addEventListener('input', () => {
    ui.noteSearch = searchInput.value;
    const pos = searchInput.selectionStart;
    app.render();
    const reInput = container.querySelector('#notes-search');
    if (reInput) {
      reInput.focus();
      reInput.setSelectionRange(pos, pos);
    }
  });

  // New note button
  container.querySelector('#btn-new-note').addEventListener('click', () => {
    openNoteModal(app, null);
  });

  // Note card clicks & actions
  container.querySelectorAll('.note-card').forEach((card) => {
    const noteId = card.dataset.noteId;
    const note = data.notes.find((n) => n.id === noteId);
    if (!note) return;

    card.addEventListener('click', () => {
      openNoteModal(app, note);
    });

    card.querySelectorAll('[data-note-action]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const act = btn.dataset.noteAction;
        if (act === 'pin') {
          note.pinned = !note.pinned;
          app.saveAndRender();
        } else if (act === 'delete') {
          data.notes = data.notes.filter((n) => n.id !== noteId);
          app.saveAndRender();
          app.showToast('Note deleted');
        }
      });
    });
  });
}

function openNoteModal(app, existingNote) {
  const { data } = app;
  const isEditing = Boolean(existingNote);
  const note = existingNote || {
    title: '',
    content: '',
    projectId: data.projects[0]?.id || '',
    pinned: false
  };

  const html = `
    <form id="note-form" style="display:flex; flex-direction:column; gap:10px;">
      <div class="form-field">
        <label>Title</label>
        <input id="nf-title" class="input" type="text" placeholder="Note title…" value="${escapeHtml(note.title)}" required />
      </div>

      <div class="form-field">
        <label>Project / Category</label>
        <select id="nf-project" class="select">
          <option value="">General</option>
          ${data.projects.map((p) => `
            <option value="${escapeHtml(p.id)}" ${p.id === note.projectId ? 'selected' : ''}>
              ${escapeHtml(p.icon || '•')} ${escapeHtml(p.name)}
            </option>
          `).join('')}
        </select>
      </div>

      <div class="form-field">
        <label>Content</label>
        <textarea id="nf-content" class="textarea" style="min-height: 150px;" placeholder="Write your note here…">${escapeHtml(note.content)}</textarea>
      </div>

      <div class="modal-footer">
        ${isEditing ? `<button type="button" id="nf-delete" class="btn btn-danger">Delete</button>` : `<span></span>`}
        <div style="display:flex; gap:6px;">
          <button type="button" id="nf-cancel" class="btn">Cancel</button>
          <button type="submit" class="btn btn-primary">Save Note</button>
        </div>
      </div>
    </form>
  `;

  app.openModal(isEditing ? 'Edit Note' : 'New Note', html, (body) => {
    body.querySelector('#nf-title').focus();
    body.querySelector('#nf-cancel').addEventListener('click', () => app.closeModal());

    if (isEditing) {
      body.querySelector('#nf-delete').addEventListener('click', () => {
        data.notes = data.notes.filter((n) => n.id !== existingNote.id);
        app.closeModal();
        app.saveAndRender();
        app.showToast('Note deleted');
      });
    }

    body.querySelector('#note-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const title = body.querySelector('#nf-title').value.trim();
      if (!title) return;
      const content = body.querySelector('#nf-content').value;
      const projectId = body.querySelector('#nf-project').value;

      if (isEditing) {
        existingNote.title = title;
        existingNote.content = content;
        existingNote.projectId = projectId;
        existingNote.updatedAt = Date.now();
      } else {
        data.notes.unshift({
          id: uid('note'),
          title,
          content,
          projectId,
          pinned: false,
          updatedAt: Date.now()
        });
      }

      app.closeModal();
      app.saveAndRender();
      app.showToast(isEditing ? 'Note updated' : 'Note created');
    });
  });
}
