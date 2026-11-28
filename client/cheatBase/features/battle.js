import { cheatBase } from '..';
import { toLong } from '../../shared/utils';
import { makeEnum } from '../../shared/runtime';

// 2026-11-28: экшены ActivateBattle / ExitFromBattle / Fight на window есть.
// BattleTeam — enum; ordinal'ы в новом билде (класс Ar в бандле):
//   TEAM_A=0, TEAM_B=1, NONE=2 — совпадают с 2025.
// Если BattleTeam не enum-конструктор (2 аргумента) — используем makeEnum.

const TEAM_ORDINALS = { TEAM_A: 0, TEAM_B: 1, NONE: 2 };

const makeTeam = battleTeam => {
    const Ctor = window.BattleTeam;

    if (typeof Ctor === 'function' && Ctor.length === 2) {
        try {
            return new Ctor('', TEAM_ORDINALS[battleTeam] ?? 0);
        } catch (e) {
            // не подошёл — makeEnum ниже;
        }
    }

    return makeEnum('', TEAM_ORDINALS[battleTeam] ?? 0);
};

class Battle {
    activateBattle = id => {
        const Ctor = window.ActivateBattle;
        if (typeof Ctor !== 'function') {
            console.warn('[cheat-base] ActivateBattle пока недоступен');
            return;
        }

        try {
            return cheatBase.dispatch(new Ctor(toLong(id)));
        } catch (error) {
            console.warn('[cheat-base] activateBattle failed:', error?.message);
        }
    };

    activateBattleAtLink = link =>
        this.activateBattle(BigInt(`0x${link.split('=').at(-1)}`).toString());

    exitFromBattle = () => {
        const Ctor = window.ExitFromBattle;
        if (typeof Ctor !== 'function') {
            console.warn('[cheat-base] ExitFromBattle пока недоступен');
            return;
        }

        try {
            return cheatBase.dispatch(new Ctor(false));
        } catch (error) {
            console.warn('[cheat-base] exitFromBattle failed:', error?.message);
        }
    };

    fight = (id, battleTeam) => {
        const Ctor = window.Fight;
        if (typeof Ctor !== 'function') {
            console.warn('[cheat-base] Fight пока недоступен');
            return;
        }

        if (id.includes('#/battle='))
            id = BigInt(`0x${id.split('=').at(-1)}`).toString();

        switch (battleTeam) {
            case 'TEAM_A':
                battleTeam = 0;
                break;
            case 'TEAM_B':
                battleTeam = 1;
                break;
            case 'NONE':
                battleTeam = 2;
                break;
        }

        try {
            cheatBase.dispatch(new Ctor(toLong(id), makeTeam(battleTeam)));
        } catch (error) {
            console.warn('[cheat-base] fight failed:', error?.message);
        }
    };
}

export const battle = new Battle();
