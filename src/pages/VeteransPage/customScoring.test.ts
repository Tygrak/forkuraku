import test from "node:test";
import assert from "node:assert/strict";
import UMDatabaseWrapper from "../../data/UMDatabaseWrapper";
import { calculateCustomScore, calculateCustomScoreRanges, createDefaultCustomScoringConfig } from "./customScoring";
import { Veteran } from "./types";

const makeVeteran = (winCount: number): Veteran => {
    const parent = {
        position_id: 10,
        card_id: 100101,
        factor_info_array: [],
        win_saddle_id_array: [],
    };

    return {
        trained_chara_id: winCount + 1,
        card_id: 200101,
        factor_info_array: [{ factor_id: 1102, level: 2 }],
        win_saddle_id_array: Array.from({ length: winCount }, (_, index) => index + 1),
        succession_chara_array: [
            parent,
            { ...parent, position_id: 20 },
        ],
    } as unknown as Veteran;
};

test("grandparent mode uses GP affinity, not career race wins", () => {
    UMDatabaseWrapper.relationPoints = { 1: 10 };
    UMDatabaseWrapper.charaRelationTypes = {
        1001: new Set([1]),
        2001: new Set([1]),
    } as unknown as typeof UMDatabaseWrapper.charaRelationTypes;
    UMDatabaseWrapper.textData[147] = {
        1102: { category: 147, index: 1102, text: "Turf" },
    } as unknown as typeof UMDatabaseWrapper.textData[147];
    UMDatabaseWrapper.umdb.singleModeWinsSaddle = [];

    const config = createDefaultCustomScoringConfig();
    config.mode = "grandparent";

    const lowWins = makeVeteran(0);
    const highWins = makeVeteran(55);
    const context = { maxGpAffinity: 100 };

    const lowScore = calculateCustomScore(lowWins, config, context);
    const highScore = calculateCustomScore(highWins, config, context);

    assert.equal(lowScore.affinity, 20);
    assert.equal(highScore.affinity, 20);
    assert.equal(lowScore.affinityMultiplier, highScore.affinityMultiplier);
    assert.equal(lowScore.total, highScore.total);

    assert.deepEqual(calculateCustomScoreRanges([lowWins, highWins]), { maxGpAffinity: 20 });
});
