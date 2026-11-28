window.classes = [];

// 2026-11-28: класс мог восстановиться по имени только сейчас (поздняя
// регистрация в Kotlin/JS-билде) — даём cheatBase шанс повесить его хуки.
const retryHooks = () => {
    if (typeof window.__cbRetryHooks === 'function') {
        window.__cbRetryHooks();
    }
};

export default (constructor, name) => {
    if (!name) {
        return;
    }

    classes.push(name);
    // 2026-11-28: в Kotlin/JS-билде $metadata$ может отсутствовать — не роняем хук.
    if (constructor.$metadata$) {
        constructor.$metadata$.simpleName = name;
    }

    if (!window[name]) {
        window[name] = constructor;
        retryHooks();
        return;
    }

    if (window[name] && window[name] === constructor) {
        return;
    }

    if (window[name] && window[name] !== constructor) {
        for (let i = 0; ; i++) {
            const nameWithIndex = `${name}_${i}`;
            if (
                window[nameWithIndex] &&
                window[nameWithIndex] === constructor
            ) {
                return;
            }

            if (!window[nameWithIndex]) {
                window[nameWithIndex] = constructor;
                retryHooks();
                return;
            }
        }
    }
};