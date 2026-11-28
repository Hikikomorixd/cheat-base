import { cheatBase } from '../';
import { makeEnum } from '../../shared/runtime';

// 2026-11-28: экшен в новом билде — OpenContainer(amount, KeyTypeEnum).
// KeyTypeEnum: STANDARD=0, RARE=1, EPIC=2, LEGENDARY=3 (valuesOf в бандле).
// Экземпляр enum создаём через makeEnum (enum-классы не на window,
// игра читает ordinal, не идентичность класса).

const KEY_ORDINALS = { STANDARD: 0, RARE: 1, EPIC: 2, LEGENDARY: 3 };

class Containers {
    /**
     * @param {number} count
     * @param {'STANDARD' | 'RARE' | 'EPIC' | 'LEGENDARY'} type
     */
    openContainer = (count = 50, type = 'EPIC') => {
        const Ctor = window.OpenContainer;

        if (typeof Ctor !== 'function') {
            console.warn('[cheat-base] OpenContainer пока недоступен');
            return;
        }

        if (count > 50) {
            count = 50;
        } else if (count < 1) {
            count = 1;
        }

        const ordinal = KEY_ORDINALS[String(type).toUpperCase()] ?? 2;

        try {
            cheatBase.dispatch(new Ctor(count, makeEnum('', ordinal)));
        } catch (error) {
            console.warn('[cheat-base] containers failed:', error?.message);
        }
    };
}

export const containers = new Containers();
