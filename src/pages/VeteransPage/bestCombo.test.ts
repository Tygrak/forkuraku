import test from "node:test";
import assert from "node:assert/strict";
import UMDatabaseWrapper from "../../data/UMDatabaseWrapper";
import { DEFAULT_BEST_COMBO_SCORE_WEIGHTS, evaluateBestCombos } from "./bestCombo";
import { createDefaultCustomScoringConfig } from "./customScoring";
import { Veteran } from "./types";

const factor = (key: number, level: number): { factor_id: number; level: number } => ({
    factor_id: key * 100 + level,
    level,
});

const makeVeteran = (
    trainedCharaId: number,
    cardId: number,
    factors: Array<{ factor_id: number; level: number }>,
    gp1Factors: Array<{ factor_id: number; level: number }> = [],
    gp2Factors: Array<{ factor_id: number; level: number }> = [],
): Veteran => ({
    trained_chara_id: trainedCharaId,
    card_id: cardId,
    factor_info_array: factors,
    win_saddle_id_array: [],
    succession_chara_array: [
        {
            position_id: 10,
            card_id: cardId + 5000,
            factor_info_array: gp1Factors,
            win_saddle_id_array: [],
        },
        {
            position_id: 20,
            card_id: cardId + 6000,
            factor_info_array: gp2Factors,
            win_saddle_id_array: [],
        },
    ],
}) as unknown as Veteran;

const setupDatabase = () => {
    UMDatabaseWrapper.relationPoints = {};
    UMDatabaseWrapper.charaRelationTypes = {} as typeof UMDatabaseWrapper.charaRelationTypes;
    UMDatabaseWrapper.skills = {};
    UMDatabaseWrapper.umdb.singleModeWinsSaddle = [];
    UMDatabaseWrapper.textData[147] = {
        [101]: { category: 147, index: 101, text: "Speed" },
        [201]: { category: 147, index: 201, text: "Stamina" },
        [301]: { category: 147, index: 301, text: "Power" },
    } as unknown as typeof UMDatabaseWrapper.textData[147];
};

test("Expected stats split direct parent and GP contributions", () => {
    setupDatabase();
    const first = makeVeteran(
        1,
        900201,
        [factor(1, 1)],
        [factor(1, 1)],
        [factor(2, 1)],
    );
    const second = makeVeteran(2, 900301, [factor(3, 1)]);

    const evaluation = evaluateBestCombos(
        [first, second],
        9001,
        null,
        [],
        [],
        createDefaultCustomScoringConfig(),
        undefined,
        [],
        [],
        DEFAULT_BEST_COMBO_SCORE_WEIGHTS,
    );

    assert.equal(evaluation.results.length, 1);
    const breakdown = evaluation.results[0].scoreBreakdown;

    assert.ok(Math.abs(breakdown.statOwners.speed.direct - 10.005) < 1e-9);
    assert.ok(Math.abs(breakdown.statOwners.speed.gp - 10.005) < 1e-9);
    assert.ok(Math.abs(breakdown.statGains.speed - 20.01) < 1e-9);

    assert.ok(Math.abs(breakdown.statOwners.stamina.direct) < 1e-9);
    assert.ok(Math.abs(breakdown.statOwners.stamina.gp - 10.005) < 1e-9);
    assert.ok(Math.abs(breakdown.statGains.stamina - 10.005) < 1e-9);

    assert.ok(Math.abs(breakdown.statOwners.power.direct - 10.005) < 1e-9);
    assert.ok(Math.abs(breakdown.statOwners.power.gp) < 1e-9);

    for (const stat of ["speed", "stamina", "power", "guts", "wit"] as const) {
        assert.ok(Math.abs(
            breakdown.statOwners[stat].direct
            + breakdown.statOwners[stat].gp
            - breakdown.statGains[stat],
        ) < 1e-9);
    }
});
