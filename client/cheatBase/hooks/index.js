import {
    defineProperties,
    prototypeHook,
    find,
    createProperty
} from '../../shared/utils.js';
import battleEntityHooks from './BattleEntity';
import shopHooks from './Shop';
import worldHooks from './World';
import gameModeHooks from './GameMode';
import localTankStateServerSenderComponentHooks from './LocalTankStateServerSenderComponent';
import inventoryModelHooks from './InventoryModel';
import tankSpawnerModelHooks from './TankSpawnerModel';
import defineTankState from './defineTankState';
import { cheatBase } from '../index.js';

// 2026-11-28: в новом Kotlin/JS-билде игры часть классов (GameMode,
// WeaponTrigger, InventoryModel, ...) регистрируется ПОСЛЕ init (в бою, в
// магазине). Поэтому каждый хук висит в реестре: если при первом прогоне
// нужного класса ещё не было — хук «откладывается» и повторяется, когда класс
// наконец появится в window (см. window.__cbRetryHooks).
const registry = new Map();
const attempted = new Set();

// 2026-11-28 (stealth): тихая диагностика — см. cheatBase/index.js.
const cbDebug = (...args) => {
    try {
        if (window.__cbDebug) console.log('[cb]', ...args);
        if (!window.__cbLog) Object.defineProperty(window, '__cbLog', { value: [], enumerable: false, writable: true, configurable: true });
        window.__cbLog.push(Date.now() + ' ' + args.map(a => (a && a.message) || a).join(' '));
        if (window.__cbLog.length > 50) window.__cbLog.shift();
    } catch (e) {}
};

const hook = name => fn => {
    registry.set(name, fn);
    if (attempted.has(name)) {
        return;
    }
    attempted.add(name);
    try {
        fn();
    } catch (error) {
        cbDebug(
            `hook "${name}" deferred (will retry when the class appears):`,
            error && error.message
        );
    }
};

const retryDeferred = () => {
    for (const [name, fn] of registry) {
        if (attempted.has(name)) {
            continue;
        }
        attempted.add(name);
        try {
            fn();
        } catch (error) {
            cbDebug(
                `retry hook "${name}" still deferred:`,
                error && error.message
            );
        }
    }
};

// 2026-11-28 (stealth): повторитель хуков — не перечисляемый + нейтральное имя;
// старый name — тихий алиас (putConstructorInWindow его использует).
try {
    Object.defineProperty(window, '__appHookRetry', {
        value: retryDeferred,
        configurable: true,
        writable: true,
        enumerable: false
    });
    Object.defineProperty(window, '__cbRetryHooks', {
        value: retryDeferred,
        configurable: true,
        writable: true,
        enumerable: false
    });
} catch (e) {
    window.__cbRetryHooks = retryDeferred;
}

const defineProps = (name, spec) => {
    hook('define:' + name)(function () {
        const Ctor = window[name];
        if (!Ctor || !Ctor.prototype) {
            throw new Error(name + ' not defined yet');
        }
        defineProperties(Ctor, spec);
    });
};

export default () => {
    hook('battleEntity')(battleEntityHooks);
    hook('shop')(shopHooks);
    hook('world')(worldHooks);
    hook('gameMode')(gameModeHooks);
    hook('localTankStateServerSenderComponent')(localTankStateServerSenderComponentHooks);
    hook('defineTankState')(defineTankState);

    defineProps('BattleEntity', [, , , , , 'components']);
    defineProps('NativeList', ['array']);
    defineProps('Vector3', ['x', 'y', 'z']);
    defineProps('Quaternion', ['w', 'x', 'y', 'z']);
    defineProps('WeaponTrigger', [, , , , , 'pulled']);
    defineProps('SpeedCharacteristicsComponent', [, , , 'specificationId']);
    defineProps('BattleChatHudComponent', [, , , , , 'isInputActive']);
    defineProps('Body', [, , , , , 'movable']);

    defineProps('BodyState', [
        'velocity',
        'orientation',
        'angularVelocity',
        'position'
    ]);

    defineProps('Store', [
        ,
        'subscribers',
        'lastAction',
        'dispatchFunction',
        'state'
    ]);

    hook('Vector3.init')(function () {
        Vector3.prototype.init = function (x, y, z) {
            if (typeof x === 'object') {
                this.x = x.x;
                this.y = x.y;
                this.z = x.z;
                return;
            }
            this.x = x || 0;
            this.y = y || 0;
            this.z = z || 0;
        };
    });

    hook('TankState.init')(function () {
        TankState.prototype.init = function (useBodyState = true) {
            this.angularVelocity = new Vector3();
            this.linearVelocity = new Vector3();
            this.orientation = new Vector3();
            this.position = new Vector3();

            if (useBodyState) {
                const player = cheatBase.battleClasses.localPlayer;

                if (player) {
                    const physics = player.components?.['TankPhysicsComponent'];

                    if (physics) {
                        const state = find(physics.__proto__, 'i:13')?.[1]?.call(
                            physics
                        );

                        if (state) {
                            find(TankStateUtils.prototype, 'i:0')[1].call(
                                null,
                                this,
                                state
                            );
                        }
                    }
                }
            }
        };
    });

    hook('AlternativaLogger')(function () {
        for (const key in AlternativaLogger.prototype) {
            AlternativaLogger.prototype[key] = () => {};
        }
    });

    const readyHooks = () => {
        hook('UidNotifierModel')(function () {
            prototypeHook(UidNotifierModel, 'i:1', users => {
                for (const userData of users.toArray()) {
                    const id = find(userData, 'i:0')[1].string;
                    const uid = find(userData, 'i:1')[1];

                    if (!cheatBase.users.hasOwnProperty(id)) {
                        cheatBase.users[id] = {};
                    }

                    cheatBase.users[id].uid = uid;
                }
            });
        });

        hook('ClanNotifierModel')(function () {
            prototypeHook(ClanNotifierModel, 'i:3', userData => {
                for (const clanData of userData.toArray()) {
                    const clanTag = find(clanData, 'i:3')[1];
                    const id = find(clanData, 'i:10')[1].string;

                    if (!cheatBase.users.hasOwnProperty(id)) {
                        cheatBase.users[id] = {};
                    }

                    cheatBase.users[id].clanTag = clanTag;
                }
            });
        });

        hook('inventoryModel')(inventoryModelHooks);
        hook('tankSpawnerModel')(tankSpawnerModelHooks);
    };

    addEventListener('cb-init-done', () => {
        readyHooks();
        retryDeferred();
    });

    // если init() прошёл до появления Store — повторим повешенные хуки,
    // когда Store/прочие классы восстановятся (см. __cbRetryHooks).
    if (typeof Store !== 'undefined') {
        readyHooks();
        retryDeferred();
    }

    for (const key in window) {
        if (window[key]?.prototype?.constructor?.$metadata$) {
            const prototype = window[key].prototype;
            const string = prototype.toString.toString();
            const fields = Array.from(
                string.matchAll(
                    /(?:(?:\w+)="\+this\.(?:\w+)\.)|(?:(?:\w+)="\+this\.(?:\w+)\()|(?:(?<name>\w+)="\+(?:\w+?\()?this\.(?<mangledName>\w+)\)?)/g
                )
            ).map(field => field.groups);

            const properties = {};
            fields.forEach(field => {
                if (field.name && field.mangledName) {
                    properties[field.name] = createProperty(field.mangledName);
                }
            });

            Object.defineProperties(prototype, properties);
        }
    }
};