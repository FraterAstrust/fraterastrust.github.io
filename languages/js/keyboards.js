/* ============================================================
   LIBRETH ARCHIVE :: LANGUAGES DIVISION — KEYBOARDS
   On-screen keyboards + phonetic typing for Hindi (Devanagari)
   and Modern Standard Arabic.

   Layouts verified 2026-12-03 against published keymaps:
   - Devanagari InScript: learntype.app/hi/blog/hindi-inscript-keyboard-chart
     (chart generated from the keymap that runs LearnType's
     InScript lessons, checked against the lesson engine).
     Government of India standard (IS 13194:1991); the layout
     Windows installs as "Hindi Traditional".
   - Arabic 101: openarabic.org/english-to-arabic-keyboard/
     (from Microsoft's chart of the Arabic (101) layout),
     corroborated by thearabickeyboard.com and by the dev.to
     vanilla-JS Arabic keyboard write-up (2026-10-30).
   - Phonetic schemes: ITRANS (Avinash Chopde) for Hindi and
     Arabizi (the dev.to TRANSLIT table, plus the short-vowel
     rule real Arabizi tools use: a single short vowel between
     consonants is a harakat and is unwritten; aa/ee/oo mark
     long vowels) for Arabic.
   - Greek (added 2026-12-03): the standard Greek QWERTY-based
     layout for the physical remap and the on-screen panel, in
     two forms — monotonic (Modern Greek: tonos vowels as
     single keys) and polytonic (Ancient Greek: breathing
     marks and accents as combining marks, typed after the
     letter). The panel's marks row is the precise route for
     accents; the physical remap covers letters only.
   - Latin (added 2026-12-03): Latin uses the Latin alphabet,
     so Keyboard mode is the type field plus a macron row
     (ā ē ī ō ū) — no remap, no transliteration.

   Two honest limits, shown in the UI where they apply:
   - The InScript punctuation row (z, comma, period) differs
     between InScript variants, so the physical remap leaves
     those keys unmapped (they type their normal punctuation);
     the on-screen panel provides danda, comma and full stop
     as character keys instead.
   - Phonetic (ITRANS / Arabizi) conversion is approximate:
     ITRANS needs long vowels marked (dillii → दिल्ली, not
     dilli; shukriyaa → शुक्रिया), and Arabizi drops short
     vowels between consonants (salaam → سلام, not salam) and
     cannot tell a final ة from ا or a tanwin from a root ن,
     so the field stays fully editable and the on-screen
     keyboard is the precise route.
   ============================================================ */
