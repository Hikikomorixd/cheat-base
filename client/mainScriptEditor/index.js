export const modifications = [];

import './entranceHashKeyFixer';
import './setMetadataHook';
import './crashMapFixer';
import './URLFixer';
import './getExports';
import './packetAccumulation';

export const editScript = code => {
    // 2026-11-28: диагностический флаг — window.__cbNoEdit (из ?noedit=1 или
    // ?noedit=имя1,имя2) — полностью/селективно отключает правки main.js.
    const flag = window.__cbNoEdit;
    if (flag) {
        if (flag === '1') {
            return code;
        }
        const off = new Set(flag.split(',').map(s => s.trim()).filter(Boolean));
        for (const callback of modifications) {
            if (!off.has(String(callback.name || ''))) {
                code = callback(code);
            }
        }
        return code;
    }
    for (const callback of modifications) {
        code = callback(code);
    }
    // 2026-11-28: `window.script = code` УБРАНО (было в обоих ветках).
    // Это была единственная разница между рабочим запуском (noedit=1, бой
    // заходил) и крашем "img_SDF_atlas_... not found in map" при любой правке,
    // даже no-op. В бандле игры window.script не читается нигде (проверено: 0
    // обращений), а удержание 10МБ строки в window ломало загрузку SDF-атласа.
    return code;
};
