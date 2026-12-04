/* ============================================================
   LIBRETH ARCHIVE :: LANGUAGES DIVISION — ANCIENT GREEK
   Browser text-to-speech for lesson pages.
   No external audio files are used. Every listen button
   carries a data-say attribute with the Ancient Greek text
   to speak.
   THERE IS NO TEXT-TO-SPEECH VOICE FOR ANCIENT GREEK. The
   listen buttons therefore use a Modern Greek (el) voice as
   an APPROXIMATION, and the page says so wherever the note
   appears — modern TTS is never presented as authentic
   ancient pronunciation. The pronunciation standard taught
   in this course is the reconstructed ancient one (see
   Foundation 6). Recorded audio is a later upgrade, not a
   dependency.
   ============================================================ */
(function () {
    'use strict';

    var LANG = 'el';
    var RATE = 0.85;

    var APPROX_NOTE = 'NOTE: THERE IS NO TEXT-TO-SPEECH VOICE FOR ANCIENT GREEK. THE LISTEN BUTTONS USE A MODERN GREEK (el) VOICE AS AN APPROXIMATION — THE PRONUNCIATION TAUGHT IN THIS COURSE IS THE RECONSTRUCTED ANCIENT STANDARD (SEE FOUNDATION 6), NOT THE MODERN ONE.';

    function greekVoice() {
        if (!('speechSynthesis' in window)) { return null; }
        var voices = window.speechSynthesis.getVoices();
        var i;
        for (i = 0; i < voices.length; i++) {
            if (voices[i].lang && voices[i].lang.toLowerCase().indexOf('el') === 0) {
                return voices[i];
            }
        }
        return null;
    }

    function showNote() {
        var notes = document.querySelectorAll('.tts-note');
        if (!('speechSynthesis' in window)) {
            notes.forEach(function (n) {
                n.textContent = 'NOTE: THIS BROWSER DOES NOT SUPPORT SPEECH — TRY CHROME OR EDGE FOR THE LISTEN BUTTONS.';
            });
            return;
        }
        if (!greekVoice()) {
            notes.forEach(function (n) {
                n.textContent = 'NOTE: NO GREEK VOICE FOUND ON THIS DEVICE — INSTALL A GREEK (el) VOICE IN YOUR BROWSER OR SYSTEM SETTINGS TO HEAR THE LISTEN BUTTONS. ANY GREEK VOICE IS MODERN GREEK PRONUNCIATION, USED HERE ONLY AS AN APPROXIMATION OF THE ANCIENT STANDARD (SEE FOUNDATION 6). THE TEXT STILL WORKS WITHOUT IT.';
            });
            return;
        }
        notes.forEach(function (n) {
            n.textContent = APPROX_NOTE;
        });
    }

    function speak(text, btn) {
        if (!('speechSynthesis' in window)) { return; }
        window.speechSynthesis.cancel();
        var u = new SpeechSynthesisUtterance(text);
        u.lang = LANG;
        u.rate = RATE;
        var v = greekVoice();
        if (v) { u.voice = v; }
        u.onend = function () { if (btn) { btn.classList.remove('speaking'); } };
        u.onerror = function () { if (btn) { btn.classList.remove('speaking'); } };
        if (btn) { btn.classList.add('speaking'); }
        window.speechSynthesis.speak(u);
    }

    document.addEventListener('DOMContentLoaded', function () {
        showNote();
        if ('speechSynthesis' in window) {
            window.speechSynthesis.onvoiceschanged = showNote;
        }
        var btns = document.querySelectorAll('.tts-btn[data-say]');
        btns.forEach(function (btn) {
            btn.addEventListener('click', function () {
                speak(btn.getAttribute('data-say'), btn);
            });
        });
        var stop = document.querySelectorAll('.tts-stop');
        stop.forEach(function (b) {
            b.addEventListener('click', function () {
                if ('speechSynthesis' in window) { window.speechSynthesis.cancel(); }
                document.querySelectorAll('.tts-btn.speaking').forEach(function (x) {
                    x.classList.remove('speaking');
                });
            });
        });
    });
})();
