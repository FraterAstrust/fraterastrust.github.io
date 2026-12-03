/* Libreth Languages — progress tracking (localStorage, no account).
 *
 * State lives in the learner's own browser under the key
 * "libreth-languages-progress-v1":
 *   { "<path relative to languages/>": { state: "started"|"completed", ts: <ms> } }
 * A lesson with no record is UNOPENED. Completed implies started.
 *
 * Lesson and reference pages: include this file and a #progress-btn
 * with data-path="<path relative to languages/>" (e.g.
 * data-path="hindi/c1-01.html"). On first visit the page is
 * auto-marked "started"; the button toggles completed / started.
 *
 * Directory page (languages/directory.html): include this file and
 * use window.LibrethProgress to read states and render badges,
 * counts, and progress bars. Every save dispatches a
 * "libreth-progress-changed" event on document, so the directory
 * re-renders live (same tab) and the "storage" event covers other tabs.
 */
(function () {
    "use strict";

    var KEY = "libreth-languages-progress-v1";

    function load() {
        try {
            return JSON.parse(localStorage.getItem(KEY)) || {};
        } catch (e) {
            return {};
        }
    }

    function save(data) {
        try {
            localStorage.setItem(KEY, JSON.stringify(data));
        } catch (e) {
            /* storage unavailable (private mode, file:// restrictions):
               progress simply does not persist; nothing else breaks. */
        }
        document.dispatchEvent(new CustomEvent("libreth-progress-changed"));
    }

    function get(path) {
        var data = load();
        return data[path] || null;
    }

    function set(path, state) {
        var data = load();
        data[path] = { state: state, ts: Date.now() };
        save(data);
    }

    function clearAll() {
        try {
            localStorage.removeItem(KEY);
        } catch (e) {
            /* see save() */
        }
        document.dispatchEvent(new CustomEvent("libreth-progress-changed"));
    }

    function fmtDate(ts) {
        try {
            return new Date(ts).toLocaleDateString(undefined, {
                year: "numeric", month: "short", day: "numeric"
            });
        } catch (e) {
            return "";
        }
    }

    window.LibrethProgress = {
        key: KEY,
        load: load,
        get: get,
        set: set,
        clearAll: clearAll,
        fmtDate: fmtDate
    };

    function renderButton(btn) {
        var path = btn.getAttribute("data-path");
        var rec = get(path);
        var note = document.getElementById("progress-note");
        var kind = btn.getAttribute("data-kind") || "lesson";
        var noun = kind === "reference" ? "PAGE" : "LESSON";
        if (rec && rec.state === "completed") {
            btn.textContent = "✓ COMPLETED — TAP TO MARK AS STARTED";
            btn.classList.add("completed");
            if (note) {
                note.textContent = "Completed " + fmtDate(rec.ts) +
                    ". Your place is saved in this browser.";
            }
        } else {
            btn.textContent = "MARK THIS " + noun + " COMPLETE";
            btn.classList.remove("completed");
            if (note) {
                note.textContent = rec
                    ? "Started " + fmtDate(rec.ts) + " — tap the button when you finish."
                    : "Opening this page marked it as started. Tap the button when you finish.";
            }
        }
    }

    function init() {
        var btn = document.getElementById("progress-btn");
        if (!btn) return;               /* directory / index pages: API only */
        var path = btn.getAttribute("data-path");
        if (!path) return;
        if (!get(path)) set(path, "started");   /* first visit: auto-mark started */
        renderButton(btn);
        btn.addEventListener("click", function () {
            var cur = get(path);
            set(path, (cur && cur.state === "completed") ? "started" : "completed");
            renderButton(btn);
        });
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init);
    } else {
        init();
    }
})();
