import * as utils from '../shared/utils';
import hooks from './hooks';
import * as features from './features';
import config, { saveConfig } from '../shared/config';

let dispatchFunction;

// 2026-11-28 (stealth): диагностика по умолчанию тихая — пишется в
// window.__cbLog, в консоль только при window.__cbDebug = true.
const cbDebug = (...args) => {
    try {
        if (window.__cbDebug) {
            console.log('[cb]', ...args);
        }
        if (!window.__cbLog) Object.defineProperty(window, '__cbLog', { value: [], enumerable: false, writable: true, configurable: true });
        window.__cbLog.push(Date.now() + ' ' + args.map(a => (a && a.message) || a).join(' '));
        if (window.__cbLog.length > 50) window.__cbLog.shift();
    } catch (e) {}
};

class CheatBase extends Event {
    _dispatchLog = config.dispatchLog;
    ready = false;
    utils = utils;
    features = features;
    battleClasses = {};
    gameClasses = {};
    users = {};
    runAfterPhysicsUpdate = [];

    get dispatchLog() {
        return this._dispatchLog;
    }

    set dispatchLog(value) {
        this._dispatchLog = value;
        config.dispatchLog = value;
        saveConfig();
    }

    get version() {
        return '1.1.0';
    }

    constructor() {
        // 2026-11-28 (stealth): нейтральное имя внутреннего события.
        super('cb-init-done');
    }

    dispatch = action => {
        return this.gameClasses.store?.dispatchFunction(action);
    };

    init = function () {
        this.init = () => {};
        // 2026-11-28: хуки должны быть устойчивы к отсутствию классов в новом билде —
        // ошибка в одном хуке не должна блокировать init целиком.
        try {
            hooks();
        } catch (error) {
            cbDebug('hooks init failed:', error);
        }

        const __this__ = this;

        const attachStoreHook = () => {
            utils.prototypeHook(Store, 'i:0', function () {
            __this__.gameClasses.store = this;

            if (!dispatchFunction) {
                dispatchFunction = this.dispatchFunction;
            }

            this.dispatchFunction = function (action) {
                const actionName = utils.getSimpleName(action);

                if (actionName === 'Init' && __this__.ready === false) {
                    __this__.ready = true;
                    try {
                        __this__.dispatch(new PressedAnyButton(true));
                    } catch (e) {
                        cbDebug('PressedAnyButton dispatch skipped:', e && e.message);
                    }
                    dispatchEvent(__this__);
                    // 2026-11-28 (stealth): глобальный объект НЕ перечисляемый
                    // (не виден в Object.keys(window)/for-in), нейтральное имя + алиас.
                    try {
                        Object.defineProperty(window, 'cb', {
                            value: __this__,
                            configurable: true,
                            writable: true,
                            enumerable: false
                        });
                        Object.defineProperty(window, 'cheatBase', {
                            value: __this__,
                            configurable: true,
                            writable: true,
                            enumerable: false
                        });
                    } catch (e) {
                        window.cheatBase = __this__;
                    }
                }

                //if (actionName === 'PauseActivated') {
                //    return dispatchFunction.call(this, new DeactivatePause());
                //}

                const event = new Event(actionName);
                event.action = action;
                dispatchEvent(event);

                __this__.dispatchLog &&
                    console.log(`store.dispatch(${actionName})`, action);

                return dispatchFunction.call(this, action);
            };
        });
        };

        // 2026-11-28: Store в Kotlin/JS-билде восстанавливается по имени — если
        // его ещё нет на момент init, ждём (скан имён идёт фоном) и вешаем хук.
        if (typeof Store === 'undefined') {
            cbDebug('Store not found, dispatch hook deferred');
            const timer = setInterval(() => {
                if (typeof Store === 'undefined') {
                    return;
                }
                clearInterval(timer);
                try {
                    attachStoreHook();
                } catch (error) {
                    cbDebug('Store hook failed:', error);
                }
            }, 2000);
            setTimeout(() => clearInterval(timer), 120000);
            return;
        }

        attachStoreHook();
    };
}

export const cheatBase = new CheatBase();
