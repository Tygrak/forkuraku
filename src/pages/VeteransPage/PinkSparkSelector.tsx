import { PINK_TYPE_DEFINITIONS, PinkTypeDefinition } from "./customScoring";
import "./VeteransPage.css";

type PinkSparkSelectorProps = {
    selected: number[];
    onChange: (keys: number[]) => void;
};

const GROUP_LABELS: Record<PinkTypeDefinition["group"], string> = {
    surface: "Ground",
    distance: "Distance",
    style: "Strategy",
};

const GROUPS: Array<PinkTypeDefinition["group"]> = ["surface", "distance", "style"];

const PinkSparkSelector = ({ selected, onChange }: PinkSparkSelectorProps) => {
    const selectedSet = new Set(selected);

    const toggle = (key: number) => {
        onChange(selectedSet.has(key)
            ? selected.filter(value => value !== key)
            : [...selected, key]);
    };

    return (
        <div className="pink-spark-selector">
            {GROUPS.map(group => (
                <div className="pink-spark-group" key={group}>
                    <span className="best-combo-chip-group-label">{GROUP_LABELS[group]}</span>
                    <div className="best-combo-chip-row">
                        {PINK_TYPE_DEFINITIONS
                            .filter(definition => definition.group === group)
                            .map(definition => {
                                const key = Number(definition.key);
                                const active = selectedSet.has(key);
                                return (
                                    <button
                                        key={definition.key}
                                        type="button"
                                        className={`best-combo-chip${active ? " active" : ""}`}
                                        aria-pressed={active}
                                        onClick={() => toggle(key)}
                                    >
                                        {definition.label}
                                    </button>
                                );
                            })}
                    </div>
                </div>
            ))}
        </div>
    );
};

export default PinkSparkSelector;
