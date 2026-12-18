// Plugin do miniquad para o save no localStorage (src/storage/web.rs).
// Escrito aqui porque o quad-storage.js da crate quad-storage usa as globais
// js_object/get_js_object do sapp_jsutils.js, que o mq_js_bundle.js deixa
// fechadas dentro de uma closure. Este só troca ponteiro + tamanho.
// API do plugin: miniquad_add_plugin({register_plugin, version, name}); o
// gl.js compara `version` com <name>_crate_version() exportada pelo wasm.
(function () {
    "use strict";
    // Valor lido por rl_storage_get, esperando rl_storage_take copiá-lo.
    var pending = null;

    function text(ptr, len) {
        return new TextDecoder().decode(new Uint8Array(wasm_memory.buffer, ptr, len));
    }

    function register(importObject) {
        // Devolve o tamanho em bytes do valor (-1: não existe).
        // localStorage lança SecurityError quando o navegador bloqueia o
        // armazenamento (cookies bloqueados, iframe em sandbox): vira "sem save".
        importObject.env.rl_storage_get = function (key, keyLen) {
            var value = null;
            try {
                value = localStorage.getItem(text(key, keyLen));
            } catch (e) {
                console.warn("rl_storage_get: " + e);
            }
            pending = value === null ? null : new TextEncoder().encode(value);
            return pending === null ? -1 : pending.length;
        };
        importObject.env.rl_storage_take = function (dst) {
            if (pending !== null) {
                new Uint8Array(wasm_memory.buffer, dst, pending.length).set(pending);
                pending = null;
            }
        };
        // 1: gravou; 0: o navegador recusou (cota cheia, modo privado).
        importObject.env.rl_storage_set = function (key, keyLen, value, valueLen) {
            try {
                localStorage.setItem(text(key, keyLen), text(value, valueLen));
                return 1;
            } catch (e) {
                console.warn("rl_storage_set: " + e);
                return 0;
            }
        };
        importObject.env.rl_storage_remove = function (key, keyLen) {
            try {
                localStorage.removeItem(text(key, keyLen));
            } catch (e) {
                console.warn("rl_storage_remove: " + e);
            }
        };
    }

    // Vibração (src/haptics.rs): navigator.vibrate não existe no iOS nem em
    // muitos desktops; sem ela as duas funções são no-op.
    function register_haptics(importObject) {
        importObject.env.rl_can_vibrate = function () {
            return typeof navigator.vibrate === "function" ? 1 : 0;
        };
        importObject.env.rl_vibrate = function (ms) {
            try {
                navigator.vibrate(ms);
            } catch (e) {
                console.warn("rl_vibrate: " + e);
            }
        };
    }

    miniquad_add_plugin({ register_plugin: function (o) { register(o); register_haptics(o); }, version: 1, name: "rl_storage" });
})();
