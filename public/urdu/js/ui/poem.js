window.WG = window.WG || {};

WG.renderPoemView = function () {
    const prof = WG.getActiveProfile();
    const chId = String(prof.readingChapterId || '1');
    const lesson = (WG.LESSONS || []).find(l => String(l.id) === chId) || WG.LESSONS[1];

    // Always use FRESH defaults if the saved chapter is empty
    let readings = (prof.chapterReadings && prof.chapterReadings[chId]) || [];
    const fallback = (WG.DEFAULT_CHAPTER_READINGS && WG.DEFAULT_CHAPTER_READINGS[chId]) || [];
    if (!Array.isArray(readings) || readings.length === 0) {
        readings = fallback.map(v => ({ ...v }));
        if (prof.chapterReadings) prof.chapterReadings[chId] = readings.map(v => ({ ...v }));
        WG.saveState();
    }

    WG.refreshSavedRomanReadings({ [chId]: readings });

    const heading = document.getElementById('poem-chapter-heading');
    if (heading) {
        heading.innerHTML = `<span class="urdu-text text-3xl text-garden-700">${lesson.urduTitle}</span>`;
    }
    const badge = document.getElementById('poem-chapter-badge');
    if (badge) {
        badge.innerHTML = `<span>${lesson.icon}</span> <span class="urdu-text">${lesson.urduTitle}</span>`;
    }

    const container = document.getElementById('poem-verses-container');
    if (container) {
        if (!readings.length) {
            container.innerHTML = `<div class="p-8 rounded-2xl bg-cream-50 border-2 border-cream-200 text-center text-sm font-bold text-slate-500">📜 No lines for this chapter yet.</div>`;
        } else {
            container.innerHTML = readings.map((line, i) => buildVerseHtml(line, i, prof)).join('');
        }
    }

    const translitBtn = document.getElementById('toggle-poem-translit');
    if (translitBtn) translitBtn.textContent = 'Roman: ' + (prof.showPoemTranslit ? 'ON' : 'OFF');
    const meaningBtn = document.getElementById('toggle-poem-meaning');
    if (meaningBtn) meaningBtn.textContent = 'Meaning: ' + (prof.showPoemMeaning ? 'ON' : 'OFF');

    const textarea = document.getElementById('custom-poem-input');
    if (textarea && WG.parentModeUnlocked && document.activeElement !== textarea) {
        textarea.value = readings.map(l => l.urdu || '').join('\n');
    }
    const editorBox = document.getElementById('parent-poem-editor-box');
    if (editorBox) editorBox.classList.toggle('hidden', !WG.parentModeUnlocked);

    const label = document.getElementById('custom-poem-label');
    if (label) label.textContent = `Paste or Edit Lines for "${lesson.urduTitle}" (one line per verse)`;

    WG.updatePlaybackStatus('Ready');
};

function buildVerseHtml(line, i, prof) {
    const translitBlock = prof.showPoemTranslit && line.translit
        ? `<div class="text-xs italic text-slate-500 mt-1">${line.translit}</div>` : '';
    const meaningBlock = prof.showPoemMeaning && line.meaning
        ? `<div class="text-xs font-semibold text-garden-700 mt-1.5 bg-garden-50 border border-garden-200 rounded-lg px-2.5 py-1.5 inline-block">📘 ${line.meaning}</div>` : '';

    const wordsHtml = WG.readingWordButtons(line.urdu);

    return `
    <div data-verse-index="${i}" class="poem-verse rounded-2xl p-4 bg-cream-50/60 border-2 border-cream-200 transition-all">
        <div class="flex items-start gap-3">
            <span class="shrink-0 w-6 h-6 rounded-full bg-garden-100 text-garden-700 text-[11px] font-display font-extrabold flex items-center justify-center mt-1">${i + 1}</span>
            <div class="flex-1 min-w-0">
                <div lang="ur" dir="rtl" class="urdu-text text-xl sm:text-2xl text-slate-800 leading-relaxed">${wordsHtml}</div>
                ${translitBlock}
                ${meaningBlock}
            </div>
            <div class="shrink-0 flex flex-col gap-1">
                <button type="button" onclick="event.stopPropagation(); window.speakPoemLine(${i})"
                        class="p-2 rounded-lg bg-white hover:bg-garden-50 border border-cream-200 text-slate-600 text-sm"
                        title="Play this line">▶</button>
                <button type="button" onclick="event.stopPropagation(); window.pausePoemReading()"
                        class="p-2 rounded-lg bg-white hover:bg-sunny-100 border border-cream-200 text-slate-600 text-sm"
                        title="Pause">⏸</button>
                <button type="button" onclick="event.stopPropagation(); window.stopPoemReading()"
                        class="p-2 rounded-lg bg-white hover:bg-rose-100 border border-cream-200 text-slate-600 text-sm"
                        title="Stop">⏹</button>
            </div>
        </div>
    </div>`;
}

