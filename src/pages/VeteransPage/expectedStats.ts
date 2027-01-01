import { calculateSparkChance, FactorItem } from "../../data/VeteransHelper";

export type StatKey = "speed" | "stamina" | "power" | "guts" | "wit";

export const STAT_KEYS: StatKey[] = ["speed", "stamina", "power", "guts", "wit"];

export const STAT_LABELS: Record<StatKey, string> = {
    speed: "Speed",
    stamina: "Stamina",
    power: "Power",
    guts: "Guts",
    wit: "Wit",
};

export type StatGainSource = "blueInitial" | "blueMid" | "race" | "scenario";

export type StatSourceBreakdown = Record<StatGainSource, number>;

export type StatGainOwner = "direct" | "gp";

export type StatOwnerBreakdown = Record<StatGainOwner, number>;

export type StatGainBreakdown = Record<StatKey, number>;

export type StatSourceBreakdownMap = Record<StatKey, StatSourceBreakdown>;

export type StatOwnerBreakdownMap = Record<StatKey, StatOwnerBreakdown>;

export type ExpectedStatsBreakdown = {
    statGains: StatGainBreakdown;
    statSources: StatSourceBreakdownMap;
    statOwners: StatOwnerBreakdownMap;
};

// Fallback affinities for My Veterans cards when no Main Uma is selected.
// These are roughly typical parent/GP affinities and keep expected spark chances
// in a realistic range instead of treating every card as 0 affinity.
export const AVERAGE_DIRECT_PARENT_AFFINITY = 50;
export const AVERAGE_GP_AFFINITY = 15;

// Guide inheritance stat table:
// - Blue initial +5/+12/+21, mid-run 1-10 / 1-16 / 1-28.
// - G1 race sparks roll 3/6/9.
// - Scenario sparks roll 10/20/30 for two stats.
const BLUE_INITIAL_STATS = [5, 12, 21];
const BLUE_MID_RUN_STATS = [5.5, 8.5, 14.5];
const RACE_MID_RUN_STATS = 6;
const SCENARIO_MID_RUN_STATS = 40;

const BLUE_STAT_BY_KEY: Record<number, StatKey> = {
    1: "speed",
    2: "stamina",
    3: "power",
    4: "guts",
    5: "wit",
};

// G1 race factor stats from GameTora's G1 race spark list.
const RACE_STAT_BY_KEY: Record<number, StatKey[]> = {
    10001: ["power"], // February Stakes
    10002: ["speed"], // Takamatsunomiya Kinen
    10003: ["guts"], // Osaka Hai
    10004: ["guts"], // Oka Sho
    10005: ["power"], // Satsuki Sho
    10006: ["stamina"], // Tenno Sho (Spring)
    10007: ["speed", "power"], // NHK Mile Cup
    10008: ["speed", "power"], // Victoria Mile
    10009: ["stamina"], // Japanese Oaks
    10010: ["guts"], // Tokyo Yushun (Japanese Derby)
    10011: ["speed"], // Yasuda Kinen
    10012: ["guts"], // Takarazuka Kinen
    10013: ["speed"], // Sprinters Stakes
    10014: ["wit"], // Shuka Sho
    10015: ["stamina"], // Kikuka Sho
    10016: ["speed"], // Tenno Sho (Autumn)
    10017: ["stamina"], // Queen Elizabeth II Cup
    10018: ["speed"], // Mile Championship
    10019: ["stamina"], // Japan Cup
    10020: ["power"], // Champions Cup
    10021: ["speed", "power"], // Hanshin Juvenile Fillies
    10022: ["speed", "guts"], // Asahi Hai Futurity Stakes
    10023: ["guts"], // Arima Kinen
    10024: ["speed", "stamina"], // Hopeful Stakes
    10025: ["power"], // Teio Sho
    10026: ["power"], // Japan Dirt Derby
    10027: ["speed", "guts"], // JBC Ladies' Classic
    10028: ["power", "guts"], // JBC Sprint
    10029: ["stamina", "guts"], // JBC Classic
    10030: ["power"], // Tokyo Daishoten
    10031: ["wit"], // M.C. Nambu Hai
    10032: ["speed"], // Kashiwa Kinen
    10033: ["power"], // Zen-Nippon Junior Yushun
    10034: ["wit"], // Kawasaki Kinen
};

