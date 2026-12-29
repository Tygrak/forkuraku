type UnknownRecord = Record<string, unknown>;

const isRecord = (value: unknown): value is UnknownRecord =>
    typeof value === "object" && value !== null && !Array.isArray(value);

const readField = (record: UnknownRecord, camelCase: string, snakeCase: string): unknown =>
    record[camelCase] ?? record[snakeCase];

const toByte = (value: unknown): number | null => {
    if (typeof value === "number" && Number.isFinite(value)) {
        return Math.trunc(value) & 0xff;
    }
    if (typeof value === "string" && value.trim().length > 0) {
        const parsed = Number(value);
        return Number.isFinite(parsed) ? Math.trunc(parsed) & 0xff : null;
    }
    return null;
};

const toCodeUnit = (value: unknown): number | null => {
    if (typeof value === "number" && Number.isFinite(value)) {
        return Math.trunc(value) & 0xffff;
    }
    if (typeof value === "string" && value.trim().length > 0) {
        const parsed = Number(value);
        return Number.isFinite(parsed) ? Math.trunc(parsed) & 0xffff : null;
    }
    return null;
};

const stringToCodeUnits = (value: string): number[] => {
    const units: number[] = [];
    for (let index = 0; index < value.length; index += 1) {
        units.push(value.charCodeAt(index));
    }
    return units;
};

const readCodeUnits = (value: unknown): number[] | null => {
    if (typeof value === "string") return stringToCodeUnits(value);
    if (!Array.isArray(value)) return null;

    const units: number[] = [];
    for (const item of value) {
        const unit = toCodeUnit(item);
        if (unit === null) return null;
        units.push(unit);
    }
    return units;
};

const readBytes = (value: unknown): number[] | null => {
    if (!Array.isArray(value)) return null;

    const bytes: number[] = [];
    for (const item of value) {
        const byte = toByte(item);
        if (byte === null) return null;
        bytes.push(byte);
    }
    return bytes;
};

const xorCodeUnits = (chars: number[], key: number[]): string => {
    if (key.length === 0) return "";

    let result = "";
    for (let index = 0; index < chars.length; index += 1) {
        result += String.fromCharCode((chars[index] ^ key[index % key.length]) & 0xffff);
    }
    return result;
};

const decodeCurrentFormat = (record: UnknownRecord): string | null => {
    const key = readCodeUnits(readField(record, "cryptoKey", "crypto_key"));
    if (!key || key.length === 0) return null;

    const hiddenChars = readCodeUnits(readField(record, "hiddenChars", "hidden_chars"));
    if (!hiddenChars) return null;

    return xorCodeUnits(hiddenChars, key);
};

const decodeLegacyFormat = (record: UnknownRecord): string | null => {
    const key = readCodeUnits(readField(record, "currentCryptoKey", "current_crypto_key"));
    if (!key || key.length === 0) return null;

    const hiddenValue = readField(record, "hiddenValue", "hidden_value");
    if (typeof hiddenValue === "string") {
        // Very old ACTk saves stored an XORed string directly.
        return xorCodeUnits(stringToCodeUnits(hiddenValue), key);
    }

    const bytes = readBytes(hiddenValue);
    if (!bytes) return null;

    // Legacy ACTk byte[] hiddenValue stores UTF-16LE code units of the XORed string.
    const chars: number[] = [];
    for (let index = 0; index + 1 < bytes.length; index += 2) {
        chars.push(bytes[index] | (bytes[index + 1] << 8));
    }
    return xorCodeUnits(chars, key);
};

/**
 * Reads a CodeStage Anti-Cheat Toolkit ObscuredString that was serialized to JSON,
 * as well as plain strings. Supports both legacy hiddenValue/currentCryptoKey and
 * newer hiddenChars/cryptoKey field layouts.
 */
export const decodeObscuredUnityString = (value: unknown): string | null => {
    if (typeof value === "string") return value;
    if (!isRecord(value)) return null;

    if (readField(value, "inited", "inited") !== false) {
        const current = decodeCurrentFormat(value);
        if (current !== null) return current;

        const legacy = decodeLegacyFormat(value);
        if (legacy !== null) return legacy;
    }

    const fakeValue = readField(value, "fakeValue", "fake_value");
    return typeof fakeValue === "string" && fakeValue.length > 0 ? fakeValue : null;
};

const readDateValue = (value: unknown): string | null => {
    if (typeof value === "string") return value.trim().length > 0 ? value : null;
    if (!isRecord(value)) return null;

    const decoded = decodeObscuredUnityString(value);
    return decoded !== null && decoded.trim().length > 0 ? decoded : null;
};

export const readVeteranCreateTime = (veteran: unknown): string => {
    if (!isRecord(veteran)) return "";
    return readDateValue(veteran.create_time)
        ?? readDateValue(veteran.createTime)
        ?? "";
};

export const normalizeVeteranCreateTime = <T extends object>(veteran: T): T & { create_time: string } => {
    if (!isRecord(veteran)) return veteran as T & { create_time: string };

    const createTime = readVeteranCreateTime(veteran);
    if (veteran.create_time === createTime) {
        return veteran as T & { create_time: string };
    }

    return { ...veteran, create_time: createTime } as T & { create_time: string };
};