function escapeReadingText(text) {
    return String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

WG.readingWordButtons = function (text) {
    return String(text || '').trim().split(/\s+/).filter(Boolean).map(word =>
        '<button type="button" class="urdu-word hover:bg-garden-100 focus-visible:outline focus-visible:outline-2" ' +
        'onclick="WG.speakPoemWord(this.textContent)">' + escapeReadingText(word) + '</button>'
    ).join(' ');
};

window.selectReadingChapter = function (chId) {
    window.stopPoemReading();
    const prof = WG.getActiveProfile();
    const id = String(chId);
    prof.readingChapterId = id;

    const fallback = (WG.DEFAULT_CHAPTER_READINGS && WG.DEFAULT_CHAPTER_READINGS[id]) || [];
    if (!prof.chapterReadings) prof.chapterReadings = {};
    if (fallback.length > 0 && !(prof.chapterReadings[id] || []).length) {
        prof.chapterReadings[id] = fallback.map(v => ({ ...v }));
    }
    prof.selectedLesson = id;
    WG.saveState();
    WG.renderLessonPills();
    WG.renderPoemView();

    const container = document.getElementById('poem-verses-container');
    requestAnimationFrame(() => {
        if (String(WG.getActiveProfile().readingChapterId) !== id) return;
        const firstLine = container?.querySelector('.poem-verse') || container;
        if (!firstLine?.getClientRects().length) return;
        const headerBottom = document.querySelector('header')?.getBoundingClientRect().bottom || 0;
        const top = window.scrollY + firstLine.getBoundingClientRect().top - Math.max(0, headerBottom) - 12;
        window.scrollTo({ top: Math.max(0, top), behavior: 'instant' });
    });
};

window.togglePoemTranslit = function () {
    const prof = WG.getActiveProfile();
    prof.showPoemTranslit = !prof.showPoemTranslit;
    WG.saveState();
    WG.renderPoemView();
};

window.togglePoemMeaning = function () {
    const prof = WG.getActiveProfile();
    prof.showPoemMeaning = !prof.showPoemMeaning;
    WG.saveState();
    WG.renderPoemView();
};

WG.speakPoemWord = function (word) {
    WG.clearVerseHighlight();
    return WG.speakUrdu(word, null, {
        onLine: () => WG.updatePlaybackStatus('Word: ' + word),
        onEnd: () => WG.updatePlaybackStatus('Ready'),
        onError: () => WG.updatePlaybackStatus('Urdu audio unavailable')
    });
};

window.speakPoemLine = function (index) {
    const prof = WG.getActiveProfile();
    const chId = String(prof.readingChapterId || '1');
    const line = prof.chapterReadings && prof.chapterReadings[chId] && prof.chapterReadings[chId][index];
    if (!line) return;
    WG.startQueuedPlayback([line], {
        onLine: () => {
            WG.highlightVerse(index);
            WG.updatePlaybackStatus('Playing line ' + (index + 1));
        },
        onEnd: () => {
            WG.clearVerseHighlight();
            WG.updatePlaybackStatus('Ready');
        },
        onError: () => {
            WG.clearVerseHighlight();
            WG.updatePlaybackStatus('Urdu audio unavailable');
        }
    });
};

window.speakFullPoem = function () {
    const prof = WG.getActiveProfile();
    const chId = String(prof.readingChapterId || '1');
    const lines = (prof.chapterReadings && prof.chapterReadings[chId]) || [];
    if (!lines.length) {
        WG.showToast('This chapter has no lines to read.', 'warn');
        return;
    }
    WG.startQueuedPlayback(lines, {
        onLine: (i) => {
            WG.highlightVerse(i);
            WG.updatePlaybackStatus(`Reading line ${i + 1} of ${lines.length}`);
        },
        onError: () => {
            WG.clearVerseHighlight();
            WG.updatePlaybackStatus('Urdu audio unavailable');
        },
        onEnd: () => {
            WG.clearVerseHighlight();
            WG.updatePlaybackStatus('Finished ✅');
        }
    });
};

window.pausePoemReading = function () {
    if (!WG.playback) { WG.updatePlaybackStatus('Nothing to pause'); return; }
    WG.pausePlayback();
    WG.updatePlaybackStatus('Paused ⏸');
};

window.resumePoemReading = function () {
    if (!WG.playback) return;
    WG.resumePlayback();
    WG.updatePlaybackStatus('Resumed ▶');
};

window.stopPoemReading = function () {
    WG.stopPlayback();
    WG.clearVerseHighlight();
    WG.updatePlaybackStatus('Stopped ⏹');
};

WG.updatePlaybackStatus = function (text) {
    const el = document.getElementById('poem-playback-status');
    if (el) el.textContent = text;
};

WG.highlightVerse = function (index) {
    document.querySelectorAll('.poem-verse').forEach(el => {
        const i = Number(el.dataset.verseIndex);
        if (i === index) el.classList.add('ring-4', 'ring-garden-400', 'bg-garden-50');
        else el.classList.remove('ring-4', 'ring-garden-400', 'bg-garden-50');
    });
    const active = document.querySelector(`.poem-verse[data-verse-index="${index}"]`);
    if (active && active.scrollIntoView) active.scrollIntoView({ behavior: 'smooth', block: 'center' });
};

WG.clearVerseHighlight = function () {
    document.querySelectorAll('.poem-verse').forEach(el => {
        el.classList.remove('ring-4', 'ring-garden-400', 'bg-garden-50');
    });
};

window.handlePoemInput = function () {
    const statusEl = document.getElementById('poem-save-status');
    if (statusEl) statusEl.textContent = '⏳ Draft…';
    clearTimeout(WG.poemAutosaveTimer);
    WG.poemAutosaveTimer = setTimeout(() => WG.flushPoemDraft(), 900);
};

WG.flushPoemDraft = function () {
    clearTimeout(WG.poemAutosaveTimer);
    const textarea = document.getElementById('custom-poem-input');
    const statusEl = document.getElementById('poem-save-status');
    if (!textarea) return;
    const raw = textarea.value;
    const prof = WG.getActiveProfile();
    const chId = String(prof.readingChapterId || '1');
    const lines = raw.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    if (!lines.length) { if (statusEl) statusEl.textContent = ''; return; }
    prof.chapterReadings[chId] = lines.map(urdu => {
        const match = (prof.chapterReadings[chId] || []).find(l => l.urdu.trim() === urdu) || WG.findBankMatch(urdu);
        return {
            urdu,
            translit: (match && match.translit) || WG.autoTransliterateUrdu(urdu),
            meaning: (match && match.meaning) || ''
        };
    });
    WG.syncCurriculumAcrossProfiles();
    WG.saveState();
    if (statusEl) statusEl.textContent = '💾 Auto-saved';
    WG.renderPoemView();
};

window.saveCustomPoemFromInput = function () {
    WG.flushPoemDraft();
    WG.showToast('Chapter reading saved 💾', 'success');
};

window.resetDefaultPoem = function () {
    const prof = WG.getActiveProfile();
    const chId = String(prof.readingChapterId || '1');
    const original = (WG.DEFAULT_CHAPTER_READINGS && WG.DEFAULT_CHAPTER_READINGS[chId]) || [];
    prof.chapterReadings[chId] = original.map(v => ({ ...v }));
    WG.syncCurriculumAcrossProfiles();
    WG.saveState();
    WG.renderPoemView();
    WG.showToast('Default lines restored 🔄', 'info');
};