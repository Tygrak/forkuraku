import type { BestComboCondition } from "./bestCombo";
import type { BaseFilter, CustomScoringConfig, PinkPresetKey, SkillSparkStyle } from "./types";

let nextPresetId = 1;

export const nextQuickStartPresetId = (): number => nextPresetId++;

export type QuickStartMode = "parent" | "gp" | "loopa";

export type QuickStartPreset = {
    id: number;
    mode: QuickStartMode;
    targetCardId: number;
    useUmaMoe: boolean;
    /** Card (costume) IDs. */
    forcedParent1: number[];
    /** Card (costume) IDs. */
    forcedParent2: number[];
    sAptitudeKeys: number[];
    conditions: BestComboCondition[];
    pinkPreset: PinkPresetKey;
    skillSparkStyle: SkillSparkStyle;
    /** Direct-parent pink aptitude keys allowed in the combo search. Empty means any. */
    directPinkKeys: number[];
    /** Loopa T0–T4 skill preset keys that are guaranteed learned every run. */
    guaranteedSkillKeys: number[];
};

export type QuickStartRequest = {
    preset: QuickStartPreset;
    scoring: CustomScoringConfig;
    moeAptitudeFilters: BaseFilter[];
};
