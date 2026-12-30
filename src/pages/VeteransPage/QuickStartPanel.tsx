import { useEffect, useMemo, useState } from "react";
import { Alert, Button, ButtonGroup, Form } from "react-bootstrap";
import { getAptitudeOption } from "./bestCombo";
import {
    TRACK_PINK_PRESETS,
    SKILL_SPARK_STYLE_DEFINITIONS,
    createGpPinkMultipliers,
    createPinkPresetMultipliers,
    getLoopaSkillPresets,
} from "./customScoring";
import LoopaSkillSelector from "./LoopaSkillSelector";
import ParentCharacterFilter from "./ParentCharacterFilter";
import PinkSparkSelector from "./PinkSparkSelector";
import TargetUmaPicker from "./TargetUmaPicker";
import { buildQuickStartPlan, getQuickStartDirectPinkKeys } from "./quickStartPlan";
import {
    nextQuickStartPresetId,
    QuickStartMode,
    QuickStartRequest,
} from "./quickStart";
import {
    loadQuickStartState,
    QuickStartRememberedState,
    saveQuickStartState,
} from "./quickStartStorage";
import { loadLastTargetUma } from "./targetOptions";
import { CustomScoringConfig, PinkPresetKey, SkillSparkStyle, Veteran } from "./types";
import "./VeteransPage.css";

type Props = {
    veterans: Veteran[];
    veteransLoading: boolean;
    customScoringConfig: CustomScoringConfig;
    umaMoeApiKey: string;
    onSearch: (request: QuickStartRequest) => void;
    onUploadVeterans: () => void;
    onOpenSettings: () => void;
    onOpenVeterans: () => void;
};

