/* ============================================================
   LIBRETH ARCHIVE :: LANGUAGES DIVISION — ARABIC
   Browser text-to-speech for lesson pages.
   No external audio files are used. Every listen button
   carries a data-say attribute with the Arabic text to
   speak; the browser's speechSynthesis speaks it with an
   Arabic (ar-SA) voice at rate 0.85 when one is installed.
   If no Arabic voice is available, the page shows a plain
   note saying the browser needs an Arabic voice installed.
   Recorded audio is a later upgrade, not a dependency.
   ============================================================ */
(function () {
    'use strict';

    var LANG = 'ar-SA';
    var RATE = 0.85;

    function arabicVoice() {
        if (!('speechSynthesis' in window)) { return null; }
        var voices = window.speechSynthesis.getVoices();
        var i;
        for (i = 0; i < voices.length; i++) {
            if (voices[i].lang && voices[i].lang.toLowerCase().indexOf('ar') === 0) {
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
        if (!arabicVoice()) {
            notes.forEach(function (n) {
                n.textContent = 'NOTE: NO ARABIC VOICE FOUND ON THIS DEVICE — INSTALL AN ARABIC (ar-SA) VOICE IN YOUR BROWSER OR SYSTEM SETTINGS TO HEAR THE LISTEN BUTTONS. THE TEXT AND TRANSLITERATION STILL WORK WITHOUT IT.';
            });
        }
    }

    function speak(text, btn) {
        if (!('speechSynthesis' in window)) { return; }
        window.speechSynthesis.cancel();
        var u = new SpeechSynthesisUtterance(text);
        u.lang = LANG;
        u.rate = RATE;
        var v = arabicVoice();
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
