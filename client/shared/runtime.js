// 2026-11-28 — рантайм-хелперы под новый билд игры.
//
// ПРАВИЛО ХРУПКОСТИ (соблюдаем везде): null-guard на каждом шаге,
// «пропустить фиксер, а не ронять всё». Ничего из этого файла не бросает
// исключений наружу.

// ---------------------------------------------------------------------------
// Enums
//
// В новом билде enum-классы не выносятся на window, но игра читает поля
// экземпляра, а не идентичность класса:
//   - enum-база: function ki(t,n){ this.j3_1=t, this.k3_1=n }
//     (j3_1 = name, k3_1 = ordinal);
//   - рендерер TextMessage: switch(t.k3_1) — только ordinal;
//   - чит 2025 успешно шлал свежие экземпляры: new BattleMessageType('', 6).
//
// Поэтому создаём экземпляр через ЛЮБОЙ подходящий enum-класс
// (конструктор (name, ordinal), пробный экземпляр несёт j3_1/k3_1),
// а если таких не нашли — утиный объект с теми же полями.

let cachedEnumCtor = null;

const isEnumLike = probe =>
    !!probe && probe.j3_1 !== undefined && probe.k3_1 !== undefined;

export const findEnumCtor = () => {
    if (cachedEnumCtor) {
        return cachedEnumCtor;
    }

    const candidates = new Set();
    try {
        // __cbClasses — массив {name, ctor} (см. setMetadataHook).
        for (const entry of window.__cbClasses || []) {
            const ctor = entry && entry.ctor !== undefined ? entry.ctor : entry;
            if (typeof ctor === 'function') {
                candidates.add(ctor);
            }
        }
    } catch (e) {
        // __cbClasses ещё не построен — просто игнорируем.
    }

    try {
        for (const key in window) {
            const value = window[key];
            if (typeof value === 'function' && value.prototype) {
                candidates.add(value);
            }
        }
    } catch (e) {
        // window итерировать нельзя — игнорируем.
    }

    for (const Ctor of candidates) {
        try {
            if (Ctor.length !== 2) {
                continue;
            }
            if (isEnumLike(new Ctor('__cb_probe', -999))) {
                cachedEnumCtor = Ctor;
                return Ctor;
            }
        } catch (e) {
            // не enum — молча пропускаем;
        }
    }

    return null;
};

/**
 * Экземпляр enum-значения.
 * @param {string} name  человекочитаемое имя (для toString)
 * @param {number} ordinal
 */
export const makeEnum = (name, ordinal) => {
    const Ctor = findEnumCtor();
    if (Ctor) {
        try {
            return new Ctor(name, ordinal);
        } catch (e) {
            // падаем в утиный объект ниже;
        }
    }

    return {
        j3_1: name,
        k3_1: ordinal,
        toString: () => String(name),
        equals: function (other) {
            return other === this || !!other && other.k3_1 === ordinal;
        },
        hashCode: () => ordinal
    };
};

// ---------------------------------------------------------------------------
// Выбор конструктора по сигнатуре toString.
//
// В новом билде на window несколько разных классов с похожими именами
// (SendMessage и SendMessage_0). Правильный определяется по toString.

export const pickCtorByToString = (ctors, probeArgs, prefix) => {
    for (const Ctor of ctors) {
        if (typeof Ctor !== 'function') {
            continue;
        }
        try {
            if (String(new Ctor(...probeArgs)).startsWith(prefix)) {
                return Ctor;
            }
        } catch (e) {
            // этот кандидат не подошёл — дальше;
        }
    }

    return null;
};

// ---------------------------------------------------------------------------
// Списки и Long

/**
 * KMM-ArrayList из массива; если ArrayList недоступен — обычный массив.
 */
export const toArrayList = arrayLike => {
    const array = Array.from(arrayLike || []);

    try {
        if (typeof window.ArrayList === 'function') {
            return new window.ArrayList(array);
        }
    } catch (e) {
        // ArrayList не подошёл — оставляем обычный массив;
    }

    return array;
};

/**
 * Long из числа; null, если не получилось.
 */
export const safeLong = value => {
    try {
        if (typeof window.Long !== 'function') {
            return null;
        }
        const number = BigInt(value);
        return new window.Long(
            Number(BigInt.asIntN(32, number)),
            Number(BigInt.asIntN(32, number >> 32n))
        );
    } catch (e) {
        return null;
    }
};