const QuickStartPanel = ({
    veterans,
    veteransLoading,
    customScoringConfig,
    umaMoeApiKey,
    onSearch,
    onUploadVeterans,
    onOpenSettings,
    onOpenVeterans,
}: Props) => {
    const [initialState] = useState<QuickStartRememberedState>(() => {
        const defaultPinkPreset = customScoringConfig.pinkPreset === "custom"
            || customScoringConfig.pinkPreset === "generic"
            || customScoringConfig.pinkPreset === "generic-gp"
            ? "turf-medium"
            : customScoringConfig.pinkPreset;
        const defaultSkillSparkStyle = customScoringConfig.skillSparkStyle;

        return loadQuickStartState({
            mode: "parent",
            useUmaMoe: false,
            targetCardId: loadLastTargetUma(),
            forcedParent1: [],
            forcedParent2: [],
            pinkPreset: defaultPinkPreset,
            skillSparkStyle: defaultSkillSparkStyle,
            autoStyleSparks: true,
            directPinkKeys: getQuickStartDirectPinkKeys(
                defaultPinkPreset,
                true,
                defaultSkillSparkStyle,
            ),
            guaranteedSkillKeys: [],
        });
    });

    const [mode, setMode] = useState<QuickStartMode>(initialState.mode);
    const [useUmaMoe, setUseUmaMoe] = useState(initialState.useUmaMoe);
    const [targetCardId, setTargetCardId] = useState<number | null>(initialState.targetCardId);
    const [forcedParent1, setForcedParent1] = useState<number[]>(initialState.forcedParent1);
    const [forcedParent2, setForcedParent2] = useState<number[]>(initialState.forcedParent2);
    const [pinkPreset, setPinkPreset] = useState<PinkPresetKey>(initialState.pinkPreset);
    const [skillSparkStyle, setSkillSparkStyle] = useState<SkillSparkStyle>(initialState.skillSparkStyle);
    const [autoStyleSparks, setAutoStyleSparks] = useState(initialState.autoStyleSparks);
    const [directPinkKeys, setDirectPinkKeys] = useState<number[]>(initialState.directPinkKeys);
    const [guaranteedSkillKeys, setGuaranteedSkillKeys] = useState<number[]>(initialState.guaranteedSkillKeys);

    useEffect(() => {
        saveQuickStartState({
            mode,
            useUmaMoe,
            targetCardId,
            forcedParent1,
            forcedParent2,
            pinkPreset,
            skillSparkStyle,
            autoStyleSparks,
            directPinkKeys,
            guaranteedSkillKeys,
        });
    }, [
        mode,
        useUmaMoe,
        targetCardId,
        forcedParent1,
        forcedParent2,
        pinkPreset,
        skillSparkStyle,
        autoStyleSparks,
        directPinkKeys,
        guaranteedSkillKeys,
    ]);

    const plan = useMemo(
        () => buildQuickStartPlan(targetCardId, pinkPreset, skillSparkStyle, autoStyleSparks),
        [targetCardId, pinkPreset, skillSparkStyle, autoStyleSparks],
    );
    const hasStyleAptitudePreset = skillSparkStyle !== "debuffer";

    const handleSearch = () => {
        if (!plan || targetCardId === null) return;

        const scoring: CustomScoringConfig = {
            ...customScoringConfig,
            mode: mode === "gp" ? "grandparent" : "parent",
            pinkPreset,
            pinkMultipliers: createPinkPresetMultipliers(pinkPreset, skillSparkStyle),
            gpPinkMultipliers: createGpPinkMultipliers(pinkPreset, skillSparkStyle),
            skillSparkStyle,
        };

        onSearch({
            preset: {
                id: nextQuickStartPresetId(),
                mode,
                targetCardId,
                useUmaMoe,
                forcedParent1,
                forcedParent2,
                sAptitudeKeys: plan.aptitudeKeys,
                conditions: plan.conditions,
                pinkPreset,
                skillSparkStyle,
                directPinkKeys: mode === "gp" || mode === "loopa" ? directPinkKeys : [],
                guaranteedSkillKeys: mode === "loopa" ? guaranteedSkillKeys : [],
            },
            scoring,
            moeAptitudeFilters: plan.moeAptitudeFilters,
        });
    };

    const conditionText = plan?.conditions
        .map(condition => {
            const option = getAptitudeOption(condition.aptitudeKey);
            return `${option?.shortLabel ?? "Aptitude"} ${condition.min}★`;
        })
        .join(" · ");

    return (
        <section className="vet-panel-card vet-quick-start">
            <div className="vet-panel-header">
                <div>
                    <h2 className="vet-panel-title">Quick start</h2>
                    <p className="vet-best-combo-description">
                        Pick a target and track, then open the combo search with the build already configured.
                    </p>
                </div>
            </div>

            <div className="quick-start-roster">
                <span className="best-combo-hint">
                    {veteransLoading
                        ? "Loading stored veterans..."
                        : veterans.length > 0
                            ? `${veterans.length} veterans loaded.`
                            : "No veterans loaded."}
                </span>
                <Button size="sm" variant="outline-info" onClick={onUploadVeterans}>
                    {veterans.length > 0 ? "Replace veterans.json" : "Upload veterans.json"}
                </Button>
            </div>

            {veterans.length === 0 && !veteransLoading && (
                <Alert variant="info">
                    Upload a veterans.json file above, or load one from the veterans tab.
                    <div className="quick-start-actions">
                        <Button size="sm" variant="outline-info" onClick={onOpenSettings}>
                            Open Settings
                        </Button>
                        <Button size="sm" variant="outline-secondary" onClick={onOpenVeterans}>
                            Open My veterans
                        </Button>
                    </div>
                </Alert>
            )}

            <div className="quick-start-grid">
                <div className="quick-start-field">
                    <span className="best-combo-label">Searching for</span>
                    <ButtonGroup size="sm">
                        <Button
                            variant={mode === "parent" ? "primary" : "outline-secondary"}
                            onClick={() => setMode("parent")}
                        >
                            Parent
                        </Button>
                        <Button
                            variant={mode === "gp" ? "primary" : "outline-secondary"}
                            onClick={() => setMode("gp")}
                        >
                            GP
                        </Button>
                        <Button
                            variant={mode === "loopa" ? "primary" : "outline-secondary"}
                            onClick={() => setMode("loopa")}
                        >
                            Loopa
                        </Button>
                    </ButtonGroup>
                    <p className="best-combo-hint">
                        Parent searches Best combo. GP searches Best GP combo. Loopa searches Best Loopa combo
                        for expected T0–T4 skill sparks over 100 runs.
                    </p>
                </div>

                <div className="quick-start-field">
                    <label className="best-combo-label" htmlFor="quick-start-target">
                        Target Uma
                    </label>
                    <TargetUmaPicker
                        id="quick-start-target"
                        selected={targetCardId}
                        onChange={setTargetCardId}
                        title="Select target Uma"
                    />
                </div>

                <div className="quick-start-field">
                    <label className="best-combo-label" htmlFor="quick-start-track">
                        Track type
                    </label>
                    <Form.Select
                        id="quick-start-track"
                        size="sm"
                        value={pinkPreset}
                        onChange={event => {
                            const nextPreset = event.target.value as PinkPresetKey;
                            setPinkPreset(nextPreset);
                            setDirectPinkKeys(getQuickStartDirectPinkKeys(
                                nextPreset,
                                autoStyleSparks,
                                skillSparkStyle,
                            ));
                        }}
                    >
                        {TRACK_PINK_PRESETS.map(preset => (
                            <option key={preset.key} value={preset.key}>
                                {preset.label}
                            </option>
                        ))}
                    </Form.Select>
                </div>

                <div className="quick-start-field">
                    <label className="best-combo-label" htmlFor="quick-start-style">
                        Skill preset
                    </label>
                    <Form.Select
                        id="quick-start-style"
                        size="sm"
                        value={skillSparkStyle}
                        onChange={event => {
                            const nextStyle = event.target.value as SkillSparkStyle;
                            setSkillSparkStyle(nextStyle);
                            setDirectPinkKeys(getQuickStartDirectPinkKeys(
                                pinkPreset,
                                autoStyleSparks,
                                nextStyle,
                            ));
                            const nextSkillKeys = new Set(
                                getLoopaSkillPresets(nextStyle).map(preset => preset.key),
                            );
                            setGuaranteedSkillKeys(keys => keys.filter(key => nextSkillKeys.has(key)));
                        }}
                    >
                        {SKILL_SPARK_STYLE_DEFINITIONS.map(style => (
                            <option key={style.key} value={style.key}>
                                {style.label}
                            </option>
                        ))}
                    </Form.Select>
                    <Form.Check
                        type="switch"
                        id="quick-start-auto-style-sparks"
                        label="Auto-select style sparks"
                        checked={hasStyleAptitudePreset && autoStyleSparks}
                        disabled={!hasStyleAptitudePreset}
                        onChange={event => {
                            const enabled = event.target.checked;
                            setAutoStyleSparks(enabled);
                            setDirectPinkKeys(getQuickStartDirectPinkKeys(
                                pinkPreset,
                                enabled,
                                skillSparkStyle,
                            ));
                        }}
                    />
                    <p className="best-combo-hint">
                        {hasStyleAptitudePreset
                            ? "When enabled, adds the selected style aptitude to the S targets and direct-parent pink filters if it starts below A."
                            : "Debuffer has no running-style aptitude to auto-select."}
                    </p>
                </div>
            </div>

            <div className="quick-start-forced-parents">
                <div className="quick-start-field">
                    <span className="best-combo-label">Parent 1 must be one of</span>
                    <ParentCharacterFilter
                        veterans={veterans}
                        selected={forcedParent1}
                        onChange={setForcedParent1}
                        includeAllCharacters
                        selectionMode="card"
                        label="Parent 1"
                        title="Select Parent 1 costume"
                        excludedIds={forcedParent2}
                    />
                </div>
                <div className="quick-start-field">
                    <span className="best-combo-label">Parent 2 must be one of</span>
                    <ParentCharacterFilter
                        veterans={veterans}
                        selected={forcedParent2}
                        onChange={setForcedParent2}
                        includeAllCharacters
                        selectionMode="card"
                        label="Parent 2"
                        title="Select Parent 2 costume"
                        excludedIds={forcedParent1}
                    />
                </div>
            </div>

            {(mode === "gp" || mode === "loopa") && (
                <div className="quick-start-direct-pinks">
                    <span className="best-combo-label">Direct parent pink sparks allowed</span>
                    <PinkSparkSelector selected={directPinkKeys} onChange={setDirectPinkKeys} />
                    <p className="best-combo-hint">
                        Checks only each selected parent's own pink sparks, not its grandparents. Leave all
                        off to allow any pink spark.
                    </p>
                </div>
            )}

            {mode === "loopa" && (
                <div className="quick-start-direct-pinks">
                    <div className="best-combo-parent-requirements-header">
                        <span className="best-combo-label">Guaranteed learned every run</span>
                        <Button
                            size="sm"
                            variant="outline-secondary"
                            disabled={guaranteedSkillKeys.length === 0}
                            onClick={() => setGuaranteedSkillKeys([])}
                        >
                            Clear
                        </Button>
                    </div>
                    <LoopaSkillSelector
                        style={skillSparkStyle}
                        selected={guaranteedSkillKeys}
                        targetCardId={targetCardId}
                        onChange={setGuaranteedSkillKeys}
                    />
                    <p className="best-combo-hint">
                        T0–T4 skills for the selected preset. Checked skills skip the inherit roll; their
                        spawn chance still benefits from same-skill copies in the six-member lineage. Target
                        innate/awakening skills are always guaranteed.
                    </p>
                </div>
            )}

            <div className="quick-start-uma-moe">
                <Form.Check
                    type="switch"
                    id="quick-start-use-uma-moe"
                    label="Use uma.moe searches"
                    checked={useUmaMoe}
                    onChange={event => setUseUmaMoe(event.target.checked)}
                />
                <p className="best-combo-hint">
                    Automatically loads up to 3 pages of uma.moe parents. Requires an API key.
                </p>
                {useUmaMoe && !umaMoeApiKey.trim() && (
                    <p className="quick-start-warning">
                        Add a uma.moe API key in Settings.
                    </p>
                )}
            </div>

            {plan ? (
                <div className="quick-start-plan">
                    <div className="quick-start-plan-row">
                        <span>{plan.surface.option.label}</span>
                        <span className="quick-start-plan-value">
                            {plan.surface.baseGrade ?? "?"} → {plan.surface.startingGrade ?? "?"}
                            {plan.surface.conditionStars > 0 ? ` · ${plan.surface.conditionStars}★` : ""}
                        </span>
                    </div>
                    <div className="quick-start-plan-row">
                        <span>{plan.distance.option.label}</span>
                        <span className="quick-start-plan-value">
                            {plan.distance.baseGrade ?? "?"} → {plan.distance.startingGrade ?? "?"}
                            {plan.distance.conditionStars > 0 ? ` · ${plan.distance.conditionStars}★` : ""}
                        </span>
                    </div>
                    {plan.style && (
                        <div className="quick-start-plan-row">
                            <span>{plan.style.option.label}</span>
                            <span className="quick-start-plan-value">
                                {plan.style.baseGrade ?? "?"} → {plan.style.startingGrade ?? "?"}
                                {plan.style.conditionStars > 0 ? ` · ${plan.style.conditionStars}★` : ""}
                            </span>
                        </div>
                    )}
                    <div className="quick-start-plan-row">
                        <span>Lineage factor slots</span>
                        <span className="quick-start-plan-value">{plan.totalFactorSlots}/6</span>
                    </div>
                    {conditionText && (
                        <div className="quick-start-plan-row">
                            <span>Conditions</span>
                            <span className="quick-start-plan-value">{conditionText}</span>
                        </div>
                    )}
                    {!plan.surface.canReachAAtStart && (
                        <p className="quick-start-warning">
                            {plan.surface.option.label} can only reach {plan.surface.maxStartingGrade} at start.
                        </p>
                    )}
                    {!plan.distance.canReachAAtStart && (
                        <p className="quick-start-warning">
                            {plan.distance.option.label} can only reach {plan.distance.maxStartingGrade} at start.
                        </p>
                    )}
                    {plan.style && !plan.style.canReachAAtStart && (
                        <p className="quick-start-warning">
                            {plan.style.option.label} can only reach {plan.style.maxStartingGrade} at start.
                        </p>
                    )}
                    {plan.bestEffort && (
                        <p className="quick-start-warning">
                            Best fit: requirements were reduced to stay within the 6 lineage factor slots.
                        </p>
                    )}
                    <p className="best-combo-hint">
                        These aptitudes will be selected as the S targets.
                    </p>
                </div>
            ) : (
                <p className="best-combo-hint">
                    Select a target Uma to calculate its starting aptitudes.
                </p>
            )}

            <div className="quick-start-actions">
                <Button
                    variant="primary"
                    onClick={handleSearch}
                    disabled={!plan || veterans.length === 0}
                >
                    {mode === "loopa"
                        ? "Search Best Loopa combo"
                        : mode === "gp"
                            ? "Search Best GP combo"
                            : "Search Best combo"}
                </Button>
                {useUmaMoe && (
                    <span className="best-combo-hint">
                        uma.moe will load up to 3 pages automatically.
                    </span>
                )}
            </div>
        </section>
    );
};

export default QuickStartPanel;
