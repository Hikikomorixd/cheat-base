// ==UserScript==
// @name        Your script
// @match       https://cheat-base.vercel.app/main*
// @match       https://cheat-base.vercel.app/public-deploy*
// @grant       none
// @run-at      document-start
// ==/UserScript==

// 2026-11-28: нейтральное имя события (stealth); глобальный объект — window.cb / window.cheatBase
addEventListener('cb-init-done', cheatBase => {
    console.log(window.cb);
});
