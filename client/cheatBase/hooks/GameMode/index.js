import { cheatBase } from '../..';

// 2026-11-28: в новом билде GameMode — НЕ класс, а именованная сущность мира:
// world.yz4(name). Regex-хук 2025 (GameMode.prototype.initComponent) здесь
// не живёт. Держим поллинг: как только мир есть — снимаем GameMode/HUD по
// именам. Всё обёрнуто в try/catch (правило хрупкости: пропустить, не ронять).

let timer = null;

export default () => {
    if (timer) {
        return;
    }

    const tryCapture = () => {
        const world = cheatBase.battleClasses.world;

        if (!world || typeof world.yz4 !== 'function') {
            return;
        }

        try {
            if (!cheatBase.battleClasses.gameMode) {
                const gameMode = world.yz4('GameMode');
                if (gameMode) {
                    cheatBase.battleClasses.gameMode = gameMode;
                    cheatBase.battleClasses.game = gameMode;
                }
            }
        } catch (error) {
            // мир ещё инициализируется — повторим на следующем тике;
        }

        try {
            if (!cheatBase.battleClasses.hud) {
                const hud = world.yz4('HUD');
                if (hud) {
                    cheatBase.battleClasses.hud = hud;
                }
            }
        } catch (error) {
            // см. выше;
        }
    };

    tryCapture();
    timer = setInterval(tryCapture, 800);
};
