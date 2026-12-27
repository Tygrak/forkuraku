export type Veteran = {
    trained_chara_id: number;
    use_type: number;
    card_id: number;
    name: string | null;
    fans: number;
    rank_score: number;
    rank: number;
    succession_num: number;
    is_locked: number;
    rarity: number;
    talent_level: number;
    chara_grade: number;
    running_style: number;
    nickname_id: number;
    wins: number;
    speed: number;
    stamina: number;
    pow?: number;
    power?: number;
    guts: number;
    wiz: number;
    proper_distance_short: number;
    proper_distance_mile: number;
    proper_distance_middle: number;
    proper_distance_long: number;
    proper_ground_turf: number;
    proper_ground_dirt: number;
    proper_running_style_nige: number;
    proper_running_style_senko: number;
    proper_running_style_sashi: number;
    proper_running_style_oikomi: number;
    skill_array: Array<{
        skill_id: number;
        level: number;
    }>;
    support_card_list: Array<{
        position: number;
        support_card_id: number;
        exp: number;
        limit_break_count: number;
    }>;
    is_saved: number;
    race_result_list: Array<{
        turn: number;
        program_id: number;
        weather: number;
        ground_condition: number;
        running_style: number;
        result_rank: number;
    }>;
    win_saddle_id_array: number[];
    nickname_id_array: number[];
    factor_id_array: number[];
    factor_info_array: Array<{
        factor_id: number;
        level: number;
    }>;
    succession_chara_array: Array<{
        position_id: number;
        card_id: number;
        rank: number;
        rarity: number;
        talent_level: number;
        factor_id_array: number[];
        factor_info_array: Array<{
            factor_id: number;
            level: number;
        }>;
        win_saddle_id_array: number[];
        owner_viewer_id: number;
        user_info_summary: object | null;
    }>;
    succession_history_array: string[];
    scenario_id: number;
    create_time: string;
    uma_moe_account_id?: string;
    uma_moe_trainer_name?: string;
};

export type FilterType = 'Legacy' | 'Total';

export type BaseFilter = {
    id: string;
    type: FilterType;
    stat: string;
    stars: number;
    stats?: string[];
    starOptions?: number[];
};

export type BluesFilter = BaseFilter;
export type AptitudeFilter = BaseFilter;
export type UniquesFilter = BaseFilter;
export type RacesFilter = BaseFilter;
export type SkillsFilter = BaseFilter;

export type SortOption = 'date' | 'none' | 'blues' | 'total_common' | 'total_skills' | 'legacy_common' | 'legacy_skills' | 'score' | 'affinity' | 'custom';
export type SortDirection = 'asc' | 'desc';
export type SparkDisplayMode = 'separate' | 'combined' | 'gp';

export type StarWeights = [number, number, number];

export type CustomScoreMode = 'parent' | 'grandparent';
export type SkillSparkStyle = 'front' | 'pace' | 'late' | 'end' | 'debuffer';
export type PinkPresetKey =
    | 'custom'
    | 'generic'
    | 'generic-gp'
    | 'turf-sprint'
    | 'dirt-sprint'
    | 'turf-mile'
    | 'dirt-mile'
    | 'turf-medium'
    | 'dirt-medium'
    | 'turf-long'
    | 'dirt-long';

export type CustomScoringConfig = {
    configVersion: number;
    mode: CustomScoreMode;
    parentSelfMultiplier: number;
    blueWeights: StarWeights;
    blueMultipliers: Record<string, number>;
    pinkWeights: StarWeights;
    pinkMultipliers: Record<string, number>;
    /** Pink multipliers applied to the veteran's two parents (succession GP slots). */
    gpPinkMultipliers: Record<string, number>;
    pinkPreset: PinkPresetKey;
    uniqueWeights: StarWeights;
    scenarioPointsPerStar: number;
    affinityMinMultiplier: number;
    affinityMaxMultiplier: number;
    skillSparkStyle: SkillSparkStyle;
    skillSparkWeights: Record<SkillSparkStyle, Record<string, StarWeights>>;
    /** Flatten 1★/2★/3★ differences so having listed skills matters more than star quality. */
    skillSparkFlatScoring: boolean;
    /** Points deducted for each pink spark of a running style other than the active preset style. */
    otherStylePinkPenalty: number;
};

export type OptimizerConfig = {
    bluesWeight: number;
    aptWeight: number;
    uniqueWeight: number;
    skillWeight: number;
    scenarioWeight: number;
    highValueSkills: number[];
    highValueSkillBonus: number;
    highValueSkillSparks: number[];
    highValueSkillSparkWeight: number;
};

export const getFilterStats = (filter: BaseFilter): string[] => {
    if (filter.stats && filter.stats.length > 0) {
        return filter.stats;
    }
    return filter.stat ? [filter.stat] : [];
};

export const getFilterStarOptions = (filter: BaseFilter): number[] => {
    if (filter.starOptions && filter.starOptions.length > 0) {
        return filter.starOptions;
    }
    return Number.isFinite(filter.stars) ? [filter.stars] : [];
};
