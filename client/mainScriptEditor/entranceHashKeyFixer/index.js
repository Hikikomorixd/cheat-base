import { modifications } from '..';

// сори за ебланство но import вызывается раньше чем export))
requestAnimationFrame(() => {
    // 2026-11-28: именованная функция (не стрелочная) — иначе .name read-only в strict-режиме
    function entranceHashKeyFixer(code) {
        return code.replaceAll(
            '"entrance_hash_key"',
            `"${location.pathname}_entrance_hash_key"`
        );
    }
    modifications.push(entranceHashKeyFixer);
});
