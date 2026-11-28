import { cheatBase } from '..';
import { makeEnum, safeLong } from '../../shared/runtime';

// 2026-11-28: в новом билде экшен называется DoAddTextMessage(type, hideTimeMs, text).
// Класс enum типов сообщения НЕ на window, но игра читает только ordinal
// (switch(t.k3_1) в рендерере). Ordinal'ы enum'а 2026 (класс XE в бандле):
//   NEGATIVE=0, POSITIVE=1, ORANGE=2, YELLOW=3, RED=4, BLUE=5, WHITE=6.
// ВНИМАНИЕ: в 2025 RED был 0 — не перепутать.

const sendMessage = (ordinal, text, lifeTimeMs) => {
    const Ctor = window.DoAddTextMessage;

    if (typeof Ctor !== 'function') {
        console.warn('[cheat-base] DoAddTextMessage пока недоступен');
        return;
    }

    const hideTimeMs = safeLong(lifeTimeMs);
    if (!hideTimeMs) {
        console.warn('[cheat-base] Long недоступен, textMessage пропущен');
        return;
    }

    try {
        cheatBase.dispatch(new Ctor(makeEnum('', ordinal), hideTimeMs, text));
    } catch (error) {
        console.warn('[cheat-base] textMessages failed:', error?.message);
    }
};

class TextMessages {
    white = (text, lifeTimeMs = 1000) => sendMessage(6, text, lifeTimeMs);

    orange = (text, lifeTimeMs = 1000) => sendMessage(2, text, lifeTimeMs);

    red = (text, lifeTimeMs = 1000) => sendMessage(4, text, lifeTimeMs);

    blue = (text, lifeTimeMs = 1000) => sendMessage(5, text, lifeTimeMs);
}

export const textMessages = new TextMessages();
