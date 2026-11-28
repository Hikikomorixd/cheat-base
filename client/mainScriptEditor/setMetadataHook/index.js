import { modifications } from '..';
import restoreNameViaRegex from './restoreNameViaRegex';
import putConstructorInWindow from './putConstructorInWindow';
import explodeToString from './explodeToString';
import restoreModels from './restoreModels';
import restoreNamesViaExports from './restoreNamesViaExports';
import restoreNamesViaNew from './restoreNamesViaNew';
import restoreNamesViaToString from './restoreNamesViaToString';
import defineHelpers from './defineHelpers';
import { cheatBase } from '../../cheatBase';

// 2026-11-28: собираем ВСЕ зарегистрированные классы (name, ctor) — нужно для
// restoreNamesViaToString (имена игровых классов в 2026-билде не приходят в
// setMetadata, но есть в строках toString/ошибок их методов).
// 2026-11-29 (stealth): non-enumerable global
if (!window.__cbClasses) Object.defineProperty(window, '__cbClasses', { value: [], enumerable: false, writable: true, configurable: true });

export const lastSimpleName = 'StartScreenComponentStyle';

window.setMetadata = (...args) => {
    let constructor = args[0];
    let name = args[1];
    // 2026-11-27: в новом билде игры (Kotlin/JS stdlib) хук висит на функции с
    // раскладкой (type, name, constructor, ...), т.е. ПЕРВЫЙ аргумент — строка
    // ("object"/"interface"), а конструктор — второй/третий. Старый билд был
    // (constructor, name, ...). Ищем конструктор среди аргументов, чтобы
    // сработать и там, и там.
    if (typeof constructor !== 'function') {
        constructor = args.find(a => typeof a === 'function');
        // имя — первая строка после типа (args[0] == "object"/"interface")
        name = args.slice(1).find(a => typeof a === 'string');
    }
    if (!constructor) {
        return;
    }

    requestAnimationFrame(() => {
        const prototype = constructor.prototype;
        // 2026-11-28: ВСЕ классы (включая неименованные) попадают в __cbClasses —
        // restoreNamesViaToString находит имена по строкам toString методов.
        window.__cbClasses.push({ name: name || null, ctor: constructor });

        // 2026-11-28: часть классов (GameMode, WeaponTrigger, модели боя и т.п.)
        // регистрируется ПОЗЖЕ первого скана (при входе в бой и т.д.). Если init
        // уже прошёл, а классы ещё приходят — дебаунсом пересканируем имена и
        // повторяем отложенные хуки cheatBase.
        if (window.__cbInitialized && window.__cbClasses.length - (window.__cbScanned || 0) >= 5) {
            if (!window.__cbScanTimer) {
                Object.defineProperty(window, '__cbScanTimer', { value: setTimeout(() => {
                    Object.defineProperty(window, '__cbScanTimer', { value: 0, enumerable: false, writable: true, configurable: true });
                    Object.defineProperty(window, '__cbScanned', { value: window.__cbClasses.length, enumerable: false, writable: true, configurable: true });
                    try {
                        restoreNamesViaToString();
                    } catch (error) {
                        console.warn('[cheat-base] rescan failed:', error && error.message);
                    }
                }, 2000), enumerable: false, writable: true, configurable: true });
            }
        }

        name = explodeToString(name, prototype);

        if (!name && !(name = restoreNameViaRegex(constructor))) {
            return;
        }

        if (name === 'WebSocketConnection') {
            const byteBufferWrapperClearFunc = Object.entries(
                ByteBufferWrapper.prototype
            ).find(e => e[1].toString().match(/function\(\){this\.\w+=0/));

            constructor.prototype.getOutputBuffer = function () {
                if (!this.outputBuffer) {
                    this.outputBuffer = allocateByteBuffer(1280000);
                }

                return this.outputBuffer;
            };

            constructor.prototype.clearOutputBuffer = function () {
                if (!this.outputBuffer) {
                    return;
                }

                byteBufferWrapperClearFunc[1].call(this.outputBuffer);
            };
        }

        if (name === lastSimpleName) {
            restoreNamesViaNew();
            //restoreNamesViaExports();
            restoreNamesViaToString();
            // 2026-11-28: часть классов регистрируется позже — повторяем скан
            // (идемпотентно: заполняет только отсутствующие имена).
            setTimeout(restoreNamesViaToString, 3000);
            setTimeout(() => {
                restoreNamesViaToString();
                Object.defineProperty(window, '__cbScanned', { value: window.__cbClasses.length, enumerable: false, writable: true, configurable: true });
                Object.defineProperty(window, '__cbInitialized', { value: true, enumerable: false, writable: true, configurable: true });
            }, 10000);
            try {
                cheatBase.init();
            } catch (error) {
                console.error('[cheat-base] init failed:', error);
            }
        }

        restoreModels(constructor, name);
        putConstructorInWindow(constructor, name);
        defineHelpers(prototype);
    });
};

// сори за ебланство но import вызывается раньше чем export))
requestAnimationFrame(() => {
    // 2026-11-28: именованная функция (не стрелочная) — иначе .name read-only в strict-режиме
    function setMetadataHook(code) {
        return code.replaceAll(
            /(?<begin>function \w+\(\w,\w,\w,\w,\w,\w,\w,\w(?:,\w)?\)\{)(?<end>null!=\w&&\(\w\.prototype=Object\.create\(\w\.prototype\))/g,
            `$<begin>window.setMetadata.apply(null, arguments);$<end>`
        );
    }
    modifications.push(setMetadataHook);
});
