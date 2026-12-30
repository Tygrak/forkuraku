import UMDatabaseWrapper from "../../data/UMDatabaseWrapper";
import { isPlayableCharacter } from "../../data/GameToraCharacterSkills";
import {
    TRACK_PINK_PRESETS,
    PINK_TYPE_DEFINITIONS,
    SKILL_SPARK_STYLE_DEFINITIONS,
    getLoopaSkillPresets,
} from "./customScoring";
import { QuickStartMode } from "./quickStart";
import { PinkPresetKey, SkillSparkStyle } from "./types";

export const QUICK_START_STORAGE_KEY = "forkuraku.veterans.quickStart.v1";

export type QuickStartRememberedState = {
    mode: QuickStartMode;
    useUmaMoe: boolean;
    targetCardId: number | null;
    forcedParent1: number[];
    forcedParent2: number[];
    pinkPreset: PinkPresetKey;
    skillSparkStyle: SkillSparkStyle;
    autoStyleSparks: boolean;
    directPinkKeys: number[];
    guaranteedSkillKeys: number[];
};

const PINK_KEYS = new Set(PINK_TYPE_DEFINITIONS.map(definition => Number(definition.key)));
const PRESET_KEYS = new Set(TRACK_PINK_PRESETS.map(preset => preset.key));
const STYLE_KEYS = new Set(SKILL_SPARK_STYLE_DEFINITIONS.map(style => style.key));
const LOOPA_SKILL_KEYS = new Set(
    SKILL_SPARK_STYLE_DEFINITIONS.flatMap(definition =>
        getLoopaSkillPresets(definition.key).map(preset => preset.key)
    ),
);

const normalizeNumberKeys = (value: unknown, allowed: Set<number>): number[] => {
    if (!Array.isArray(value)) return [];

    return Array.from(new Set(
        value.filter((key): key is number =>
            typeof key === "number" && Number.isInteger(key) && allowed.has(key),
        ),
    ));
};

const normalizeCardId = (value: unknown): number | null => {
    if (typeof value !== "number" || !Number.isInteger(value) || value <= 0) return null;

    const charaId = Math.floor(value / 100);
    if (!UMDatabaseWrapper.cards[value]?.name) return null;
    if (!UMDatabaseWrapper.charas[charaId]?.name || !isPlayableCharacter(charaId)) return null;

    return value;
};

const normalizeCardIds = (value: unknown): number[] => {
    if (!Array.isArray(value)) return [];

    return Array.from(new Set(
        value
            .map(normalizeCardId)
            .filter((id): id is number => id !== null),
    ));
};

export const loadQuickStartState = (
    defaults: QuickStartRememberedState,
): QuickStartRememberedState => {
    if (typeof localStorage === "undefined") return defaults;

    try {
        const raw = localStorage.getItem(QUICK_START_STORAGE_KEY);
        if (!raw) return defaults;

        const parsed = JSON.parse(raw) as Partial<QuickStartRememberedState>;
        const pinkPreset = typeof parsed.pinkPreset === "string" && PRESET_KEYS.has(parsed.pinkPreset as never)
            ? parsed.pinkPreset as PinkPresetKey
            : defaults.pinkPreset;
        const skillSparkStyle = typeof parsed.skillSparkStyle === "string"
            && STYLE_KEYS.has(parsed.skillSparkStyle as never)
            ? parsed.skillSparkStyle as SkillSparkStyle
            : defaults.skillSparkStyle;

        return {
            mode: parsed.mode === "gp"
                ? "gp"
                : parsed.mode === "loopa"
                    ? "loopa"
                    : parsed.mode === "parent"
                        ? "parent"
                        : defaults.mode,
            useUmaMoe: typeof parsed.useUmaMoe === "boolean"
                ? parsed.useUmaMoe
                : defaults.useUmaMoe,
            targetCardId: parsed.targetCardId === null
                ? null
                : normalizeCardId(parsed.targetCardId) ?? defaults.targetCardId,
            forcedParent1: Array.isArray(parsed.forcedParent1)
                ? normalizeCardIds(parsed.forcedParent1)
                : defaults.forcedParent1,
            forcedParent2: Array.isArray(parsed.forcedParent2)
                ? normalizeCardIds(parsed.forcedParent2)
                : defaults.forcedParent2,
            pinkPreset,
            skillSparkStyle,
            autoStyleSparks: typeof parsed.autoStyleSparks === "boolean"
                ? parsed.autoStyleSparks
                : defaults.autoStyleSparks,
            directPinkKeys: Array.isArray(parsed.directPinkKeys)
                ? Array.from(new Set(
                    parsed.directPinkKeys
                        .filter((key): key is number =>
                            typeof key === "number" && PINK_KEYS.has(key),
                        ),
                ))
                : defaults.directPinkKeys,
            guaranteedSkillKeys: Array.isArray(parsed.guaranteedSkillKeys)
                ? normalizeNumberKeys(parsed.guaranteedSkillKeys, LOOPA_SKILL_KEYS)
                : defaults.guaranteedSkillKeys,
        };
    } catch {
        return defaults;
    }
};

export const saveQuickStartState = (state: QuickStartRememberedState): void => {
    if (typeof localStorage === "undefined") return;

    try {
        localStorage.setItem(QUICK_START_STORAGE_KEY, JSON.stringify(state));
    } catch {
        // Storage may be unavailable; keep the in-memory selection.
    }
};
