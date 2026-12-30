import test from "node:test";
import assert from "node:assert/strict";
import UMDatabaseWrapper from "../../data/UMDatabaseWrapper";
import { DEFAULT_BEST_COMBO_SCORE_WEIGHTS, evaluateBestCombos } from "./bestCombo";
import { createDefaultCustomScoringConfig, getLoopaSkillPresets } from "./customScoring";
import { Veteran } from "./types";

const skillFactor = (key: number, level: number): { factor_id: number; level: number } => ({
    factor_id: key * 100 + level,
    level,
});

const makeVeteran = (
    trainedCharaId: number,
    cardId: number,
    factors: Array<{ factor_id: number; level: number }>,
): Veteran => ({
    trained_chara_id: trainedCharaId,
    card_id: cardId,
    factor_info_array: factors,
    win_saddle_id_array: [],
    succession_chara_array: [
        { position_id: 10, card_id: cardId + 5000, factor_info_array: [], win_saddle_id_array: [] },
        { position_id: 20, card_id: cardId + 6000, factor_info_array: [], win_saddle_id_array: [] },
    ],
}) as unknown as Veteran;

const setupDatabase = () => {
    UMDatabaseWrapper.relationPoints = {};
    UMDatabaseWrapper.charaRelationTypes = {} as typeof UMDatabaseWrapper.charaRelationTypes;
    UMDatabaseWrapper.skills = {};
    UMDatabaseWrapper.umdb.singleModeWinsSaddle = [];
    UMDatabaseWrapper.textData[147] = {
        [1103]: { category: 147, index: 1103, text: "Turf" },
        [1203]: { category: 147, index: 1203, text: "Dirt" },
        [2012603]: { category: 147, index: 2012603, text: "Dodging Danger" },
        [2015203]: { category: 147, index: 2015203, text: "Front Runner Savvy ○" },
        [2015903]: { category: 147, index: 2015903, text: "Uma Stan" },
    } as unknown as typeof UMDatabaseWrapper.textData[147];
};

const evaluateLoopa = (
    first: Veteran,
    second: Veteran,
    guaranteedSkillKeys: number[],
    allowedDirectPinkKeys: number[] | null = null,
) => {
    const config = createDefaultCustomScoringConfig();
    const evaluation = evaluateBestCombos(
        [first, second],
        9001,
        900101,
        [],
        [],
        config,
        undefined,
        [],
        [],
        DEFAULT_BEST_COMBO_SCORE_WEIGHTS,
        undefined,
        "loopa",
        allowedDirectPinkKeys,
        false,
        guaranteedSkillKeys,
    );
    return evaluation;
};

const evaluateSingleLoopa = (
    first: Veteran,
    second: Veteran,
    guaranteedSkillKeys: number[],
    allowedDirectPinkKeys: number[] | null = null,
) => {
    const evaluation = evaluateLoopa(first, second, guaranteedSkillKeys, allowedDirectPinkKeys);
    assert.equal(evaluation.results.length, 1);
    return evaluation.results[0];
};

test("Loopa counts T0–T4 skills, skips higher tiers, and guaranteed skills skip inheritance", () => {
    setupDatabase();
    const first = makeVeteran(1, 900201, [skillFactor(20126, 3)]);
    const second = makeVeteran(2, 900301, [
        skillFactor(20152, 3), // T5, excluded
        skillFactor(20159, 3), // HM, excluded
    ]);
    const result = evaluateSingleLoopa(first, second, [20126, 20161]);

    const expectedSkillCount = getLoopaSkillPresets("front").length;
    assert.equal(result.loopaSkills.length, expectedSkillCount);
    assert.equal(
        result.loopaSkills.some(skill => skill.name === "Front Runner Savvy ○" || skill.name === "Uma Stan"),
        false,
    );

    const dodgingDanger = result.loopaSkills.find(skill => skill.name === "Dodging Danger");
    const tailHeldHigh = result.loopaSkills.find(skill => skill.name === "Tail Held High");

    assert.ok(dodgingDanger);
    assert.equal(dodgingDanger.isGuaranteed, true);
    assert.equal(dodgingDanger.inheritChance, 100);
    assert.equal(dodgingDanger.lineageMembers, 1);
    assert.ok(Math.abs(dodgingDanger.spawnChance - 22) < 1e-9);
    assert.ok(Math.abs(dodgingDanger.expectedPer100Runs - 22) < 1e-9);

    assert.ok(tailHeldHigh);
    assert.equal(tailHeldHigh.isGuaranteed, true);
    assert.equal(tailHeldHigh.inheritChance, 100);
    assert.equal(tailHeldHigh.lineageMembers, 0);
    assert.ok(Math.abs(tailHeldHigh.spawnChance - 20) < 1e-9);
    assert.ok(Math.abs(tailHeldHigh.expectedPer100Runs - 20) < 1e-9);

    assert.ok(Math.abs(result.loopaScore - 42) < 1e-9);
    assert.equal(result.inheritanceScore, result.loopaScore);
});

test("Loopa non-guaranteed skills require lineage inheritance before spawning", () => {
    setupDatabase();
    const first = makeVeteran(1, 900201, [skillFactor(20126, 3)]);
    const second = makeVeteran(2, 900301, []);
    const result = evaluateSingleLoopa(first, second, []);

    const dodgingDanger = result.loopaSkills.find(skill => skill.name === "Dodging Danger");
    assert.ok(dodgingDanger);
    assert.equal(dodgingDanger.isGuaranteed, false);
    assert.equal(dodgingDanger.lineageMembers, 1);
    assert.ok(Math.abs(dodgingDanger.inheritChance - 17.19) < 1e-9);
    assert.ok(Math.abs(dodgingDanger.spawnChance - 22) < 1e-9);
    assert.ok(Math.abs(dodgingDanger.expectedPer100Runs - 3.7818) < 1e-9);
    assert.ok(Math.abs(result.loopaScore - 3.7818) < 1e-9);

    const absentSkill = result.loopaSkills.find(skill => skill.name === "Tail Held High");
    assert.ok(absentSkill);
    assert.equal(absentSkill.expectedPer100Runs, 0);
});

test("Loopa filters direct parents by allowed direct pink sparks", () => {
    setupDatabase();
    const first = makeVeteran(1, 900201, [skillFactor(11, 3)]);
    const second = makeVeteran(2, 900301, [skillFactor(12, 3)]);

    assert.equal(evaluateLoopa(first, second, [], []).results.length, 1);
    assert.equal(evaluateLoopa(first, second, [], [11, 12]).results.length, 1);
    assert.equal(evaluateLoopa(first, second, [], [11]).results.length, 0);
});
