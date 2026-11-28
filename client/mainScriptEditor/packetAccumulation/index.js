import { modifications } from '..';

window.shouldSendCommand = true;

const modifySendCommandFunction = script => {
    // Regex под актуальный main.js игры (проверено 2026-11-27, main.65064b57.js):
    // - `return X()` стало `return X;` (без вызова)
    // - тернарник в send-команде теперь в литеральных скобках: (r?tr().o7o_1:t.y7v_1)
    // - `new DataView(i.buffer, n.p2t(), n.w2u())` вместо `new DataView(i.buffer, 0, ...)`
    let sendCommandFuncTextRe =
        /function\(\w+\)\{if\(this\.\w+\.\w+\(\)\)return \w+;if\(this\.\w+\.equals\(\w+\(\)\)\)\{var \w+=\w+\(\)\.\w+\(\w+\(\)\);!function\(\w+,\w+,\w+\)\{var \w+=null!=\w+&&\w+\(\w+,\w+\),\w+=\w+\(\)\.\w+\(\w+\(\)\);\w+\.\w+\.\w+\(\w+,\w+\),\w+\.\w+\(\);var \w+=\w+\(\)\.\w+\(\w+\(\)\);\w+\(\w+\)\.\w+\(\w+,\w+\),\w+\(\)\.\w+\(\w+\),\(\w+\?[\w.()]+:\w+\.\w+\)\.\w+\(\w+,\w+\),\w+\(\)\.\w+\(\w+\)\}\(this,\w+,\w+\),\w+\.\w+\(\);var [\w=()+,.]*new DataView\(\w+\.buffer,[\w.()]+,[\w.]+\(\)\);this\.\w+\.send\(\w+\),\w+\(\)\.\w+\(\w+\)\}\}/;
    const m = script.match(sendCommandFuncTextRe);
    if (!m) {
        // Игра изменила код и функция не найдена — пропускаем фиксер,
        // а не роняем всё приложение (фикс краша null[0], 2026-11-27)
        return script;
    }

    let sendCommandFuncText = m[0];
    // minifier теперь печатает `return X;` (точка с запятой перед следующим if),
    // допускаем её через `;?` (2026-11-27, main.65064b57.js)
    let sendCommandFuncPartsRe =
        /function\((?<argName>\w+)\)\{(?<returnIfClosed>if.+?return \w+)\s*;?if\((?<isConnected>.+?equals\(\w+\(\)\))\)\{(?<declareOutputBufferVar>.+?)=(?<getBufferFromPool>.+?);!(?<writeCommand>function.+?\(this,\w+,\w+\)),(?<flipOutputBuffer>.+?);(?<sendDataView>var.+?send\(\w+\))(?<tail>[^}]*)/;
    const partsMatch = sendCommandFuncText.match(sendCommandFuncPartsRe);
    if (!partsMatch) {
        // структура внутри функции изменилась — пропускаем фиксер, не роняя приложение
        return script;
    }
    let parts = partsMatch.groups;

    // 2026-11-28: патч getOutputBuffer/clearOutputBuffer (WebSocketConnection из
    // setMetadataHook) в новом Kotlin/JS-билде может не применяться — тогда
    // this.getOutputBuffer отсутствует и игра падала:
    // TypeError: this.getOutputBuffer is not a function → ControlChannelDisconnect.
    // Если патча нет — используем ИСХОДНОЕ тело функции (поведение оригинала).
    const originalSendBody = `
			${parts.declareOutputBufferVar} = ${parts.getBufferFromPool};
			!${parts.writeCommand};
			${parts.flipOutputBuffer};
			${parts.sendDataView}${parts.tail || ''};
	`;

    let modifiedSendCommand = `
	function(${parts.argName}) {
		${parts.returnIfClosed};
		if (${parts.isConnected}) {
			if (window.shouldSendCommand === false) {
				return; // фича cheat-base: блокировка отправки пакета
			}
			if (typeof this.getOutputBuffer === 'function') {
				${parts.declareOutputBufferVar} = this.getOutputBuffer();
				!${parts.writeCommand};
				${parts.flipOutputBuffer};
				${parts.sendDataView};
				this.clearOutputBuffer();
			} else {
${originalSendBody}
			}
		}
	}
`;
    return script.replace(sendCommandFuncTextRe, modifiedSendCommand);
};

// сори за ебланство но import вызывается раньше чем export))
requestAnimationFrame(() => {
    // 2026-11-28: именованная функция (не стрелочная) — иначе .name read-only в strict-режиме
    function packetAccumulation(code) {
        code = modifySendCommandFunction(code);
        code = code.replace(
            /function (?<allocateFuncName>[$\w]+)\([$\w]+\)\{return function\([$\w]+,[$\w]+\)\{return [$\w]+\([$\w]+,[$\w]+,[$\w]+\([$\w]+\([$\w]+\)\)\)\}\([$\w]+,new DataView\(new ArrayBuffer\([$\w]+\)\)\)\}/,
            '$&window.allocateByteBuffer=$<allocateFuncName>;'
        );
        return code;
    }
    modifications.push(packetAccumulation);
});