(function () {
    "use strict";

    /* ---------- physical layouts: e.key (lowercase) -> character --- */

    /* Devanagari InScript, unshifted layer. */
    var HI_INSCRIPT = {
        "1": "१", "2": "२", "3": "३", "4": "४", "5": "५",
        "6": "६", "7": "७", "8": "८", "9": "९", "0": "०",
        "q": "ौ", "w": "ै", "e": "ा", "r": "ी", "t": "ू",
        "y": "ब", "u": "ह", "i": "ग", "o": "द", "p": "ज",
        "[": "ड", "]": "़",
        "a": "ो", "s": "े", "d": "्", "f": "ि", "g": "ु",
        "h": "प", "j": "र", "k": "क", "l": "त", ";": "च", "'": "ट",
        "x": "ं", "c": "म", "v": "न", "b": "व", "n": "ल",
        "m": "स", "/": "य", "-": "-", "=": "ृ"
    };
    /* Devanagari InScript, Shift layer. */
    var HI_INSCRIPT_SHIFT = {
        "1": "ऍ", "2": "ॅ", "3": "्र", "4": "र्", "5": "ज्ञ",
        "6": "त्र", "7": "क्ष", "8": "श्र", "9": "(", "0": ")",
        "q": "औ", "w": "ऐ", "e": "आ", "r": "ई", "t": "ऊ",
        "y": "भ", "u": "ङ", "i": "घ", "o": "ध", "p": "झ",
        "[": "ढ", "]": "ञ",
        "a": "ओ", "s": "ए", "d": "अ", "f": "इ", "g": "उ",
        "h": "फ", "j": "ऱ", "k": "ख", "l": "थ", ";": "छ", "'": "ठ",
        "x": "ँ", "c": "ण", "v": "ऩ", "b": "श", "n": "ळ",
        "m": "ष", "/": "य़", "-": "ः", "=": "ऋ"
    };
    /* Arabic 101, unshifted layer. ` types ذ (dhal); b types لا. */
    var AR101 = {
        "`": "ذ",
        "1": "١", "2": "٢", "3": "٣", "4": "٤", "5": "٥",
        "6": "٦", "7": "٧", "8": "٨", "9": "٩", "0": "٠",
        "q": "ض", "w": "ص", "e": "ث", "r": "ق", "t": "ف",
        "y": "غ", "u": "ع", "i": "ه", "o": "خ", "p": "ح",
        "[": "ج", "]": "د",
        "a": "ش", "s": "س", "d": "ي", "f": "ب", "g": "ل",
        "h": "ا", "j": "ت", "k": "ن", "l": "م", ";": "ك", "'": "ط",
        "z": "ئ", "x": "ء", "c": "ؤ", "v": "ر", "b": "لا",
        "n": "ى", "m": "ة", ",": "و", ".": "ز", "/": "ظ"
    };
    /* Arabic 101, Shift layer — the harakat live here. */
    var AR101_SHIFT = {
        "`": "ّ",
        "1": "!", "2": "@", "3": "#", "4": "$", "5": "%",
        "6": "^", "7": "&", "8": "*", "9": ")", "0": "(",
        "q": "َ", "w": "ً", "e": "ُ", "r": "ٌ", "t": "لإ",
        "y": "إ", "u": "‘", "i": "÷", "o": "×", "p": "؛",
        "[": "<", "]": ">",
        "a": "ِ", "s": "ٍ", "d": "]", "f": "[", "g": "لأ",
        "h": "أ", "j": "ـ", "k": "،", "l": "/", ";": ":", "'": "\"",
        "z": "~", "x": "ْ", "c": "}", "v": "{", "b": "لآ",
        "n": "آ", "m": "’", ",": ",", ".": ".", "/": "؟"
    };

    /* ---------- on-screen panel layouts -------------------------- */

    /* Devanagari varnamala (traditional alphabet order). */
    var HI_ALPHA_ROWS = [
        ["अ", "आ", "इ", "ई", "उ", "ऊ", "ऋ", "ए", "ऐ", "ओ", "औ", "अं", "अः"],
        ["क", "ख", "ग", "घ", "ङ"],
        ["च", "छ", "ज", "झ", "ञ"],
        ["ट", "ठ", "ड", "ढ", "ण"],
        ["त", "थ", "द", "ध", "न"],
        ["प", "फ", "ब", "भ", "म"],
        ["य", "र", "ल", "व", "श", "ष", "स", "ह"],
        ["क़", "ख़", "ग़", "ज़", "फ़", "ड़", "ढ़"],
        ["ा", "ि", "ी", "ु", "ू", "ृ", "े", "ै", "ो", "ौ", "ं", "ँ", "ः", "्"],
        ["क्ष", "त्र", "ज्ञ", "श्र", "।", "॥", "०", "१", "२", "३", "४", "५", "६", "७", "८", "९"]
    ];
    /* Arabic harakat row: always visible under the letter rows. */
    var AR_MARKS = [
        ["َ", "fatha"], ["ً", "fathatayn"], ["ُ", "damma"], ["ٌ", "dammatayn"],
        ["ِ", "kasra"], ["ٍ", "kasratayn"], ["ّ", "shadda"], ["ْ", "sukun"], ["ـ", "tatweel"]
    ];
    /* QWERTY rows used to lay out the on-screen InScript / 101 panels. */
    var QWERTY_ROWS = [
        ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"],
        ["q", "w", "e", "r", "t", "y", "u", "i", "o", "p", "[", "]"],
        ["a", "s", "d", "f", "g", "h", "j", "k", "l", ";", "'"],
        ["z", "x", "c", "v", "b", "n", "m", ",", ".", "/"]
    ];

    /* ---------- Greek layouts (monotonic + polytonic) ------------ */
    /*
     * Standard Greek QWERTY-based layout (the layout Windows and
     * macOS install as "Greek"): q is the Greek question mark,
     * w is final sigma, ; is the tonos (combining acute U+0301),
     * ' is the diaeresis (combining U+0308). Shift gives capitals.
     * Both Modern (monotonic) and Ancient (polytonic) Greek use
     * these letters; the polytonic marks live in GRC_MARKS below
     * and are typed AFTER the letter they mark.
     */
    var EL_MONO = {
        "1": "1", "2": "2", "3": "3", "4": "4", "5": "5",
        "6": "6", "7": "7", "8": "8", "9": "9", "0": "0",
        "q": ";", "w": "ς", "e": "ε", "r": "ρ", "t": "τ",
        "y": "υ", "u": "θ", "i": "ι", "o": "ο", "p": "π",
        "[": "[", "]": "]",
        "a": "α", "s": "σ", "d": "δ", "f": "φ", "g": "γ",
        "h": "η", "j": "ξ", "k": "κ", "l": "λ", ";": "́", "'": "̈",
        "z": "ζ", "x": "χ", "c": "ψ", "v": "ω", "b": "β", "n": "ν",
        "m": "μ", ",": ",", ".": ".", "/": "/"
    };
    var EL_MONO_SHIFT = {
        "1": "!", "2": "@", "3": "#", "4": "$", "5": "%",
        "6": "^", "7": "&", "8": "*", "9": "(", "0": ")",
        "q": ":", "w": "Σ", "e": "Ε", "r": "Ρ", "t": "Τ",
        "y": "Υ", "u": "Θ", "i": "Ι", "o": "Ο", "p": "Π",
        "[": "{", "]": "}",
        "a": "Α", "s": "Σ", "d": "Δ", "f": "Φ", "g": "Γ",
        "h": "Η", "j": "Ξ", "k": "Κ", "l": "Λ", ";": "̈", "'": "\"",
        "z": "Ζ", "x": "Χ", "c": "Ψ", "v": "Ω", "b": "Β", "n": "Ν",
        "m": "Μ", ",": "<", ".": ">", "/": "?"
    };
    /* Greek alphabet in traditional order (the Alphabet tab). */
    var EL_ALPHA_ROWS = [
        ["α", "β", "γ", "δ", "ε", "ζ", "η", "θ"],
        ["ι", "κ", "λ", "μ", "ν", "ξ", "ο", "π"],
        ["ρ", "σ", "τ", "υ", "φ", "χ", "ψ", "ω"],
        ["ά", "έ", "ή", "ί", "ό", "ύ", "ώ", "ΐ", "ΰ"],
        ["Α", "Β", "Γ", "Δ", "Ε", "Ζ", "Η", "Θ"],
        ["Ι", "Κ", "Λ", "Μ", "Ν", "Ξ", "Ο", "Π"],
        ["Ρ", "Σ", "Τ", "Υ", "Φ", "Χ", "Ψ", "Ω"]
    ];
    var GRC_ALPHA_ROWS = [
        ["α", "β", "γ", "δ", "ε", "ζ", "η", "θ"],
        ["ι", "κ", "λ", "μ", "ν", "ξ", "ο", "π"],
        ["ρ", "σ", "τ", "υ", "φ", "χ", "ψ", "ω"],
        ["Α", "Β", "Γ", "Δ", "Ε", "Ζ", "Η", "Θ"],
        ["Ι", "Κ", "Λ", "Μ", "Ν", "Ξ", "Ο", "Π"],
        ["Ρ", "Σ", "Τ", "Υ", "Φ", "Χ", "Ψ", "Ω"]
    ];
    /* Monotonic marks: tonos vowels as single precomposed keys. */
    var EL_MARKS = [
        ["ά", "alpha"], ["έ", "epsilon"], ["ή", "eta"], ["ί", "iota"],
        ["ό", "omicron"], ["ύ", "upsilon"], ["ώ", "omega"],
        ["ΐ", "iota +"], ["ΰ", "upsilon +"], ["ς", "final sigma"]
    ];
    /* Polytonic marks: combining marks, typed AFTER the letter.
       Written as escapes — they are invisible on their own. */
    var GRC_MARKS = [
        ["\u0313", "smooth"], ["\u0314", "rough"], ["\u0301", "acute"],
        ["\u0300", "grave"], ["\u0342", "circumflex"], ["\u0308", "diaeresis"],
        ["\u0345", "iota sub."], ["ς", "final sigma"]
    ];

    /* ---------- Latin macron row ---------------------------------- */
    /* Latin uses the Latin alphabet: the panel is the alphabet
       plus this row of long vowels. No remap, no transliteration. */
    var LA_MACRONS = ["ā", "ē", "ī", "ō", "ū", "Ā", "Ē", "Ī", "Ō", "Ū"];

    /* ---------- caret helpers ------------------------------------- */

    function insertAtCaret(field, text) {
        var s = field.selectionStart == null ? field.value.length : field.selectionStart;
        var e = field.selectionEnd == null ? field.value.length : field.selectionEnd;
        var v = field.value;
        field.value = v.slice(0, s) + text + v.slice(e);
        var pos = s + text.length;
        try { field.selectionStart = field.selectionEnd = pos; } catch (err) { /* ignore */ }
        field.focus();
    }

    function deleteBeforeCaret(field) {
        var s = field.selectionStart == null ? field.value.length : field.selectionStart;
        var e = field.selectionEnd == null ? field.value.length : field.selectionEnd;
        var v = field.value;
        if (s !== e) {
            field.value = v.slice(0, s) + v.slice(e);
            try { field.selectionStart = field.selectionEnd = s; } catch (err) { /* ignore */ }
        } else if (s > 0) {
            field.value = v.slice(0, s - 1) + v.slice(s);
            try { field.selectionStart = field.selectionEnd = s - 1; } catch (err) { /* ignore */ }
        }
        field.focus();
    }

    /* ---------- ITRANS (Hindi phonetic typing) -------------------- */
    /*
     * Token table: [latin, devanagari, kind]. kind is "cons" (consonant,
     * carries an inherent 'a'), "vow" (vowel: independent form + matra),
     * "sign" (attaches to the previous syllable) or "other".
     * Greedy longest-token-first; the converter below then applies the
     * inherent-'a' rules: consonant + consonant joins with a halant,
     * consonant + vowel takes the matra, a word-final consonant stands
     * bare (the final 'a' is silent in Hindi).
     */
    var ITRANS = [
        ["kSh", "क्ष", "cons"], ["GY", "ज्ञ", "cons"],
        ["RRi", "ऋ", "vow"], ["RRI", "ॠ", "vow"],
        ["LLi", "ऌ", "vow"], ["LLI", "ॡ", "vow"],
        ["chh", "छ", "cons"], ["Ch", "छ", "cons"],
        ["kh", "ख", "cons"], ["gh", "घ", "cons"],
        ["jh", "झ", "cons"], ["Th", "ठ", "cons"],
        ["Dh", "ढ", "cons"], ["th", "थ", "cons"],
        ["dh", "ध", "cons"], ["ph", "फ", "cons"],
        ["bh", "भ", "cons"], ["sh", "श", "cons"],
        ["Sh", "ष", "cons"], ["Rh", "ढ़", "cons"],
        ["~N", "ङ", "cons"], ["~n", "ञ", "cons"],
        [".n", "ं", "sign"], ["OM", "ॐ", "other"],
        ["AUM", "ॐ", "other"],
        ["aa", "आ", "vow"], ["ii", "ई", "vow"],
        ["uu", "ऊ", "vow"], ["ee", "ई", "vow"],
        ["oo", "ऊ", "vow"], ["ai", "ऐ", "vow"],
        ["au", "औ", "vow"],
        ["a", "अ", "vow"], ["i", "इ", "vow"],
        ["u", "उ", "vow"], ["e", "ए", "vow"],
        ["o", "ओ", "vow"], ["A", "आ", "vow"],
        ["I", "ई", "vow"], ["U", "ऊ", "vow"],
        ["E", "ए", "vow"], ["O", "ओ", "vow"],
        ["k", "क", "cons"], ["g", "ग", "cons"],
        ["c", "च", "cons"], ["j", "ज", "cons"],
        ["T", "ट", "cons"], ["D", "ड", "cons"],
        ["N", "ण", "cons"], ["t", "त", "cons"],
        ["d", "द", "cons"], ["n", "न", "cons"],
        ["p", "प", "cons"], ["b", "ब", "cons"],
        ["m", "म", "cons"], ["y", "य", "cons"],
        ["r", "र", "cons"], ["l", "ल", "cons"],
        ["v", "व", "cons"], ["s", "स", "cons"],
        ["h", "ह", "cons"], ["L", "ळ", "cons"],
        ["q", "क़", "cons"], ["K", "ख़", "cons"],
        ["G", "ग़", "cons"], ["z", "ज़", "cons"],
        ["f", "फ़", "cons"], ["R", "ड़", "cons"],
        ["x", "क्ष", "cons"],
        ["M", "ं", "sign"], ["~", "ँ", "sign"],
        ["H", "ः", "sign"],
        ["0", "०", "other"], ["1", "१", "other"],
        ["2", "२", "other"], ["3", "३", "other"],
        ["4", "४", "other"], ["5", "५", "other"],
        ["6", "६", "other"], ["7", "७", "other"],
        ["8", "८", "other"], ["9", "९", "other"]
    ];
    /* Matra (vowel sign) for each independent vowel. */
    var ITRANS_MATRA = {
        "अ": "", "आ": "ा", "इ": "ि", "ई": "ी", "उ": "ु", "ऊ": "ू",
        "ऋ": "ृ", "ॠ": "ॄ", "ऌ": "ॢ", "ॡ": "ॣ",
        "ए": "े", "ऐ": "ै", "ओ": "ो", "औ": "ौ"
    };
    /* Words where plain ITRANS rules give the wrong spelling. */
    var ITRANS_EXCEPTIONS = {
        "hindi": "हिन्दी", "nahi": "नहीं", "nahin": "नहीं",
        "hai": "है", "mein": "मैं", "main": "मैं",
        "tum": "तुम", "kya": "क्या", "angoor": "अंगूर",
        "hoon": "हूँ", "hun": "हूँ", "meraa": "मेरा",
        "aap": "आप", "ham": "हम", "tumhara": "तुम्हारा"
    };

    function itransTokenize(word) {
        var units = [];
        var i = 0;
        while (i < word.length) {
            var matched = null;
            for (var t = 0; t < ITRANS.length; t++) {
                var lat = ITRANS[t][0];
                if (word.slice(i, i + lat.length) === lat) { matched = ITRANS[t]; break; }
            }
            if (matched) {
                units.push({ ch: matched[1], kind: matched[2] });
                i += matched[0].length;
            } else {
                units.push({ ch: word[i], kind: "other" });
                i += 1;
            }
        }
        return units;
    }

    function itransConvert(word) {
        if (!word) return "";
        var lower = word.toLowerCase();
        if (ITRANS_EXCEPTIONS.hasOwnProperty(lower)) return ITRANS_EXCEPTIONS[lower];
        var units = itransTokenize(word);
        var out = "";
        var pending = null; /* a consonant waiting for its vowel */
        function flushPending() {
            if (pending !== null) { out += pending; pending = null; }
        }
        for (var i = 0; i < units.length; i++) {
            var u = units[i];
            if (u.kind === "cons") {
                if (pending !== null) out += pending + "्";
                pending = u.ch;
            } else if (u.kind === "vow") {
                if (pending !== null) {
                    out += pending + (ITRANS_MATRA[u.ch] || "");
                    pending = null;
                } else {
                    out += u.ch;
                }
            } else if (u.kind === "sign") {
                flushPending();
                out += u.ch;
            } else {
                flushPending();
                out += u.ch;
            }
        }
        flushPending(); /* word-final consonant stands bare: final 'a' silent */
        return out;
    }

    /* ---------- Arabizi (Arabic phonetic typing) ------------------ */
    /*
     * The published scheme from the dev.to Arabic keyboard write-up
     * (multi-letter tokens first; greedy longest-token-first is the
     * whole trick — 's' before 'sh' would corrupt 'shukran'), with
     * the short-vowel rule real Arabizi tools (Yamli, Google Input
     * Tools) use: a single short vowel between consonants is a
     * harakat and is unwritten in Arabic, so it is dropped; double
     * it (aa/ee/oo) or capitalise it (A/I/U) for a long vowel. A
     * short vowel is written only word-initially (as alif) and
     * word-finally (a -> ا, i -> ي, u -> و). Two identical consonants
     * written next to each other become letter + shadda, which is
     * how Arabic spells a doubled consonant (muhammad -> محمّد).
     * Honest limit: this cannot tell a final ة from ا (madrasa ->
     * مدرسا, not مدرسة) or a tanwin from a root ن (shukran ->
     * شكرن, not شكراً). The field stays editable and the on-screen
     * keyboard is the precise route; the panel says so.
     */
    var ARABIZI = [
        ["sh", "ش", "cons"], ["kh", "خ", "cons"], ["th", "ث", "cons"], ["dh", "ذ", "cons"], ["gh", "غ", "cons"],
        ["aa", "ا", "long"], ["ee", "ي", "long"], ["ii", "ي", "long"],
        ["oo", "و", "long"], ["uu", "و", "long"], ["ou", "و", "long"],
        ["A", "ا", "long"], ["I", "ي", "long"], ["U", "و", "long"], ["E", "ي", "long"], ["O", "و", "long"],
        ["a", "ا", "short"], ["i", "ي", "short"], ["u", "و", "short"], ["e", "ي", "short"], ["o", "و", "short"],
        ["b", "ب", "cons"], ["t", "ت", "cons"], ["j", "ج", "cons"],
        ["H", "ح", "cons"], ["h", "ه", "cons"], ["d", "د", "cons"], ["r", "ر", "cons"],
        ["z", "ز", "cons"], ["s", "س", "cons"], ["S", "ص", "cons"], ["D", "ض", "cons"],
        ["T", "ط", "cons"], ["Z", "ظ", "cons"], ["3", "ع", "cons"], ["5", "خ", "cons"],
        ["6", "ط", "cons"], ["7", "ح", "cons"], ["8", "غ", "cons"], ["9", "ق", "cons"],
        ["2", "ء", "cons"], ["f", "ف", "cons"], ["q", "ق", "cons"], ["k", "ك", "cons"],
        ["l", "ل", "cons"], ["m", "م", "cons"], ["n", "ن", "cons"], ["w", "و", "cons"],
        ["y", "ي", "cons"], ["'", "ء", "cons"]
    ];

    function arabiziConvert(word) {
        if (!word) return "";
        var units = [];
        var i = 0;
        while (i < word.length) {
            var matched = null;
            for (var t = 0; t < ARABIZI.length; t++) {
                var lat = ARABIZI[t][0];
                if (word.slice(i, i + lat.length) === lat) { matched = ARABIZI[t]; break; }
            }
            if (matched) { units.push({ ch: matched[1], kind: matched[2] }); i += matched[0].length; }
            else { units.push({ ch: word[i], kind: "other" }); i += 1; }
        }
        var out = "";
        var prevCons = null; /* last consonant, only if the previous unit was a consonant */
        for (var u = 0; u < units.length; u++) {
            var unit = units[u];
            if (unit.kind === "cons") {
                if (prevCons === unit.ch) out += "ّ"; /* doubled consonant -> shadda */
                else out += unit.ch;
                prevCons = unit.ch;
            } else if (unit.kind === "long") {
                out += unit.ch;
                prevCons = null;
            } else if (unit.kind === "short") {
                if (u === 0) out += "ا";                        /* word-initial vowel: alif */
                else if (u === units.length - 1) out += unit.ch; /* word-final vowel: written */
                /* medial short vowel: a harakat, unwritten */
                prevCons = null;
            } else {
                out += unit.ch;
                prevCons = null;
            }
        }
        return out;
    }

    function phoneticConvert(word, lang) {
        return lang === "ar" ? arabiziConvert(word) : itransConvert(word);
    }

    /* ---------- phonetic input controller ------------------------- */
    /*
     * Per-word Latin buffer: on every input event the whole buffer
     * since the last space is re-converted and the tail of the field
     * rewritten as "committed script + converted buffer", so the
     * output fixes itself as context arrives (s -> س, then h -> ش).
     * Space / Enter / clicking a key commits the word.
     */
    function attachPhonetic(field, lang) {
        var converting = false;
        function convertField() {
            if (converting) return;
            converting = true;
            try {
                var v = field.value;
                var caret = field.selectionStart == null ? v.length : field.selectionStart;
                var before = v.slice(0, caret);
                var after = v.slice(caret);
                /* split the text before the caret at the last space */
                var m = before.match(/^(.*\s)?(\S*)$/);
                var head = m[1] || "";
                var buf = m[2] || "";
                if (buf) {
                    var converted = phoneticConvert(buf, lang);
                    field.value = head + converted + after;
                    var pos = head.length + converted.length;
                    try { field.selectionStart = field.selectionEnd = pos; } catch (err) { /* ignore */ }
                }
            } finally {
                converting = false;
            }
        }
        function onInput() { convertField(); }
        field.addEventListener("input", onInput);
        return {
            destroy: function () { field.removeEventListener("input", onInput); }
        };
    }

    /* ---------- physical-keyboard remap --------------------------- */
    /*
     * Maps e.key (the letter printed on the key, QWERTY) to the
     * script character on the same key of the InScript / Arabic 101
     * layout. Ctrl/Cmd/Alt shortcuts always pass through, and so do
     * non-character keys (arrows, Backspace, Enter).
     */
    /* Physical remap tables per language. Latin needs none — its
       letters are already on the keys — so attachRemap is a no-op
       for "la". Greek (both kinds) uses the standard Greek layout. */
    var REMAP = {
        ar: [AR101, AR101_SHIFT],
        hi: [HI_INSCRIPT, HI_INSCRIPT_SHIFT],
        el: [EL_MONO, EL_MONO_SHIFT],
        grc: [EL_MONO, EL_MONO_SHIFT]
    };

    function attachRemap(field, lang) {
        if (lang === "la" || !REMAP[lang]) {
            return { destroy: function () {} };
        }
        var base = REMAP[lang][0];
        var shift = REMAP[lang][1];
        function onKeyDown(e) {
            if (e.ctrlKey || e.metaKey || e.altKey) return;
            if (!e.key || e.key.length !== 1) return;
            var key = e.key.toLowerCase();
            var mapped = e.shiftKey ? (shift[key] || null) : null;
            if (mapped == null) mapped = base[key] || null;
            if (mapped == null) return;
            e.preventDefault();
            insertAtCaret(field, mapped);
            field.dispatchEvent(new Event("input", { bubbles: true }));
        }
        field.addEventListener("keydown", onKeyDown);
        return {
            destroy: function () { field.removeEventListener("keydown", onKeyDown); }
        };
    }

    /* ---------- on-screen keyboard panel -------------------------- */

    function makeKey(doc, label, value, field, opts) {
        var b = doc.createElement("button");
        b.type = "button";
        b.className = "kb-key";
        b.setAttribute("aria-label", "Type " + value);
        var main = doc.createElement("span");
        main.className = "kb-char";
        main.textContent = value;
        b.appendChild(main);
        if (label && label !== value) {
            var sub = doc.createElement("span");
            sub.className = "kb-label";
            sub.textContent = label;
            b.appendChild(sub);
        }
        b.addEventListener("mousedown", function (e) { e.preventDefault(); });
        b.addEventListener("click", function () {
            insertAtCaret(field, value);
            field.dispatchEvent(new Event("input", { bubbles: true }));
            if (opts && opts.onKey) opts.onKey(value);
        });
        return b;
    }

    function renderKeyboard(container, field, opts) {
        opts = opts || {};
        var lang = opts.lang || "hi";
        var doc = container.ownerDocument;
        container.innerHTML = "";
        container.className = "kb-panel";
        container.setAttribute("dir", lang === "ar" ? "rtl" : "ltr");

        var TAB_DEFS = {
            hi: [["inscript", "InScript"], ["alpha", "Alphabet (वर्णमाला)"], ["phonetic", "Phonetic: type namaste"]],
            ar: [["ar101", "Arabic 101"], ["phonetic", "Phonetic: type salam"]],
            el: [["greek", "Greek keyboard"], ["alpha", "Alphabet (αλφάβητο)"]],
            grc: [["greek", "Polytonic keyboard"], ["alpha", "Alphabet & marks"]],
            la: [["latin", "Latin — macrons"]]
        };
        var tabDefs = TAB_DEFS[lang] || TAB_DEFS.ar;
        var state = { shift: false, tab: tabDefs[0][0] };

        var tabs = doc.createElement("div");
        tabs.className = "kb-tabs";
        var tabBtns = {};
        tabDefs.forEach(function (def) {
            var b = doc.createElement("button");
            b.type = "button";
            b.className = "kb-tab";
            b.textContent = def[1];
            b.setAttribute("aria-pressed", def[0] === state.tab ? "true" : "false");
            b.addEventListener("click", function () {
                state.tab = def[0];
                Object.keys(tabBtns).forEach(function (k) {
                    tabBtns[k].setAttribute("aria-pressed", k === state.tab ? "true" : "false");
                    tabBtns[k].classList.toggle("active", k === state.tab);
                });
                renderRows();
                if (opts.onTab) opts.onTab(state.tab);
            });
            tabBtns[def[0]] = b;
            tabs.appendChild(b);
        });

        /* Latin needs no remap — its letters are already on the keys. */
        if (lang !== "la") {
            var remapLabel = doc.createElement("label");
            remapLabel.className = "kb-remap";
            var remapBox = doc.createElement("input");
            remapBox.type = "checkbox";
            remapLabel.appendChild(remapBox);
            remapLabel.appendChild(doc.createTextNode(
                lang === "hi" ? " Use my physical keyboard as InScript"
                : lang === "ar" ? " Use my physical keyboard as Arabic 101"
                : " Use my physical keyboard as Greek"));
            remapBox.addEventListener("change", function () {
                if (opts.onRemap) opts.onRemap(remapBox.checked);
            });
            tabs.appendChild(remapLabel);
        }
        container.appendChild(tabs);

        var rowsEl = doc.createElement("div");
        rowsEl.className = "kb-rows";
        container.appendChild(rowsEl);

        var note = doc.createElement("div");
        note.className = "kb-note";
        container.appendChild(note);

        function addRow(keys) {
            var row = doc.createElement("div");
            row.className = "kb-row";
            keys.forEach(function (k) { row.appendChild(k); });
            rowsEl.appendChild(row);
        }

        function shiftBtn() {
            var b = doc.createElement("button");
            b.type = "button";
            b.className = "kb-key kb-shift";
            b.textContent = "⇧ Shift";
            b.setAttribute("aria-pressed", state.shift ? "true" : "false");
            b.addEventListener("click", function () {
                state.shift = !state.shift;
                b.setAttribute("aria-pressed", state.shift ? "true" : "false");
                b.classList.toggle("active", state.shift);
                renderRows();
            });
            return b;
        }

        function backBtn() {
            var b = doc.createElement("button");
            b.type = "button";
            b.className = "kb-key kb-back";
            b.textContent = "⌫";
            b.setAttribute("aria-label", "Delete last character");
            b.addEventListener("mousedown", function (e) { e.preventDefault(); });
            b.addEventListener("click", function () {
                deleteBeforeCaret(field);
                field.dispatchEvent(new Event("input", { bubbles: true }));
            });
            return b;
        }

        function spaceBtn() {
            var b = doc.createElement("button");
            b.type = "button";
            b.className = "kb-key kb-space";
            b.textContent = lang === "hi" ? "Space" : "مسافة";
            b.setAttribute("aria-label", "Space");
            b.addEventListener("mousedown", function (e) { e.preventDefault(); });
            b.addEventListener("click", function () {
                insertAtCaret(field, " ");
                field.dispatchEvent(new Event("input", { bubbles: true }));
            });
            return b;
        }

        function layoutKeys(map, shiftMap) {
            var rows = [];
            QWERTY_ROWS.forEach(function (rowKeys) {
                var row = [];
                rowKeys.forEach(function (k) {
                    var ch = state.shift ? (shiftMap[k] || map[k]) : map[k];
                    if (ch === undefined) return; /* unmapped key: skip it */
                    row.push(makeKey(doc, k, ch, field));
                });
                rows.push(row);
            });
            return rows;
        }

        function marksRow() {
            var marks = lang === "el" ? EL_MARKS : GRC_MARKS;
            return marks.map(function (m) { return makeKey(doc, m[1], m[0], field); });
        }

        function renderRows() {
            rowsEl.innerHTML = "";
            if (state.tab === "phonetic") {
                note.textContent = lang === "hi"
                    ? "Phonetic typing (ITRANS): type Latin letters and they turn into Devanagari as you type — namaste → नमस्ते, dhanyavaad → धन्यवाद. Approximate: a word-final 'a' is silent, and long vowels must be marked (dillii → दिल्ली, not dilli; shukriyaa → शुक्रिया). Some spellings (hindi → हिन्दी) are fixed automatically. The field stays editable — fix anything with the keyboard above."
                    : "Phonetic typing (Arabizi): type Latin letters and digits and they turn into Arabic as you type — salaam → سلام, 7abiibii → حبيبي. Short vowels between consonants are usually unwritten in Arabic, so a single 'a' there disappears — double it (aa = ā, ii = ī, uu = ū) for a long vowel, and use 7 for ح, 3 for ع. A final ة or tanwin cannot be told from the letters alone, so the field stays editable — fix anything with the keyboard above.";
                var hint = doc.createElement("div");
                hint.className = "kb-phonetic-hint";
                hint.textContent = lang === "hi"
                    ? "Try: namaste · dhanyavaad · kitaab · aap kaise hain · shukriyaa"
                    : "Try: salaam · mar7aba · 3arabi · kitaab · kayf 7aalak";
                rowsEl.appendChild(hint);
                return;
            }
            note.textContent = "";
            if (lang === "grc") note.textContent = "Polytonic Greek: type the letter first, then the breathing mark, then the accent — the marks combine with the letter that came before. The marks row below is the precise route.";
            else if (lang === "el") note.textContent = "Monotonic Greek: the tonos vowels (ά έ ή ί ό ύ ώ) are single keys. Final sigma ς is its own key — σ never ends a word.";
            if (lang === "la") {
                note.textContent = "Latin uses the Latin alphabet — type normally, and tap a macron key for a long vowel (ā ē ī ō ū). Macrons mark vowel length; they are not separate letters.";
                [["q", "w", "e", "r", "t", "y", "u", "i", "o", "p"],
                 ["a", "s", "d", "f", "g", "h", "j", "k", "l"],
                 ["z", "x", "c", "v", "b", "n", "m"]].forEach(function (rowChars) {
                    addRow(rowChars.map(function (ch) { return makeKey(doc, "", ch, field); }));
                });
                addRow(LA_MACRONS.map(function (ch) { return makeKey(doc, "long vowel", ch, field); }));
                addRow([backBtn(), spaceBtn()]);
                return;
            }
            if ((lang === "el" || lang === "grc") && state.tab === "alpha") {
                (lang === "el" ? EL_ALPHA_ROWS : GRC_ALPHA_ROWS).forEach(function (rowChars) {
                    addRow(rowChars.map(function (ch) { return makeKey(doc, "", ch, field); }));
                });
                addRow(marksRow());
                addRow([backBtn(), spaceBtn()]);
                return;
            }
            if (lang === "hi" && state.tab === "alpha") {
                HI_ALPHA_ROWS.forEach(function (rowChars) {
                    var row = rowChars.map(function (ch) { return makeKey(doc, "", ch, field); });
                    addRow(row);
                });
                var util = [makeKey(doc, "danda", "।", field), makeKey(doc, "space", " ", field)];
                util[1].className += " kb-space";
                addRow([backBtn()].concat(util));
                return;
            }
            var map = lang === "hi" ? HI_INSCRIPT : lang === "ar" ? AR101 : EL_MONO;
            var shiftMap = lang === "hi" ? HI_INSCRIPT_SHIFT : lang === "ar" ? AR101_SHIFT : EL_MONO_SHIFT;
            var rows = layoutKeys(map, shiftMap);
            rows.forEach(function (row, idx) {
                if (idx === 0) row.push(shiftBtn());
                addRow(row);
            });
            addRow([backBtn(), spaceBtn()]);
            if (lang === "ar") {
                var marks = AR_MARKS.map(function (m) {
                    return makeKey(doc, m[1], m[0], field);
                });
                addRow(marks);
            } else if (lang === "el" || lang === "grc") {
                addRow(marksRow());
            } else {
                var signs = ["्", "ं", "ँ", "ः", "़", "।", "क्ष", "त्र", "ज्ञ", "श्र"]
                    .map(function (ch) { return makeKey(doc, "", ch, field); });
                addRow(signs);
            }
        }

        renderRows();
        return {
            setTab: function (tab) {
                if (tabBtns[tab]) tabBtns[tab].click();
            },
            destroy: function () { container.innerHTML = ""; }
        };
    }

    var api = {
        HI_INSCRIPT: HI_INSCRIPT,
        HI_INSCRIPT_SHIFT: HI_INSCRIPT_SHIFT,
        AR101: AR101,
        AR101_SHIFT: AR101_SHIFT,
        HI_ALPHA_ROWS: HI_ALPHA_ROWS,
        AR_MARKS: AR_MARKS,
        EL_MONO: EL_MONO,
        EL_MONO_SHIFT: EL_MONO_SHIFT,
        EL_ALPHA_ROWS: EL_ALPHA_ROWS,
        GRC_ALPHA_ROWS: GRC_ALPHA_ROWS,
        EL_MARKS: EL_MARKS,
        GRC_MARKS: GRC_MARKS,
        LA_MACRONS: LA_MACRONS,
        insertAtCaret: insertAtCaret,
        deleteBeforeCaret: deleteBeforeCaret,
        itransConvert: itransConvert,
        arabiziConvert: arabiziConvert,
        phoneticConvert: phoneticConvert,
        attachPhonetic: attachPhonetic,
        attachRemap: attachRemap,
        renderKeyboard: renderKeyboard
    };

    if (typeof window !== "undefined") window.LibrethKB = api;
    if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
