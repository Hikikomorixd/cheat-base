import { cheatBase } from '..';
import { pickCtorByToString } from '../../shared/runtime';

// 2026-11-28: на window в новом билде есть ДВА разных класса SendMessage
// (SendMessage и SendMessage_0). Правильный для чата определяется по
// сигнатуре toString: "SendMessage(message=..., teamOnly=...)".
// Компонент BattleChatHudComponent из 2025 в новом билде не найден —
// isInputActive возвращает false (клавиатура не блокируется).

let cachedSendCtor = null;
let sendCtorSearched = false;

const getSendCtor = () => {
    if (cachedSendCtor) {
        return cachedSendCtor;
    }
    if (sendCtorSearched) {
        return null;
    }
    sendCtorSearched = true;

    cachedSendCtor =
        pickCtorByToString(
            [window.SendMessage, window.SendMessage_0],
            ['cheat-base', false],
            'SendMessage(message='
        ) || null;

    return cachedSendCtor;
};

class BattleChat {
    isInputActive = () => false;

    sendMessage = (message, teamMessage = false) => {
        const Ctor = getSendCtor();

        if (!Ctor) {
            console.warn('[cheat-base] SendMessage не найден');
            return;
        }

        try {
            cheatBase.dispatch(new Ctor(message, teamMessage));
        } catch (error) {
            console.warn('[cheat-base] battleChat failed:', error?.message);
        }
    };
}

export const battleChat = new BattleChat();