// Scenario factor stat pairs from the same GameTora data.
const SCENARIO_STAT_BY_KEY: Record<number, StatKey[]> = {
    30001: ["speed", "stamina"], // URA Finale
    30002: ["power", "wit"], // Unity Cup
    30003: ["stamina", "guts"], // TS Climax / Trackblazer
    30004: ["speed", "guts"], // Our Grand Concert
    30005: ["speed", "power"], // Grand Masters
};

const starIndex = (level: number): number =>
    Math.min(3, Math.max(1, Math.trunc(level))) - 1;

export const createEmptyExpectedStats = (): ExpectedStatsBreakdown => ({
    statGains: {
        speed: 0,
        stamina: 0,
        power: 0,
        guts: 0,
        wit: 0,
    },
    statSources: Object.fromEntries(
        STAT_KEYS.map(stat => [
            stat,
            { blueInitial: 0, blueMid: 0, race: 0, scenario: 0 },
        ]),
    ) as StatSourceBreakdownMap,
    statOwners: Object.fromEntries(
        STAT_KEYS.map(stat => [
            stat,
            { direct: 0, gp: 0 },
        ]),
    ) as StatOwnerBreakdownMap,
});

export const addExpectedStatsForFactors = (
    breakdown: ExpectedStatsBreakdown,
    factors: FactorItem[],
    tree: Record<FactorItem["sourceSlot"], number>,
): void => {
    const addStat = (
        stat: StatKey,
        source: StatGainSource,
        owner: StatGainOwner,
        amount: number,
    ) => {
        if (!Number.isFinite(amount) || amount === 0) return;
        breakdown.statGains[stat] += amount;
        breakdown.statSources[stat][source] += amount;
        breakdown.statOwners[stat][owner] += amount;
    };

    for (const factor of factors) {
        const perInheritance = calculateSparkChance(
            factor.category,
            factor.factorId,
            factor.level,
            tree[factor.sourceSlot],
        );
        if (perInheritance === null) continue;

        // A full run has two inheritance events. Spark stat rolls happen once per event.
        const runChance = 1 - (1 - perInheritance / 100) ** 2;
        const owner: StatGainOwner = factor.sourceSlot === "self" ? "direct" : "gp";

        if (factor.category === 1) {
            const aptitudeKey = Math.floor(factor.factorId / 100);
            const stat = BLUE_STAT_BY_KEY[aptitudeKey];
            if (stat) {
                const index = starIndex(factor.level);
                addStat(stat, "blueInitial", owner, BLUE_INITIAL_STATS[index] ?? 0);
                addStat(stat, "blueMid", owner, runChance * (BLUE_MID_RUN_STATS[index] ?? 0));
            }
            continue;
        }

        if (factor.category !== 4) continue;

        const factorKey = Math.floor(factor.factorId / 100);
        if (String(factor.factorId).startsWith("3")) {
            const mappedStats = SCENARIO_STAT_BY_KEY[factorKey];
            const stats = mappedStats ?? STAT_KEYS;
            const perStat = mappedStats
                ? SCENARIO_MID_RUN_STATS / mappedStats.length
                : SCENARIO_MID_RUN_STATS / STAT_KEYS.length;
            for (const stat of stats) {
                addStat(stat, "scenario", owner, runChance * perStat);
            }
        } else {
            const mappedStats = RACE_STAT_BY_KEY[factorKey];
            const stats = mappedStats ?? STAT_KEYS;
            const perStat = mappedStats
                ? RACE_MID_RUN_STATS
                : RACE_MID_RUN_STATS / STAT_KEYS.length;
            for (const stat of stats) {
                addStat(stat, "race", owner, runChance * perStat);
            }
        }
    }
};

export const calculateExpectedStats = (
    factors: FactorItem[],
    tree: Record<FactorItem["sourceSlot"], number>,
): ExpectedStatsBreakdown => {
    const breakdown = createEmptyExpectedStats();
    addExpectedStatsForFactors(breakdown, factors, tree);
    return breakdown;
};
