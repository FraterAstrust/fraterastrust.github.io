/* ============================================================
   LIBRETH ARCHIVE :: LANGUAGES DIVISION — EXERCISE ENGINE
   Turns every lesson's static exercises into interactive ones.

   Design: see workspace/research_notes/
   language-learning-platforms-interactive-20261203-0901/report.md
   (§2 non-Latin input, §6 implementation, §7 three-mode toggle).

   How it works: each lesson's exercise box carries a
   <script type="application/json" class="ex-json"> with the
   parsed exercise (answers, options, pairs — never re-authored,
   converted from the lesson's own <details> answers by the
   converter script). This engine mounts the controls, checks
   answers, and stores progress in localStorage.

   Rules that matter:
   - Unlimited attempts. No hearts, no energy, no lives.
   - Instant right/wrong, the model answer is shown after
     checking (or via Reveal), misses are re-queued in-lesson
     (a "Retry missed" button scrolls to the first one).
   - A typed first-try correct earns more XP (+4, labelled
     "typed from memory").
   - Three-way toggle on every production exercise:
     [Tap words | Type | Keyboard]. Defaults: A1 = Tap,
     A2 = Tap with a coach-mark, B1+ = Type. The learner's
     choice persists in localStorage. Switching never submits,
     clears, or counts anything.
   - Speaking tasks are Pimsleur-style: play the model, say it
     aloud, reveal the model, self-mark. Never gated on speech
     recognition.
   - Open-ended tasks (comprehension, "in your own words") are
     write-freely + reveal-the-model + self-mark: an exact match
     would be the wrong test for them.
   - Ordering tasks (a scrambled list to put right) are tap-the-
     parts-in-order, checked against the lesson's own order.
   - Answer checking is on normalised forms: NFC, Arabic
     tashkeel/tatweel stripped and alef forms folded in the
     lenient tier (A1-B1), a strict tier keeping harakat for
     B2+ (a lenient match there is a partial: "correct letters,
     check the vowel marks", not a fail). Grapheme-cluster
     distance is only ever an "almost" hint, never an accept.
   ============================================================ */
