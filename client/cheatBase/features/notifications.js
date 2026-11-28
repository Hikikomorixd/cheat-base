import { cheatBase } from '..';
import { makeEnum, safeLong, toArrayList } from '../../shared/runtime';

// 2026-11-28: в новом билде:
//   - экшен: AddNotification(notificationItem)  (класс IJ, один аргумент);
//   - item:  окно Notification_0 — класс игры «Notification» конфликтует с
//     нативным Notification браузера, поэтому на window он как Notification_0.
//     Конструктор базовый — 8 аргументов:
//       (textLines, timeInMs, type1, type2, yesListener, closeListener, type3, title);
//     производный — 11 (три дополнительных nullable поля в начале).
//     Определяем по Ctor.length.
//   - enum типов (класс EJ в бандле): ALERT=0, WARNING=1, INFO=2.

const notify = (ordinal, textLines, buttonYesListener, buttonCloseListener, timeInMs, title) => {
    const Item = window.Notification_0;
    const Action = window.AddNotification;

    if (typeof Item !== 'function' || typeof Action !== 'function') {
        console.warn('[cheat-base] Notification_0/AddNotification пока недоступны');
        return;
    }

    const time = safeLong(timeInMs);
    if (!time) {
        console.warn('[cheat-base] Long недоступен, notification пропущена');
        return;
    }

    const lines = toArrayList(textLines);
    const type = makeEnum('', ordinal);

    let item;
    try {
        item =
            Item.length >= 11
                ? new Item(null, null, false, lines, time, type, type, buttonYesListener, buttonCloseListener, type, title)
                : new Item(lines, time, type, type, buttonYesListener, buttonCloseListener, type, title);
    } catch (error) {
        console.warn('[cheat-base] notification item failed:', error?.message);
        return;
    }

    try {
        // AddNotification — экшен с одним аргументом (item).
        if (Action.length === 1) {
            cheatBase.dispatch(new Action(item));
        } else {
            cheatBase.dispatch(item);
        }
    } catch (error) {
        console.warn('[cheat-base] notifications failed:', error?.message);
    }
};

class Notifications {
    alert = (
        textLines,
        buttonYesListener = null,
        buttonCloseListener = null,
        timeInMs = 10000,
        title = null
    ) => notify(0, textLines, buttonYesListener, buttonCloseListener, timeInMs, title);

    warning = (
        textLines,
        buttonYesListener = null,
        buttonCloseListener = null,
        timeInMs = 10000,
        title = null
    ) => notify(1, textLines, buttonYesListener, buttonCloseListener, timeInMs, title);

    info = (
        textLines,
        buttonYesListener = null,
        buttonCloseListener = null,
        timeInMs = 10000,
        title = null
    ) => notify(2, textLines, buttonYesListener, buttonCloseListener, timeInMs, title);
}

export const notifications = new Notifications();
