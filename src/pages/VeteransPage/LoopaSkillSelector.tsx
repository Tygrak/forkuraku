import { useMemo } from "react";
import { Form } from "react-bootstrap";
import { getGuaranteedCardSkills } from "../../data/GameToraCharacterSkills";
import { getLoopaSkillPresets } from "./customScoring";
import { SkillSparkStyle } from "./types";
import "./VeteransPage.css";

type LoopaSkillSelectorProps = {
    style: SkillSparkStyle;
    selected: number[];
    targetCardId?: number | null;
    onChange: (keys: number[]) => void;
};

const LoopaSkillSelector = ({
    style,
    selected,
    targetCardId = null,
    onChange,
}: LoopaSkillSelectorProps) => {
    const options = useMemo(() => getLoopaSkillPresets(style), [style]);
    const targetGuaranteedSkills = useMemo(
        () => targetCardId === null ? new Set<string>() : getGuaranteedCardSkills(targetCardId),
        [targetCardId],
    );
    const selectedSet = new Set(selected);

    const toggle = (key: number) => {
        onChange(selectedSet.has(key)
            ? selected.filter(value => value !== key)
            : [...selected, key]);
    };

    return (
        <div className="loopa-skill-selector">
            {options.map(option => {
                const isTargetGuaranteed = targetGuaranteedSkills.has(option.label);
                const checked = isTargetGuaranteed || selectedSet.has(option.key);

                return (
                    <Form.Check
                        key={option.key}
                        type="checkbox"
                        id={`loopa-skill-${style}-${option.key}`}
                        className={`loopa-skill-option${isTargetGuaranteed ? " is-target-guaranteed" : ""}`}
                        checked={checked}
                        disabled={isTargetGuaranteed}
                        onChange={() => toggle(option.key)}
                        label={
                            <>
                                <span className="custom-score-tier-badge">{option.tier}</span>
                                <span className="loopa-skill-name">{option.label}</span>
                                {isTargetGuaranteed && (
                                    <span className="loopa-skill-target-tag">Target native</span>
                                )}
                            </>
                        }
                    />
                );
            })}
        </div>
    );
};

export default LoopaSkillSelector;