(function () {
    "use strict";

    var STORE_KEY = "libreth-exercises-v1";
    var XP_FIRST_TYPED = 14; /* 10 base + 4 "typed from memory" */
    var XP_FIRST_TAP = 10;
    var XP_FIRST_MCQ = 6;
    var XP_FIRST_PAIR = 6;
    var XP_LATER = 4;
    var XP_SELF_MARK = 6;
    var XP_SELFCHECK_YES = 2;

    /* ---------- tiny helpers ------------------------------------- */

    function $(sel, root) { return (root || document).querySelector(sel); }
    function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
    function el(tag, cls, text) {
        var e = document.createElement(tag);
        if (cls) e.className = cls;
        if (text != null) e.textContent = text;
        return e;
    }
    function esc(s) { return String(s == null ? "" : s); }

    /* ---------- storage ------------------------------------------ */

    function loadStore() {
        try {
            var raw = localStorage.getItem(STORE_KEY);
            if (raw) {
                var s = JSON.parse(raw);
                if (s && typeof s === "object") return s;
            }
        } catch (err) { /* storage unavailable or corrupt: start fresh */ }
        return { v: 1, xp: { total: 0, byLesson: {} }, done: {}, prefs: {}, drafts: {} };
    }
    function saveStore() {
        try { localStorage.setItem(STORE_KEY, JSON.stringify(store)); } catch (err) { /* ignore */ }
    }
    var store = loadStore();
    store.xp = store.xp || { total: 0, byLesson: {} };
    store.done = store.done || {};
    store.prefs = store.prefs || {};
    store.drafts = store.drafts || {};

    function lessonId() {
        var path = (typeof location !== "undefined" && location.pathname) || "";
        var parts = path.split("/").filter(Boolean);
        if (parts.length >= 2) {
            var file = parts[parts.length - 1].replace(/\.html?$/i, "");
            return parts[parts.length - 2] + "-" + file;
        }
        return "lesson";
    }
    var LESSON = lessonId();

    function awardXp(exId, itemIdx, amount, label) {
        var key = String(itemIdx);
        var rec = store.done[exId] || (store.done[exId] = {});
        if (rec[key] && rec[key].xp) return 0; /* already banked: no farming by reset */
        rec[key] = { correct: true, xp: amount, label: label || "" };
        store.xp.total += amount;
        store.xp.byLesson[LESSON] = (store.xp.byLesson[LESSON] || 0) + amount;
        saveStore();
        return amount;
    }
    function markDone(exId, itemIdx) {
        var rec = store.done[exId] || (store.done[exId] = {});
        if (!rec[String(itemIdx)]) rec[String(itemIdx)] = { correct: true, xp: 0, label: "" };
        saveStore();
    }
    function markRevealed(exId, itemIdx) {
        var rec = store.done[exId] || (store.done[exId] = {});
        rec[String(itemIdx)] = { correct: true, xp: 0, label: "", revealed: true };
        saveStore();
    }
    function isDone(exId, itemIdx) {
        var rec = store.done[exId] || {};
        return !!(rec[String(itemIdx)] && rec[String(itemIdx)].correct);
    }

    /* ---------- normalisation & checking -------------------------- */

    var AR_MARKS = /[ً-ٰٟـ]/g; /* tashkeel, tatweel, dagger alif */
    var AR_ALEF_FOLD = /[آأإٱ]/g;
    var LATIN_FOLD = {
        "ā": "a", "ī": "i", "ū": "u", "ṛ": "r", "ṝ": "r", "ḷ": "l",
        "ṅ": "n", "ñ": "n", "ṇ": "n", "ṣ": "s", "ś": "s", "ṣ": "s",
        "ṁ": "m", "ṃ": "m", "ḥ": "h", "ṭ": "t", "ḍ": "d", "ʿ": "'",
        "ʼ": "'", "’": "'", "‘": "'", "à": "a", "á": "a", "è": "e",
        "é": "e", "ì": "i", "í": "i", "ò": "o", "ó": "o", "ù": "u",
        "ú": "u", "ü": "u", "ä": "a", "ö": "o", "ç": "c", "ñ": "n"
    };
    function foldLatin(s) {
        return s.replace(/[āīūṛṝḷṅñṇṣśṁṃḥṭḍʿʼ’‘àáèéìíòóùúüäöçñ]/g,
            function (ch) { return LATIN_FOLD[ch] || ch; });
    }
    function cleanWs(s) {
        /* Punctuation is not part of the answer: the Tap bank strips it
           from every tile, so the checker must too, or a learner who
           taps exactly the right words gets "Almost" for a mid-sentence
           ! or ?. Letters, combining marks (matras, nukta, harakat)
           and numbers are kept. */
        return s.normalize("NFC")
            .replace(/[^\p{L}\p{M}\p{N}\s]/gu, " ")
            .replace(/\s+/g, " ").trim();
    }
    function normaliseLoose(s, lang) {
        var t = cleanWs(s);
        if (lang === "ar") {
            t = t.replace(AR_MARKS, "").replace(AR_ALEF_FOLD, "ا").replace(/ى/g, "ي");
        } else if (lang === "latn") {
            /* transliteration: a learner types plain Latin, so fold the
               macrons and the doubled vowels that mark length
               (aa = ā, ee/ii = ī, oo/uu = ū) to the same plain form. */
            t = foldLatin(t).toLowerCase()
                .replace(/aa/g, "a").replace(/ee/g, "i").replace(/ii/g, "i")
                .replace(/oo/g, "u").replace(/uu/g, "u");
        } else if (lang === "en") {
            t = foldLatin(t).toLowerCase();
        }
        return t;
    }
    function normaliseStrict(s, lang) {
        var t = cleanWs(s);
        if (lang === "latn" || lang === "en") t = foldLatin(t).toLowerCase();
        return t;
    }
    /* Devanagari: no extra folding — nukta and conjuncts are letters. */

    /* Grapheme clusters: a base character plus its combining marks. */
    var COMBINING = /[\u0300-\u036F\u0900-\u0903\u093A-\u094F\u0951-\u0957\u0962-\u0963\u064B-\u0652\u0670\u0654-\u0655\u0640]/;
    function graphemes(s) {
        var out = [];
        var chars = Array.from(s.normalize("NFC"));
        chars.forEach(function (ch) {
            if (COMBINING.test(ch) && out.length) out[out.length - 1] += ch;
            else out.push(ch);
        });
        return out;
    }
    function graphemeDistance(a, b) {
        var A = graphemes(a), B = graphemes(b);
        var m = A.length, n = B.length;
        if (Math.abs(m - n) > 2) return 99;
        var prev = [], cur = [];
        for (var j = 0; j <= n; j++) prev[j] = j;
        for (var i = 1; i <= m; i++) {
            cur[0] = i;
            for (var k = 1; k <= n; k++) {
                cur[k] = Math.min(prev[k] + 1, cur[k - 1] + 1, prev[k - 1] + (A[i - 1] === B[k - 1] ? 0 : 1));
            }
            var tmp = prev; prev = cur; cur = tmp;
        }
        return prev[n];
    }
    function splitWords(s) {
        return cleanWs(s).split(" ").filter(Boolean);
    }

    /*
     * checkAnswer(typed, accepted[], lang, strict):
     *   { result: "correct" | "partial" | "almost" | "wrong",
     *     matched: accepted string or null, diffWord: index or -1 }
     * "partial" = strict tier, lenient match (correct letters, check
     * the vowel marks). "almost" = one grapheme off (or two in a long
     * word) — a hint only, never an accept.
     */
    function checkAnswer(typed, accepted, lang, strict) {
        var looseTyped = normaliseLoose(typed, lang);
        var strictTyped = normaliseStrict(typed, lang);
        if (!looseTyped) return { result: "wrong", matched: null, diffWord: -1 };
        for (var i = 0; i < accepted.length; i++) {
            if (looseTyped === normaliseLoose(accepted[i], lang)) {
                if (strict && strictTyped !== normaliseStrict(accepted[i], lang)) {
                    return { result: "partial", matched: accepted[i], diffWord: -1 };
                }
                return { result: "correct", matched: accepted[i], diffWord: -1 };
            }
        }
        /* "almost": one grapheme off (two in a word longer than 8 clusters) */
        var best = null, bestD = 99, bestIdx = -1;
        for (var j = 0; j < accepted.length; j++) {
            var d = graphemeDistance(looseTyped, normaliseLoose(accepted[j], lang));
            if (d < bestD) { bestD = d; best = accepted[j]; bestIdx = j; }
        }
        var limit = graphemes(looseTyped).length > 8 ? 2 : 1;
        if (best && bestD <= limit) {
            var tw = splitWords(typed), aw = splitWords(best);
            var diff = -1;
            for (var w = 0; w < Math.max(tw.length, aw.length); w++) {
                if (normaliseLoose(tw[w] || "", lang) !== normaliseLoose(aw[w] || "", lang)) { diff = w; break; }
            }
            return { result: "almost", matched: best, diffWord: diff };
        }
        return { result: "wrong", matched: null, diffWord: -1 };
    }

    /* ---------- word bank ----------------------------------------- */

    function wordTokens(sentence) {
        /* words as tiles: strip surrounding punctuation, keep the word */
        return splitWords(sentence).map(function (w) {
            return w.replace(/^[«"'(‹]+|[»"')›.,!?;:।؟،]+$/g, "");
        }).filter(Boolean);
    }
    function shuffle(arr) {
        var a = arr.slice();
        for (var i = a.length - 1; i > 0; i--) {
            var j = Math.floor(Math.random() * (i + 1));
            var t = a[i]; a[i] = a[j]; a[j] = t;
        }
        return a;
    }
    function buildBank(item, siblings, lang) {
        /* One tile per OCCURRENCE of each word in the answer: an answer
           that says "and" twice needs two "and" tiles, or the learner
           can never tap the sentence out. Distractors stay deduped. */
        var mine = [];
        (item.answers || []).forEach(function (a) { wordTokens(a).forEach(function (w) { mine.push(w); }); });
        if (item.gap && item.filler) {
            mine = [];
            wordTokens(item.filler).forEach(function (w) { mine.push(w); });
        }
        var mineNorm = mine.map(function (w) { return normaliseLoose(w, lang); });
        var distract = [];
        siblings.forEach(function (sib) {
            var pool = sib.gap && sib.filler ? wordTokens(sib.filler) : [];
            (sib.answers || []).forEach(function (a) { wordTokens(a).forEach(function (w) { pool.push(w); }); });
            pool.forEach(function (w) {
                if (mineNorm.indexOf(normaliseLoose(w, lang)) < 0 &&
                    distract.map(function (d) { return normaliseLoose(d, lang); }).indexOf(normaliseLoose(w, lang)) < 0) {
                    distract.push(w);
                }
            });
        });
        return shuffle(mine.concat(shuffle(distract).slice(0, 3)));
    }

    /* ---------- feedback ------------------------------------------ */

    function setFeedback(box, kind, html) {
        box.innerHTML = "";
        box.className = "ex-feedback ex-fb-" + kind;
        if (html) {
            var span = document.createElement("span");
            span.innerHTML = html;
            box.appendChild(span);
        }
    }
    function modelLine(item, lang) {
        var acc = (item.answers && item.answers[0]) || "";
        var why = item.why || "";
        var out = "<strong>Model answer:</strong> " + escapeHtml(acc);
        if (why && normaliseLoose(why, lang) !== normaliseLoose(acc, lang)) {
            out += "<br><span class=\"ex-why\">" + escapeHtml(why) + "</span>";
        }
        return out;
    }
    function escapeHtml(s) {
        return String(s == null ? "" : s)
            .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    }

    /* ---------- exercise header (dots / XP / retry / reset) ------ */

    function buildHeader(ctx) {
        var head = el("div", "ex-head");
        var dots = el("span", "ex-dots");
        ctx.dots = [];
        ctx.items.forEach(function (it, idx) {
            var d = el("span", "ex-dot", "●");
            d.setAttribute("aria-label", "Item " + (idx + 1));
            dots.appendChild(d);
            ctx.dots.push(d);
        });
        head.appendChild(dots);
        var xp = el("span", "ex-xp", "★ 0 XP");
        ctx.xpEl = xp;
        head.appendChild(xp);
        var retry = el("button", "ex-retry", "Retry missed");
        retry.type = "button";
        retry.hidden = true;
        retry.addEventListener("click", function () { retryMissed(ctx); });
        ctx.retryBtn = retry;
        head.appendChild(retry);
        var reset = el("button", "ex-reset", "Reset");
        reset.type = "button";
        reset.addEventListener("click", function () { resetExercise(ctx); });
        head.appendChild(reset);
        ctx.mount.insertBefore(head, ctx.mount.firstChild);
        refreshHeader(ctx);
    }
    function refreshHeader(ctx) {
        var earned = 0;
        var anyMiss = false, allDone = true;
        ctx.items.forEach(function (it, idx) {
            var rec = (store.done[ctx.id] || {})[String(idx)];
            if (rec && rec.xp) earned += rec.xp;
            var st = ctx.states[idx] || "open";
            var dot = ctx.dots[idx];
            dot.className = "ex-dot ex-dot-" + (st === "correct" ? "ok" : st === "revealed" ? "rev" : st === "miss" ? "miss" : st === "partial" ? "part" : "open");
            if (st === "miss") anyMiss = true;
            if (st !== "correct" && st !== "revealed") allDone = false;
        });
        ctx.xpEl.textContent = "★ " + earned + " XP";
        ctx.retryBtn.hidden = !anyMiss;
        ctx.allDone = allDone;
        if (allDone) checkLessonComplete();
    }
    function retryMissed(ctx) {
        for (var i = 0; i < ctx.items.length; i++) {
            if (ctx.states[i] !== "correct" && ctx.states[i] !== "revealed") {
                var li = ctx.containers[i] || ctx.lis[i];
                if (li) {
                    li.scrollIntoView({ behavior: "smooth", block: "center" });
                    var field = li.querySelector(".ex-input");
                    if (field) field.focus({ preventScroll: true });
                }
                return;
            }
        }
    }
    function resetExercise(ctx) {
        ctx.items.forEach(function (it, idx) {
            var rec = (store.done[ctx.id] || {})[String(idx)];
            if (rec) {
                ctx.states[idx] = rec.revealed ? "revealed" : "correct";
                return;
            }
            ctx.states[idx] = "open";
            var li = ctx.containers[idx] || ctx.lis[idx];
            if (!li) return;
            var input = li.querySelector(".ex-input");
            if (input) input.value = "";
            var tray = li.querySelector(".ex-tray");
            if (tray) tray.innerHTML = "";
            var bank = li.querySelector(".ex-bank");
            if (bank) $all(".ex-tile", bank).forEach(function (t) { t.disabled = false; t.classList.remove("used"); });
            var chips = li.querySelector(".ex-chips");
            if (chips) chips.innerHTML = "";
            var fb = li.querySelector(".ex-feedback");
            if (fb) setFeedback(fb, "open", "");
            var ta = li.querySelector(".ex-write");
            if (ta) ta.value = "";
        });
        refreshHeader(ctx);
    }

    /* ---------- mode toggle --------------------------------------- */

    function defaultMode(level) {
        if (store.prefs.mode) return store.prefs.mode;
        if (level === "a1" || level === "foundation") return "tap";
        if (level === "a2") return "tap";
        return "type";
    }
    function modeLabel(m) {
        return m === "tap" ? "Tap words" : m === "type" ? "Type" : "Keyboard";
    }

    /* BCP 47 tag for a text run: the target-language code, or the
       transliteration tag for romanised answers. */
    function textLang(lang, ctxLang) {
        if (lang === "ar" || lang === "hi" || lang === "la" || lang === "el" || lang === "grc") return lang;
        if (lang === "latn") {
            if (ctxLang === "hindi") return "hi-Latn";
            if (ctxLang === "arabic") return "ar-Latn";
            if (ctxLang === "ancient-greek") return "grc-Latn";
            if (ctxLang === "modern-greek") return "el-Latn";
            if (ctxLang === "latin") return "la";
            return "en";
        }
        return "en";
    }

    /* ---------- production renderer ------------------------------- */

    function buildProduction(ctx, container, item, idx) {
        var lang = item.target || ctx.target || ctx.lang;
        var strict = (ctx.level === "b2" || ctx.level === "c1");
        var state = {
            mode: defaultMode(ctx.level),
            hinted: false, revealed: false, tried: false,
            phonetic: null, remap: null, kb: null
        };

        var wrap = el("div", "ex-controls");
        wrap.setAttribute("data-lang", lang);

        /* coach-mark: A2 only, once per learner */
        if (ctx.level === "a2" && !store.prefs.coachA2Shown && idx === 0) {
            var coach = el("div", "ex-coach",
                "Coach's tip: from here on, try typing — tapping words is recognition, typing is recall. You can switch back any time.");
            var dismiss = el("button", "ex-coach-x", "Got it");
            dismiss.type = "button";
            dismiss.addEventListener("click", function () {
                coach.remove();
                store.prefs.coachA2Shown = true;
                saveStore();
            });
            coach.appendChild(dismiss);
            wrap.appendChild(coach);
        }

        /* toggle */
        var toggle = el("div", "ex-toggle");
        toggle.setAttribute("role", "group");
        toggle.setAttribute("aria-label", "Answer mode");
        var modeBtns = {};
        ["tap", "type", "keyboard"].forEach(function (m) {
            var b = el("button", "ex-mode" + (state.mode === m ? " active" : ""), modeLabel(m));
            b.type = "button";
            b.setAttribute("aria-pressed", state.mode === m ? "true" : "false");
            b.addEventListener("click", function () { setMode(m); });
            modeBtns[m] = b;
            toggle.appendChild(b);
        });
        wrap.appendChild(toggle);

        /* tap pane: bank + tray + free-text chips */
        var tapPane = el("div", "ex-tap-pane");
        var bank = el("div", "ex-bank");
        bank.setAttribute("dir", lang === "ar" ? "rtl" : "ltr");
        bank.setAttribute("lang", textLang(lang, ctx.lang));
        var tray = el("div", "ex-tray");
        tray.setAttribute("dir", lang === "ar" ? "rtl" : "ltr");
        tray.setAttribute("aria-label", "Your sentence");
        var chips = el("div", "ex-chips");
        var tapHint = el("div", "ex-tap-hint", "Tap the words in order to build your answer.");
        tapPane.appendChild(tapHint);
        tapPane.appendChild(bank);
        tapPane.appendChild(tray);
        tapPane.appendChild(chips);

        var siblings = ctx.items.filter(function (it, i) { return i !== idx; });
        var bankWords = buildBank(item, siblings, lang);
        var trayWords = []; /* {text, free} */
        function renderTray() {
            tray.innerHTML = "";
            trayWords.forEach(function (tw, i) {
                var t = el("button", "ex-tile ex-in-tray" + (tw.free ? " ex-free" : ""), tw.text);
                t.type = "button";
                t.addEventListener("click", function () {
                    trayWords.splice(i, 1);
                    renderTray();
                    if (!tw.free) {
                        var b = bank.querySelector("[data-word=\"" + cssEscape(tw.text) + "\"]");
                        if (b) { b.disabled = false; b.classList.remove("used"); }
                    }
                });
                tray.appendChild(t);
            });
            if (!trayWords.length) tray.appendChild(el("span", "ex-tray-empty", "Your answer will appear here."));
        }
        function cssEscape(s) {
            return String(s).replace(/["\\]/g, "\\$&");
        }
        bankWords.forEach(function (w) {
            var b = el("button", "ex-tile", w);
            b.type = "button";
            b.setAttribute("data-word", w);
            b.addEventListener("click", function () {
                if (b.disabled) return;
                b.disabled = true;
                b.classList.add("used");
                trayWords.push({ text: w, free: false });
                renderTray();
            });
            bank.appendChild(b);
        });
        renderTray();
        var clearBtn = el("button", "ex-clear", "Clear");
        clearBtn.type = "button";
        clearBtn.addEventListener("click", function () {
            trayWords = [];
            chips.innerHTML = "";
            $all(".ex-tile", bank).forEach(function (t) { t.disabled = false; t.classList.remove("used"); });
            renderTray();
        });
        tapPane.appendChild(clearBtn);

        /* text pane: shared by Type and Keyboard modes */
        var textPane = el("div", "ex-text-pane");
        var input = document.createElement("input");
        input.type = "text";
        input.className = "ex-input";
        input.setAttribute("autocomplete", "off");
        input.setAttribute("autocapitalize", "off");
        input.setAttribute("spellcheck", "false");
        input.setAttribute("dir", lang === "ar" ? "rtl" : "ltr");
        input.setAttribute("lang", textLang(lang, ctx.lang));
        input.setAttribute("aria-label", "Type your answer");
        input.placeholder = lang === "ar" ? "اكتب إجابتك هنا" : lang === "hi" ? "अपना उत्तर यहाँ लिखें" : "Type your answer here";
        input.addEventListener("keydown", function (e) {
            if (e.key === "Enter") { e.preventDefault(); doCheck(); }
        });
        textPane.appendChild(input);
        var kbSlot = el("div", "kb-slot");
        kbSlot.hidden = true;
        textPane.appendChild(kbSlot);
        var kbNote = el("div", "ex-kb-note");
        kbNote.hidden = true;
        textPane.appendChild(kbNote);

        wrap.appendChild(tapPane);
        wrap.appendChild(textPane);

        /* actions + feedback */
        var actions = el("div", "ex-actions");
        var checkBtn = el("button", "ex-check", "Check");
        checkBtn.type = "button";
        var hintBtn = el("button", "ex-hint", "Hint");
        hintBtn.type = "button";
        var revealBtn = el("button", "ex-reveal", "Reveal answer");
        revealBtn.type = "button";
        actions.appendChild(checkBtn);
        actions.appendChild(hintBtn);
        actions.appendChild(revealBtn);
        wrap.appendChild(actions);
        var fb = el("div", "ex-feedback ex-fb-open");
        fb.setAttribute("aria-live", "polite");
        wrap.appendChild(fb);

        function gatherAnswer() {
            if (state.mode === "tap") {
                return trayWords.map(function (tw) { return tw.text; }).join(" ");
            }
            return input.value;
        }
        function doCheck() {
            var ans = gatherAnswer();
            if (!ans.trim()) {
                setFeedback(fb, "open", "Write or tap something first, then check.");
                return;
            }
            var res = checkAnswer(ans, item.answers || [], lang, strict);
            if (res.result === "correct") {
                var firstTry = !state.tried;
                var typed = state.mode !== "tap";
                var xp = 0, label = "";
                if (firstTry && !state.hinted && !state.revealed) {
                    xp = typed ? XP_FIRST_TYPED : XP_FIRST_TAP;
                    label = typed ? "typed from memory" : "first try";
                } else if (firstTry && state.hinted) {
                    xp = XP_LATER;
                    label = "with a hint";
                } else {
                    xp = state.hinted || state.revealed ? 0 : XP_LATER;
                    label = "after a retry";
                }
                awardXp(ctx.id, idx, xp, label);
                ctx.states[idx] = "correct";
                setFeedback(fb, "ok", "✓ Correct" +
                    (xp ? " — ★ +" + xp + " XP" + (label ? " (" + label + ")" : "") : "") +
                    "<br>" + modelLine(item, lang));
                refreshHeader(ctx);
            } else if (res.result === "partial") {
                ctx.states[idx] = "partial";
                setFeedback(fb, "part", "Almost — correct letters, check the vowel marks. " +
                    "The model answer keeps its harakat; add them with the keyboard marks row.<br>" +
                    modelLine(item, lang));
                state.tried = true;
                refreshHeader(ctx);
            } else if (res.result === "almost") {
                ctx.states[idx] = "miss";
                var wordNote = res.diffWord >= 0
                    ? " Check word " + (res.diffWord + 1) + " — one letter is off in <b>" + escapeHtml(splitWords(ans)[res.diffWord] || "") + "</b>."
                    : " One letter is off somewhere.";
                setFeedback(fb, "almost", "Almost — not quite." + wordNote + " Try again.");
                state.tried = true;
                refreshHeader(ctx);
            } else {
                ctx.states[idx] = "miss";
                setFeedback(fb, "no", "✗ Not quite — try again, or use a hint.<br>" + modelLine(item, lang));
                state.tried = true;
                refreshHeader(ctx);
            }
        }
        checkBtn.addEventListener("click", doCheck);

        hintBtn.addEventListener("click", function () {
            state.hinted = true;
            var acc = (item.answers && item.answers[0]) || "";
            var words = wordTokens(acc);
            if (!words.length) return;
            if (state.mode === "tap") {
                /* move the next correct word into the tray */
                var next = words.find(function (w) {
                    return trayWords.map(function (tw) { return normaliseLoose(tw.text, lang); })
                        .indexOf(normaliseLoose(w, lang)) < 0;
                });
                if (next) {
                    var b = bank.querySelector("[data-word=\"" + cssEscape(next) + "\"]");
                    if (b && !b.disabled) { b.disabled = true; b.classList.add("used"); }
                    trayWords.push({ text: next, free: false });
                    renderTray();
                    setFeedback(fb, "hint", "Hint: the next word is <b>" + escapeHtml(next) + "</b>.");
                } else {
                    setFeedback(fb, "hint", "Hint: you already have all the words — check the order.");
                }
            } else {
                /* append the next word to the field */
                var cur = splitWords(input.value);
                var nxt = words[cur.length];
                if (nxt) {
                    input.value = (input.value ? input.value.replace(/\s+$/, "") + " " : "") + nxt;
                    setFeedback(fb, "hint", "Hint: the next word is <b>" + escapeHtml(nxt) + "</b>.");
                } else {
                    setFeedback(fb, "hint", "Hint: you have all the words — check the spelling.");
                }
            }
            refreshHeader(ctx);
        });

        revealBtn.addEventListener("click", function () {
            state.revealed = true;
            ctx.states[idx] = "revealed";
            /* show this item's model inline — opening the shared
               <details> would give away every other item's answer */
            setFeedback(fb, "rev", modelLine(item, lang));
            markRevealed(ctx.id, idx);
            refreshHeader(ctx);
        });

        function destroyKbControllers() {
            if (state.phonetic) { state.phonetic.destroy(); state.phonetic = null; }
            if (state.remap) { state.remap.destroy(); state.remap = null; }
        }
        function setMode(m, opts) {
            opts = opts || {};
            /* switching never submits, clears, or counts anything */
            if (m === "tap" && state.mode !== "tap") {
                /* Type -> Tap: tokenise the typed text against the bank */
                var typed = splitWords(input.value);
                trayWords = [];
                chips.innerHTML = "";
                $all(".ex-tile", bank).forEach(function (t) { t.disabled = false; t.classList.remove("used"); });
                typed.forEach(function (w) {
                    var match = bankWords.find(function (bw) {
                        return normaliseLoose(bw, lang) === normaliseLoose(w, lang);
                    });
                    if (match) {
                        var b = bank.querySelector("[data-word=\"" + cssEscape(match) + "\"]");
                        if (b && !b.disabled) {
                            b.disabled = true;
                            b.classList.add("used");
                            trayWords.push({ text: match, free: false });
                        } else {
                            trayWords.push({ text: w, free: true });
                        }
                    } else {
                        /* unmatched word kept as a chip the learner can keep or discard */
                        var chip = el("button", "ex-chip", w + " ✕");
                        chip.type = "button";
                        chip.title = "Tap to keep this word in your answer, or the ✕ to discard it";
                        chip.addEventListener("click", function () {
                            trayWords.push({ text: w, free: true });
                            chip.remove();
                            renderTray();
                        });
                        chips.appendChild(chip);
                    }
                });
                renderTray();
            }
            if (m !== "tap" && state.mode === "tap") {
                /* Tap -> Type: pre-fill the field with the tray sentence */
                input.value = trayWords.map(function (tw) { return tw.text; }).join(" ");
            }
            state.mode = m;
            store.prefs.mode = m;
            saveStore();
            Object.keys(modeBtns).forEach(function (k) {
                modeBtns[k].classList.toggle("active", k === m);
                modeBtns[k].setAttribute("aria-pressed", k === m ? "true" : "false");
            });
            tapPane.hidden = m !== "tap";
            textPane.hidden = m === "tap";
            destroyKbControllers();
            kbSlot.hidden = true;
            kbNote.hidden = true;
            if (m === "keyboard") {
                if ((lang === "hi" || lang === "ar" || lang === "la" || lang === "el" || lang === "grc") && window.LibrethKB) {
                    kbSlot.hidden = false;
                    var kb = window.LibrethKB;
                    state.kb = kb.renderKeyboard(kbSlot, input, {
                        lang: lang,
                        onTab: function (tab) {
                            destroyKbControllers();
                            if (tab === "phonetic") state.phonetic = kb.attachPhonetic(input, lang);
                            if (state.remapOn) state.remap = kb.attachRemap(input, lang);
                        },
                        onRemap: function (on) {
                            state.remapOn = on;
                            if (state.remap) { state.remap.destroy(); state.remap = null; }
                            if (on) state.remap = kb.attachRemap(input, lang);
                        }
                    });
                } else {
                    kbNote.hidden = false;
                    kbNote.textContent = lang === "en"
                        ? "Keyboard mode is for the target script — type this answer directly."
                        : lang === "latn"
                            ? ctx.lang === "hindi"
                                ? "Keyboard mode is for the Devanagari script — this answer is a transliteration, so type it directly."
                                : ctx.lang === "arabic"
                                    ? "Keyboard mode is for the Arabic script — this answer is a transliteration, so type it directly."
                                    : "Keyboard mode is for the target script — this answer is a transliteration, so type it directly."
                            : "The on-screen keyboard did not load — type your answer directly.";
                }
            }
            if (m !== "tap" && opts.focus !== false) input.focus();
        }

        /* initial mode (no focus steal on page load) */
        tapPane.hidden = state.mode !== "tap";
        textPane.hidden = state.mode === "tap";
        if (state.mode === "keyboard") setMode("keyboard", { focus: false });
        if (ctx.states[idx] === "correct") {
            setFeedback(fb, "ok", "✓ Correct — done earlier." + "<br>" + modelLine(item, lang));
        } else if (ctx.states[idx] === "revealed") {
            setFeedback(fb, "rev", "Revealed earlier.<br>" + modelLine(item, lang));
        }
        container.appendChild(wrap);
        return wrap;
    }

    /* ---------- multiple choice ----------------------------------- */

    function buildMcq(ctx, container, item, idx) {
        var lang = ctx.lang;
        var state = { tried: false, revealed: false, selected: null };
        var wrap = el("div", "ex-controls");
        var opts = el("div", "ex-options");
        var btns = {};
        shuffle(item.options || []).forEach(function (opt) {
            var b = el("button", "ex-option", opt);
            b.type = "button";
            b.setAttribute("aria-pressed", "false");
            b.addEventListener("click", function () {
                Object.keys(btns).forEach(function (k) {
                    btns[k].classList.remove("selected");
                    btns[k].setAttribute("aria-pressed", "false");
                });
                b.classList.add("selected");
                b.setAttribute("aria-pressed", "true");
                state.selected = opt;
            });
            btns[opt] = b;
            opts.appendChild(b);
        });
        wrap.appendChild(opts);
        var actions = el("div", "ex-actions");
        var checkBtn = el("button", "ex-check", "Check");
        checkBtn.type = "button";
        var revealBtn = el("button", "ex-reveal", "Reveal answer");
        revealBtn.type = "button";
        actions.appendChild(checkBtn);
        actions.appendChild(revealBtn);
        wrap.appendChild(actions);
        var fb = el("div", "ex-feedback ex-fb-open");
        fb.setAttribute("aria-live", "polite");
        wrap.appendChild(fb);
        checkBtn.addEventListener("click", function () {
            if (state.selected == null) {
                setFeedback(fb, "open", "Choose an option first.");
                return;
            }
            var ok = normaliseLoose(state.selected, lang) === normaliseLoose((item.answers || [""])[0], lang);
            if (ok) {
                var firstTry = !state.tried;
                var xp = firstTry && !state.revealed ? XP_FIRST_MCQ : 0;
                awardXp(ctx.id, idx, xp, firstTry ? "first try" : "");
                ctx.states[idx] = "correct";
                setFeedback(fb, "ok", "✓ Correct" + (xp ? " — ★ +" + xp + " XP" : "") + "<br>" + modelLine(item, lang));
                btns[state.selected].classList.add("right");
                refreshHeader(ctx);
            } else {
                ctx.states[idx] = "miss";
                setFeedback(fb, "no", "✗ Not that one — try again.");
                btns[state.selected].classList.add("wrong");
                state.tried = true;
                refreshHeader(ctx);
            }
        });
        revealBtn.addEventListener("click", function () {
            state.revealed = true;
            ctx.states[idx] = "revealed";
            /* show this item's model inline — opening the shared
               <details> would give away every other item's answer */
            var correct = (item.answers || [""])[0];
            if (btns[correct]) btns[correct].classList.add("right");
            setFeedback(fb, "rev", modelLine(item, lang));
            markRevealed(ctx.id, idx);
            refreshHeader(ctx);
        });
        if (ctx.states[idx] === "correct") setFeedback(fb, "ok", "✓ Correct — done earlier.<br>" + modelLine(item, lang));
        else if (ctx.states[idx] === "revealed") setFeedback(fb, "rev", "Revealed earlier.<br>" + modelLine(item, lang));
        container.appendChild(wrap);
        return wrap;
    }

    /* ---------- matching ------------------------------------------ */

    function buildMatching(ctx) {
        var state = { selectedItem: null, selectedMeaning: null, pairs: {} };
        ctx.items.forEach(function (it, idx) {
            });
        var mount = ctx.mount;
        var grid = el("div", "ex-match-grid");
        var left = el("div", "ex-match-col");
        var right = el("div", "ex-match-col");
        var itemBtns = {}, meanBtns = {};
        ctx.items.forEach(function (it, idx) {
            var b = el("button", "ex-match-item", (idx + 1) + ". " + (it.prompt || ""));
            b.type = "button";
            b.setAttribute("data-idx", String(idx));
            b.addEventListener("click", function () { selectItem(idx); });
            itemBtns[idx] = b;
            left.appendChild(b);
        });
        var letters = Object.keys(ctx.meanings || {}).sort();
        shuffle(letters).forEach(function (letter) {
            var b = el("button", "ex-match-meaning", letter + ". " + ctx.meanings[letter]);
            b.type = "button";
            b.setAttribute("data-letter", letter);
            b.addEventListener("click", function () { selectMeaning(letter); });
            meanBtns[letter] = b;
            right.appendChild(b);
        });
        grid.appendChild(left);
        grid.appendChild(right);
        mount.appendChild(grid);
        var fb = el("div", "ex-feedback ex-fb-open");
        fb.setAttribute("aria-live", "polite");
        mount.appendChild(fb);
        var doneNote = el("div", "ex-match-note", "Tap a word, then tap its meaning. Correct pairs lock in green.");
        mount.appendChild(doneNote);

        function selectItem(idx) {
            if (state.pairs[idx]) return;
            state.selectedItem = idx;
            state.selectedMeaning = null;
            Object.keys(itemBtns).forEach(function (k) { itemBtns[k].classList.toggle("selected", +k === idx); });
            Object.keys(meanBtns).forEach(function (k) { meanBtns[k].classList.remove("selected"); });
            tryPair();
        }
        function selectMeaning(letter) {
            if (Object.keys(state.pairs).some(function (k) { return state.pairs[k] === letter; })) return;
            state.selectedMeaning = letter;
            Object.keys(meanBtns).forEach(function (k) { meanBtns[k].classList.toggle("selected", k === letter); });
            tryPair();
        }
        function tryPair() {
            if (state.selectedItem == null || state.selectedMeaning == null) return;
            var idx = state.selectedItem, letter = state.selectedMeaning;
            var correct = (ctx.items[idx].pair || "") === letter;
            if (correct) {
                state.pairs[idx] = letter;
                itemBtns[idx].classList.add("right");
                itemBtns[idx].disabled = true;
                meanBtns[letter].classList.add("right");
                meanBtns[letter].disabled = true;
                var firstTry = !ctx.triedPairs || !ctx.triedPairs[idx];
                awardXp(ctx.id, idx, firstTry ? XP_FIRST_PAIR : 0, firstTry ? "first try" : "");
                ctx.states[idx] = "correct";
                setFeedback(fb, "ok", "✓ " + (idx + 1) + " = " + letter + " — correct.");
                state.selectedItem = null;
                state.selectedMeaning = null;
                refreshHeader(ctx);
            } else {
                ctx.triedPairs = ctx.triedPairs || {};
                ctx.triedPairs[idx] = true;
                ctx.states[idx] = "miss";
                setFeedback(fb, "no", "✗ " + (idx + 1) + " is not " + letter + " — try again.");
                itemBtns[idx].classList.add("wrong");
                meanBtns[letter].classList.add("wrong");
                var ib = itemBtns[idx], mb = meanBtns[letter];
                setTimeout(function () {
                    ib.classList.remove("wrong", "selected");
                    mb.classList.remove("wrong", "selected");
                }, 600);
                state.selectedItem = null;
                state.selectedMeaning = null;
                refreshHeader(ctx);
            }
        }
        /* restore already-done pairs */
        ctx.items.forEach(function (it, idx) {
            if (isDone(ctx.id, idx) && it.pair) {
                state.pairs[idx] = it.pair;
                if (itemBtns[idx]) { itemBtns[idx].classList.add("right"); itemBtns[idx].disabled = true; }
                if (meanBtns[it.pair]) { meanBtns[it.pair].classList.add("right"); meanBtns[it.pair].disabled = true; }
            }
        });
        refreshHeader(ctx);
    }

    /* ---------- speaking / writing / self-check / model ----------- */

    function buildSpeaking(ctx, container, item, idx) {
        var wrap = el("div", "ex-controls");
        var row = el("div", "ex-actions");
        /* no-list items (e.g. the Foundation review) carry their model
           in the JSON — offer it per item, not just via the shared <details> */
        if (ctx.noList && item.answers && item.answers.length) {
            var showBtn = el("button", "ex-reveal", "Show the answer");
            showBtn.type = "button";
            row.appendChild(showBtn);
        }
        var saidBtn = el("button", "ex-check", ctx.states[idx] === "correct" ? "✓ Said it well" : "✓ I said it");
        saidBtn.type = "button";
        var notYet = el("button", "ex-reveal", "Not yet — I'll try again");
        notYet.type = "button";
        row.appendChild(saidBtn);
        row.appendChild(notYet);
        wrap.appendChild(row);
        var fb = el("div", "ex-feedback ex-fb-open");
        fb.setAttribute("aria-live", "polite");
        wrap.appendChild(fb);
        if (showBtn) {
            showBtn.addEventListener("click", function () {
                ctx.states[idx] = "revealed";
                setFeedback(fb, "rev", modelLine(item, ctx.lang));
                markRevealed(ctx.id, idx);
                refreshHeader(ctx);
            });
        }
        saidBtn.addEventListener("click", function () {
            awardXp(ctx.id, idx, XP_SELF_MARK, "said aloud");
            ctx.states[idx] = "correct";
            saidBtn.textContent = "✓ Said it well";
            setFeedback(fb, "ok", "✓ Well done — ★ +" + XP_SELF_MARK + " XP. Say it once more tomorrow and it will stick.");
            refreshHeader(ctx);
        });
        notYet.addEventListener("click", function () {
            ctx.states[idx] = "open";
            setFeedback(fb, "open", "Listen to the model once more, then try again — there is no rush.");
            refreshHeader(ctx);
        });
        if (ctx.states[idx] === "correct") setFeedback(fb, "ok", "✓ Said it well — done earlier.");
        container.appendChild(wrap);
        return wrap;
    }

    function buildSpeakingNoList(ctx) {
        /* a speaking prompt with no <ol>: reveal the model, self-mark */
        var wrap = el("div", "ex-controls");
        var row = el("div", "ex-actions");
        var revealBtn = el("button", "ex-reveal", "Reveal model answer");
        revealBtn.type = "button";
        var saidBtn = el("button", "ex-check", "✓ I said it well");
        saidBtn.type = "button";
        var notYet = el("button", "ex-hint", "Not yet");
        notYet.type = "button";
        row.appendChild(revealBtn);
        row.appendChild(saidBtn);
        row.appendChild(notYet);
        wrap.appendChild(row);
        var fb = el("div", "ex-feedback ex-fb-open");
        fb.setAttribute("aria-live", "polite");
        wrap.appendChild(fb);
        revealBtn.addEventListener("click", function () {
            var det = ctx.box.querySelector("details");
            if (det) det.open = true;
            setFeedback(fb, "rev", "The model answer is open below — listen to it, say it aloud, then mark yourself.");
        });
        saidBtn.addEventListener("click", function () {
            awardXp(ctx.id, 0, XP_SELF_MARK, "said aloud");
            ctx.states[0] = "correct";
            setFeedback(fb, "ok", "✓ Well done — ★ +" + XP_SELF_MARK + " XP.");
            refreshHeader(ctx);
        });
        notYet.addEventListener("click", function () {
            ctx.states[0] = "open";
            setFeedback(fb, "open", "Listen once more, then try again — there is no rush.");
            refreshHeader(ctx);
        });
        ctx.mount.appendChild(wrap);
    }

    function buildWriting(ctx) {
        var wrap = el("div", "ex-controls");
        var ta = document.createElement("textarea");
        ta.className = "ex-write";
        ta.rows = 4;
        ta.setAttribute("aria-label", "Write your answer");
        ta.placeholder = ctx.lang === "ar" ? "اكتب هنا" : ctx.lang === "hi" ? "यहाँ लिखें" : "Write here";
        if (store.drafts[ctx.id]) ta.value = store.drafts[ctx.id];
        var count = el("div", "ex-count", "");
        function updateCount() {
            var w = splitWords(ta.value).length;
            count.textContent = w + (w === 1 ? " word" : " words") + " — your draft is saved on this device.";
            store.drafts[ctx.id] = ta.value;
            saveStore();
        }
        ta.addEventListener("input", updateCount);
        updateCount();
        wrap.appendChild(ta);
        wrap.appendChild(count);
        var row = el("div", "ex-actions");
        var revealBtn = el("button", "ex-reveal", "Reveal model answer");
        revealBtn.type = "button";
        var happyBtn = el("button", "ex-check", "✓ I'm happy with this");
        happyBtn.type = "button";
        var needsBtn = el("button", "ex-hint", "Needs work");
        needsBtn.type = "button";
        row.appendChild(revealBtn);
        row.appendChild(happyBtn);
        row.appendChild(needsBtn);
        wrap.appendChild(row);
        var fb = el("div", "ex-feedback ex-fb-open");
        fb.setAttribute("aria-live", "polite");
        wrap.appendChild(fb);
        revealBtn.addEventListener("click", function () {
            var det = ctx.box.querySelector("details");
            if (det) det.open = true;
            setFeedback(fb, "rev", "The model answer is open below — compare it with yours, then mark yourself.");
        });
        happyBtn.addEventListener("click", function () {
            awardXp(ctx.id, 0, XP_SELF_MARK, "written");
            ctx.states[0] = "correct";
            setFeedback(fb, "ok", "✓ Well done — ★ +" + XP_SELF_MARK + " XP.");
            refreshHeader(ctx);
        });
        needsBtn.addEventListener("click", function () {
            ctx.states[0] = "open";
            setFeedback(fb, "open", "Keep the draft — revise it against the model answer and mark yourself when you are happy.");
            refreshHeader(ctx);
        });
        if (isDone(ctx.id, 0)) {
            ctx.states[0] = "correct";
            setFeedback(fb, "ok", "✓ Done earlier.");
        }
        ctx.mount.appendChild(wrap);
    }

    function buildSelfCheck(ctx, container, item, idx) {
        var wrap = el("div", "ex-controls");
        var row = el("div", "ex-actions");
        var yesBtn = el("button", "ex-check", "Yes");
        yesBtn.type = "button";
        var noBtn = el("button", "ex-reveal", "No");
        noBtn.type = "button";
        row.appendChild(yesBtn);
        row.appendChild(noBtn);
        wrap.appendChild(row);
        var fb = el("div", "ex-feedback ex-fb-open");
        fb.setAttribute("aria-live", "polite");
        wrap.appendChild(fb);
        function answer(yes) {
            ctx.states[idx] = "correct";
            if (yes) awardXp(ctx.id, idx, XP_SELFCHECK_YES, "honest yes");
            else markDone(ctx.id, idx);
            yesBtn.disabled = true;
            noBtn.disabled = true;
            setFeedback(fb, yes ? "ok" : "open",
                yes ? "✓ Noted." : "Noted — go back to the lesson and try that one again, then come back.");
            refreshHeader(ctx);
            var answered = ctx.states.filter(function (s) { return s === "correct"; }).length;
            var score = ctx.scoreEl;
            if (score) score.textContent = answered + " of " + ctx.items.length + " answered";
            if (answered === ctx.items.length) {
                /* the rubric text is shown inline above; the shared
                   <details> stays closed so the learner opens it when ready */
                setFeedback(ctx.rubricFb || fb, "rev",
                    "All answered. " + (ctx.rubric ? escapeHtml(ctx.rubric) : "Check the rubric below and review anything you marked No."));
            }
        }
        yesBtn.addEventListener("click", function () { answer(true); });
        noBtn.addEventListener("click", function () { answer(false); });
        if (ctx.states[idx] === "correct") {
            yesBtn.disabled = true;
            noBtn.disabled = true;
            setFeedback(fb, "ok", "✓ Answered earlier.");
        }
        container.appendChild(wrap);
        return wrap;
    }

    function buildModel(ctx) {
        /* a study box the converter could not parse: reveal + self-mark */
        var wrap = el("div", "ex-controls");
        var row = el("div", "ex-actions");
        var revealBtn = el("button", "ex-reveal", "Reveal answers");
        revealBtn.type = "button";
        var doneBtn = el("button", "ex-check", "✓ Done");
        doneBtn.type = "button";
        row.appendChild(revealBtn);
        row.appendChild(doneBtn);
        wrap.appendChild(row);
        var fb = el("div", "ex-feedback ex-fb-open");
        fb.setAttribute("aria-live", "polite");
        wrap.appendChild(fb);
        revealBtn.addEventListener("click", function () {
            var det = ctx.box.querySelector("details");
            if (det) det.open = true;
            setFeedback(fb, "rev", "The answers are open below.");
        });
        doneBtn.addEventListener("click", function () {
            ctx.states[0] = "correct";
            markDone(ctx.id, 0);
            setFeedback(fb, "ok", "✓ Marked done.");
            refreshHeader(ctx);
        });
        if (isDone(ctx.id, 0)) {
            ctx.states[0] = "correct";
            setFeedback(fb, "ok", "✓ Done earlier.");
        }
        ctx.mount.appendChild(wrap);
    }

    /* ---------- open-ended (comprehension, "in your own words") -- */
    /*
     * No exact checking: the learner writes freely, reveals the
     * model answer for that item, and self-marks. Used for
     * comprehension questions and anything answered "in your own
     * words", where an exact match would be the wrong test.
     */
    function buildOpen(ctx, container, item, idx) {
        var lang = item.target || ctx.target || ctx.lang;
        var wrap = el("div", "ex-controls");
        var ta = document.createElement("textarea");
        ta.className = "ex-write";
        ta.rows = 3;
        ta.setAttribute("aria-label", "Write your answer");
        ta.setAttribute("dir", lang === "ar" ? "rtl" : "ltr");
        ta.setAttribute("lang", textLang(lang, ctx.lang));
        ta.placeholder = lang === "ar" ? "اكتب إجابتك هنا" : lang === "hi" ? "अपना उत्तर यहाँ लिखें" : "Write your answer here";
        var draftKey = ctx.id + ":" + idx;
        if (store.drafts[draftKey]) ta.value = store.drafts[draftKey];
        ta.addEventListener("input", function () {
            store.drafts[draftKey] = ta.value;
            saveStore();
        });
        wrap.appendChild(ta);
        var row = el("div", "ex-actions");
        var revealBtn = el("button", "ex-reveal", "Reveal model answer");
        revealBtn.type = "button";
        var doneBtn = el("button", "ex-check", "✓ I covered this");
        doneBtn.type = "button";
        var notYet = el("button", "ex-hint", "Not yet");
        notYet.type = "button";
        row.appendChild(revealBtn);
        row.appendChild(doneBtn);
        row.appendChild(notYet);
        wrap.appendChild(row);
        var fb = el("div", "ex-feedback ex-fb-open");
        fb.setAttribute("aria-live", "polite");
        wrap.appendChild(fb);
        revealBtn.addEventListener("click", function () {
            ctx.states[idx] = "revealed";
            setFeedback(fb, "rev", modelLine(item, lang));
            markRevealed(ctx.id, idx);
            refreshHeader(ctx);
        });
        doneBtn.addEventListener("click", function () {
            awardXp(ctx.id, idx, XP_SELF_MARK, "answered in own words");
            ctx.states[idx] = "correct";
            setFeedback(fb, "ok", "✓ Well done — ★ +" + XP_SELF_MARK + " XP.");
            refreshHeader(ctx);
        });
        notYet.addEventListener("click", function () {
            ctx.states[idx] = "open";
            setFeedback(fb, "open", "Read the model answer, then try again in your own words.");
            refreshHeader(ctx);
        });
        if (ctx.states[idx] === "correct") setFeedback(fb, "ok", "✓ Covered earlier.");
        else if (ctx.states[idx] === "revealed") setFeedback(fb, "rev", "Revealed earlier.<br>" + modelLine(item, lang));
        container.appendChild(wrap);
        return wrap;
    }

    /* ---------- ordering (put the scrambled parts in order) ------ */
    function buildOrdering(ctx) {
        var order = ctx.order || [];
        var state = { tray: [], tried: false };
        var mount = ctx.mount;
        var note = el("div", "ex-tap-hint",
            "Tap the parts in the order they belong. The list above is scrambled — put it right.");
        mount.appendChild(note);
        var tiles = el("div", "ex-bank");
        var tray = el("div", "ex-tray");
        tray.setAttribute("aria-label", "Your order");
        var tileBtns = [];
        (ctx.orderItems || []).forEach(function (prompt, idx) {
            var b = el("button", "ex-tile", (idx + 1) + ". " + prompt);
            b.type = "button";
            b.addEventListener("click", function () {
                if (b.disabled) return;
                b.disabled = true;
                b.classList.add("used");
                state.tray.push(idx);
                renderTray();
            });
            tileBtns.push(b);
            tiles.appendChild(b);
        });
        function renderTray() {
            tray.innerHTML = "";
            state.tray.forEach(function (idx, pos) {
                var t = el("button", "ex-tile ex-in-tray", (pos + 1) + ". " + (ctx.orderItems[idx] || ""));
                t.type = "button";
                t.title = "Tap to remove from your order";
                t.addEventListener("click", function () {
                    state.tray.splice(pos, 1);
                    tileBtns[idx].disabled = false;
                    tileBtns[idx].classList.remove("used");
                    renderTray();
                });
                tray.appendChild(t);
            });
            if (!state.tray.length) tray.appendChild(el("span", "ex-tray-empty", "Your order will appear here."));
        }
        renderTray();
        mount.appendChild(tiles);
        mount.appendChild(tray);
        var actions = el("div", "ex-actions");
        var checkBtn = el("button", "ex-check", "Check");
        checkBtn.type = "button";
        var clearBtn = el("button", "ex-clear", "Clear");
        clearBtn.type = "button";
        var revealBtn = el("button", "ex-reveal", "Reveal the order");
        revealBtn.type = "button";
        actions.appendChild(checkBtn);
        actions.appendChild(clearBtn);
        actions.appendChild(revealBtn);
        mount.appendChild(actions);
        var fb = el("div", "ex-feedback ex-fb-open");
        fb.setAttribute("aria-live", "polite");
        mount.appendChild(fb);
        function modelOrderLine() {
            return "<strong>Correct order:</strong> " + order.map(function (n, i) {
                return (i + 1) + ". " + (ctx.orderItems[n - 1] || "");
            }).join(" → ");
        }
        checkBtn.addEventListener("click", function () {
            if (state.tray.length !== (ctx.orderItems || []).length) {
                setFeedback(fb, "open", "Put all the parts in order first — " +
                    state.tray.length + " of " + (ctx.orderItems || []).length + " placed.");
                return;
            }
            var got = state.tray.map(function (i) { return i + 1; });
            var ok = got.length === order.length && got.every(function (v, i) { return v === order[i]; });
            if (ok) {
                var xp = !state.tried ? XP_FIRST_TAP : XP_LATER;
                awardXp(ctx.id, 0, xp, !state.tried ? "first try" : "after a retry");
                ctx.states[0] = "correct";
                setFeedback(fb, "ok", "✓ Correct order" + (xp ? " — ★ +" + xp + " XP" : "") + "<br>" + modelOrderLine());
                refreshHeader(ctx);
            } else {
                ctx.states[0] = "miss";
                state.tried = true;
                setFeedback(fb, "no", "✗ Not quite — the order is off somewhere. Tap a part in the tray to take it out and try again.<br>" + modelOrderLine());
                refreshHeader(ctx);
            }
        });
        clearBtn.addEventListener("click", function () {
            state.tray = [];
            tileBtns.forEach(function (b) { b.disabled = false; b.classList.remove("used"); });
            renderTray();
        });
        revealBtn.addEventListener("click", function () {
            ctx.states[0] = "revealed";
            setFeedback(fb, "rev", modelOrderLine());
            markRevealed(ctx.id, 0);
            refreshHeader(ctx);
        });
        if (ctx.states[0] === "correct") setFeedback(fb, "ok", "✓ Correct order — done earlier.<br>" + modelOrderLine());
        else if (ctx.states[0] === "revealed") setFeedback(fb, "rev", "Revealed earlier.<br>" + modelOrderLine());
        refreshHeader(ctx);
    }

    /* ---------- mount --------------------------------------------- */

    function mountBox(box) {
        var jsonEl = box.querySelector("script.ex-json");
        if (!jsonEl) return null;
        var data;
        try { data = JSON.parse(jsonEl.textContent); }
        catch (err) {
            console.warn("[exercises] could not parse exercise JSON in", box);
            return null;
        }
        var mount = document.createElement("div");
        mount.className = "ex-mount";
        box.appendChild(mount);
        var ol = box.querySelector("ol");
        var lis = ol ? $all("li", ol) : [];
        var ctx = {
            id: data.id || ("ex-" + Math.random().toString(36).slice(2, 8)),
            box: box, mount: mount,
            lang: data.lang || "hi", level: data.level || "a1",
            target: data.target || data.lang || "hi",
            type: data.type || "model",
            items: data.items || [], meanings: data.meanings || {},
            rubric: data.rubric || "",
            noList: !!data.noList,
            order: data.order || null,
            orderItems: data.orderItems || null,
            lis: lis, containers: [], states: [], dots: [], triedPairs: {}
        };
        /* containers: where each item's controls attach — an <li> when
           the lesson lists the items, a generated row (prompt + controls)
           when it does not (e.g. the Foundation review, whose five
           sub-tasks live in one instruction paragraph). */
        ctx.items.forEach(function (it, i) {
            if (ctx.noList) {
                var row = el("div", "ex-item-row");
                if (it.prompt) {
                    var p = el("div", "ex-prompt");
                    p.textContent = it.prompt;
                    row.appendChild(p);
                }
                mount.appendChild(row);
                ctx.containers[i] = row;
            } else {
                ctx.containers[i] = lis[i] || null;
            }
        });
        ctx.items.forEach(function (it, i) {
            var rec = (store.done[ctx.id] || {})[String(i)];
            ctx.states[i] = rec ? (rec.revealed ? "revealed" : "correct") : "open";
        });
        if (ctx.type === "selfcheck") {
            var score = el("div", "ex-score", "0 of " + ctx.items.length + " answered");
            mount.appendChild(score);
            ctx.scoreEl = score;
            ctx.rubricFb = el("div", "ex-feedback ex-fb-open");
            mount.appendChild(ctx.rubricFb);
        }
        buildHeader(ctx);
        function eachItem(fn) {
            ctx.items.forEach(function (it, i) {
                var c = ctx.containers[i];
                if (c && it) fn(c, it, i);
            });
        }
        if (ctx.type === "production") {
            eachItem(function (c, it, i) { buildProduction(ctx, c, it, i); });
        } else if (ctx.type === "mcq") {
            eachItem(function (c, it, i) { buildMcq(ctx, c, it, i); });
        } else if (ctx.type === "matching") {
            buildMatching(ctx);
        } else if (ctx.type === "speaking") {
            if (ctx.noList || lis.length) {
                eachItem(function (c, it, i) { buildSpeaking(ctx, c, it, i); });
            } else buildSpeakingNoList(ctx);
        } else if (ctx.type === "writing") {
            buildWriting(ctx);
        } else if (ctx.type === "selfcheck") {
            eachItem(function (c, it, i) { buildSelfCheck(ctx, c, it, i); });
        } else if (ctx.type === "open") {
            eachItem(function (c, it, i) { buildOpen(ctx, c, it, i); });
        } else if (ctx.type === "ordering") {
            buildOrdering(ctx);
        } else {
            buildModel(ctx);
        }
        refreshHeader(ctx);
        return ctx;
    }

    var lessonContexts = [];
    function checkLessonComplete() {
        if (!lessonContexts.length) return;
        var allDone = lessonContexts.every(function (c) { return c.allDone; });
        var banner = $("#ex-lesson-banner");
        if (banner) banner.hidden = !allDone;
    }

    function init() {
        var boxes = $all(".exercise-box");
        if (!boxes.length) return;
        boxes.forEach(function (box) {
            var ctx = mountBox(box);
            if (ctx) lessonContexts.push(ctx);
        });
        if (!lessonContexts.length) return;
        /* lesson-complete banner after the last exercise box */
        var last = boxes[boxes.length - 1];
        var banner = el("div", "ex-lesson-banner");
        banner.id = "ex-lesson-banner";
        banner.hidden = true;
        var xpTotal = store.xp.byLesson[LESSON] || 0;
        banner.innerHTML = "<p><strong>✓ All exercises complete</strong> — ★ " + xpTotal +
            " XP earned in this lesson.</p>" +
            "<p>Mark this lesson complete below to record it in your directory.</p>";
        last.parentNode.insertBefore(banner, last.nextSibling);
        checkLessonComplete();
    }

    if (typeof document !== "undefined") {
        if (document.readyState === "loading") {
            document.addEventListener("DOMContentLoaded", init);
        } else {
            init();
        }
    }

    var api = {
        normaliseLoose: normaliseLoose,
        normaliseStrict: normaliseStrict,
        graphemeDistance: graphemeDistance,
        checkAnswer: checkAnswer,
        wordTokens: wordTokens,
        buildBank: buildBank,
        defaultMode: defaultMode,
        mountBox: mountBox,
        init: init
    };
    if (typeof window !== "undefined") window.LibrethEx = api;
    if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
