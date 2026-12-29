import assert from "node:assert/strict";
import test from "node:test";
import {
    decodeObscuredUnityString,
    normalizeVeteranCreateTime,
    readVeteranCreateTime,
} from "./veteranCreateTime";

const obscuredCreateTime = {
    currentCryptoKey: "ptgvmuyz",
    hiddenValue: [
        66, 0, 68, 0, 85, 0, 64, 0, 64, 0, 68, 0, 75, 0, 87, 0, 66, 0, 76, 0,
        71, 0, 68, 0, 95, 0, 79, 0, 72, 0, 76, 0, 74, 0, 70, 0, 80, 0,
    ],
    inited: true,
    fakeValue: null,
    fakeValueActive: false,
};

test("decodes legacy ACTk ObscuredString createTime", () => {
    assert.equal(decodeObscuredUnityString(obscuredCreateTime), "2026-12-28 22:16:27");
    assert.equal(readVeteranCreateTime({ createTime: obscuredCreateTime }), "2026-12-28 22:16:27");
});

test("normalizes camelCase obscured createTime into create_time without mutating", () => {
    const veteran = { trained_chara_id: 1, createTime: obscuredCreateTime };
    const normalized = normalizeVeteranCreateTime(veteran);

    assert.equal(normalized.create_time, "2026-12-28 22:16:27");
    assert.equal(normalized.trained_chara_id, 1);
    assert.equal("create_time" in veteran, false);
});

test("decodes current ACTk hiddenChars/cryptoKey layout", () => {
    const key = [112, 116, 103, 118];
    const plain = "2026-12-30 01:02:03";
    const hiddenChars = Array.from(plain, (char, index) =>
        char.charCodeAt(0) ^ key[index % key.length],
    );

    assert.equal(
        readVeteranCreateTime({
            createTime: { cryptoKey: key, hiddenChars, inited: true },
        }),
        plain,
    );
});

test("keeps plain create_time and createTime strings intact", () => {
    assert.equal(readVeteranCreateTime({ create_time: "2026-10-10T12:00:00Z" }), "2026-10-10T12:00:00Z");
    assert.equal(readVeteranCreateTime({ createTime: "2026-10-11 09:08:07" }), "2026-10-11 09:08:07");
    assert.equal(readVeteranCreateTime({ create_time: "invalid", createTime: "2026-10-12 08:07:06" }), "invalid");
    assert.equal(readVeteranCreateTime({}), "");
});

test("handles signed byte values in hiddenValue", () => {
    const key = [112, 116, 103, 118];
    const plain = "2026-12-31";
    const hiddenValue: number[] = [];
    for (let index = 0; index < plain.length; index += 1) {
        const encrypted = plain.charCodeAt(index) ^ key[index % key.length];
        hiddenValue.push(encrypted, 0);
    }
    const signed = hiddenValue.map(byte => (byte > 127 ? byte - 256 : byte));

    assert.equal(
        decodeObscuredUnityString({
            currentCryptoKey: String.fromCharCode(...key),
            hiddenValue: signed,
            inited: true,
        }),
        plain,
    );
});
