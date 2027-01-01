import test from "node:test";
import assert from "node:assert/strict";
import { calculateExpectedStats } from "./expectedStats";
import type { FactorItem } from "../../data/VeteransHelper";

const factor = (
    factorId: number,
    category: number,
    level: number,
    sourceSlot: FactorItem["sourceSlot"],
): FactorItem => ({
    name: `Factor ${factorId}`,
    level,
    isGold: sourceSlot === "self",
    factorId,
    category,
    sourceSlot,
});

test("Expected stats split direct parent and GP contributions", () => {
    const factors = [
        factor(101, 1, 1, "self"),
        factor(101, 1, 1, "gp1"),
        factor(3000101, 4, 1, "gp2"),
    ];

    const breakdown = calculateExpectedStats(factors, { self: 0, gp1: 0, gp2: 0 });

    // Speed blue level 1: 70% per inheritance, 91% across two events.
    // Initial +5, mid-run 0.91 * 5.5 = 5.005.
    assert.ok(Math.abs(breakdown.statOwners.speed.direct - 10.005) < 1e-9);
    assert.ok(Math.abs(breakdown.statOwners.speed.gp - 11.187) < 1e-9);
    assert.ok(Math.abs(breakdown.statGains.speed - 21.192) < 1e-9);

    // URA Finale scenario level 1: 3% per inheritance, 40 total split across speed/stamina.
    assert.ok(Math.abs(breakdown.statOwners.stamina.gp - 1.182) < 1e-9);
    assert.ok(Math.abs(breakdown.statOwners.stamina.direct) < 1e-9);

    for (const stat of ["speed", "stamina", "power", "guts", "wit"] as const) {
        assert.ok(Math.abs(
            breakdown.statOwners[stat].direct
            + breakdown.statOwners[stat].gp
            - breakdown.statGains[stat],
        ) < 1e-9);
    }
});

test("Expected stats use affinity for mid-run chance but not initial blue stats", () => {
    const factors = [factor(201, 1, 1, "self")];

    const noAffinity = calculateExpectedStats(factors, { self: 0, gp1: 0, gp2: 0 });
    const withAffinity = calculateExpectedStats(factors, { self: 100, gp1: 0, gp2: 0 });

    assert.ok(Math.abs(noAffinity.statSources.stamina.blueInitial - 5) < 1e-9);
    assert.ok(Math.abs(withAffinity.statSources.stamina.blueInitial - 5) < 1e-9);
    assert.ok(withAffinity.statSources.stamina.blueMid > noAffinity.statSources.stamina.blueMid);
});
