import putConstructorInWindow from '../putConstructorInWindow';

// 2026-11-28: в актуальном билде игры (Kotlin/JS) имена игровых классов не
// приходят в setMetadata (window.BattleEntity и т.п. не восстанавливаются).
// НО имена есть в строках методов самих классов:
//   - сигнатура toString: "PressedAnyButton(isPressed=", "Quaternion(x = "
//   - error-строки: "BattleEntity.createComponent duplicate component class"
// Сканируем методы НЕИМЕНОВАННЫХ зарегистрированных классов и восстанавливаем
// имена. Приоритеты: wishlist (известные нужные имена) > Name( > Name.method > любое.
const strongRe = /"([A-Z][a-z][A-Za-z0-9]{2,})\(/;
const memberRe = /"([A-Z][a-z][A-Za-z0-9]{2,})\.[a-z][A-Za-z0-9]*/;
const weakRe = /"([A-Z][a-z][A-Za-z0-9]{2,})/;

const WISHLIST = new Set([
    'BattleEntity', 'Store', 'Vector3', 'Quaternion', 'NativeList',
    'WeaponTrigger', 'GameMode', 'World', 'Shop', 'TankSpawnerModel',
    'InventoryModel', 'UidNotifierModel', 'ClanNotifierModel',
    'SpeedCharacteristicsComponent', 'BattleChatHudComponent',
    'LocalTankStateServerSenderComponent', 'Body', 'BodyState', 'TankState',
    'TankStateUtils', 'AlternativaLogger', 'PressedAnyButton',
    'SimpleKClassImpl', 'WebSocketConnection'
]);

export default () => {
    const list = window.__cbClasses || [];
    const best = {}; // humanName -> { ctor, depth, score }

    const consider = (ctor, depth, name, score) => {
        const cur = best[name];
        if (!cur || score - depth * 0.1 > cur.score - cur.depth * 0.1) {
            best[name] = { ctor, depth, score };
        }
    };

    for (const { name, ctor } of list) {
        if (name) {
            continue; // именованные (stdlib) — уже в window
        }
        if (typeof ctor !== 'function' || !ctor.prototype) {
            continue;
        }

        let proto = ctor.prototype;
        for (let depth = 0; proto && proto !== Object.prototype && depth < 4; depth++) {
            let own = [];
            try {
                own = Object.getOwnPropertyNames(proto);
            } catch (error) {
                break;
            }
            for (const key of own) {
                if (key === 'constructor' || key === '__proto__' || key.startsWith('$')) {
                    continue;
                }
                let fn;
                try {
                    fn = proto[key];
                } catch (error) {
                    continue;
                }
                if (typeof fn !== 'function') {
                    continue;
                }
                let str;
                try {
                    str = fn.toString();
                } catch (error) {
                    continue;
                }
                if (!str || str.length > 30000) {
                    continue;
                }
                let m = str.match(strongRe);
                let score = 3;
                if (!m && (m = str.match(memberRe))) score = 2;
                if (!m && (m = str.match(weakRe))) score = 0;
                if (m) {
                    if (WISHLIST.has(m[1])) score += 10;
                    consider(ctor, depth, m[1], score);
                }
            }
            proto = Object.getPrototypeOf(proto);
        }
    }

    // 2026-11-29 (stealth): non-enumerable
    Object.defineProperty(window, '__cbNameMap', { value: best, enumerable: false, writable: true, configurable: true });

    for (const [name, info] of Object.entries(best)) {
        try {
            if (!window[name]) {
                putConstructorInWindow(info.ctor, name);
            }
        } catch (error) {
            console.warn('[cheat-base] restoreNamesViaToString:', name, error && error.message);
        }
    }
};