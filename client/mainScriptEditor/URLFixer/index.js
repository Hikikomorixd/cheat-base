import { modifications } from '..';

// сори за ебланство но import вызывается раньше чем export))
requestAnimationFrame(() => {
    // 2026-11-28: именованная функция (не стрелочная) — иначе .name read-only в strict-режиме
    function URLFixer(code) {
        code = code.replaceAll('"/play/"', `"${window.proxy}${location.source}/"`);
        code = code.replaceAll(
            '"/browser-public/"',
            `"${window.proxy}${location.source.replace('index.html', '')}"`
        );

        // 2026-11-28: УБРАНО: code.replaceAll('new Image;', 'new Image;e.crossOrigin = "";')
        // В билде main.65064b57.js это единственное `new Image;` — в загрузчике
        // текстур b$(): `var e,u,s,o,_=...,a=new Image;return a.crossOrigin="anonymous",...`
        // В момент `new Image` переменная `e` ещё НЕ задана (присваивается позже,
        // в a.onload=(e=n,...)), т.е. `e.crossOrigin=""` — гарантированный
        // TypeError: Cannot set properties of undefined. Это роняет ЕДИНСТВЕННЫЙ
        // загрузчик текстур → SDF-атлас шрифтов не грузится → краш
        // "Key img_SDF_atlas_en_ru_es_fr_de_pl_pt not found in map" (доказано:
        // run только с URLFixer крашится, без него бой заходит).
        // crossOrigin="anonymous" игра уже ставит сама, прокси cors-anywhere
        // добавляет ACAO — hack не нужен.
        return code;
    }
    modifications.push(URLFixer);
});
