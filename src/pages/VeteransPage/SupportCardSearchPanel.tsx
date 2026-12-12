import { useEffect, useMemo, useState } from "react";
import { Alert, Button, Form, Modal } from "react-bootstrap";
import AssetLoader from "../../data/AssetLoader";
import UMDatabaseWrapper from "../../data/UMDatabaseWrapper";
import supportCardMetadata from "../../data/supportCardMetadata.json";
import {
    searchUmaMoeSupportCards,
    UmaMoeSupportCardMatch,
} from "./umaMoeSearch";
import "./VeteransPage.css";

type Props = {
    umaMoeApiKey: string;
    onOpenSettings: () => void;
};

type SupportCardTypeKey = "speed" | "stamina" | "power" | "guts" | "wisdom" | "friend" | "group";

type SupportCardMetadata = {
    rarity: number;
    type: SupportCardTypeKey;
};

type SupportCardOption = {
    id: number;
    name: string;
    rarity: number;
    type: SupportCardTypeKey | null;
};

const SUPPORT_METADATA = supportCardMetadata as Record<string, SupportCardMetadata>;

const SUPPORT_TYPES: Array<{ key: SupportCardTypeKey; label: string; title: string }> = [
    { key: "speed", label: "Speed", title: "Speed" },
    { key: "stamina", label: "Stamina", title: "Stamina" },
    { key: "power", label: "Power", title: "Power" },
    { key: "guts", label: "Guts", title: "Guts" },
    { key: "wisdom", label: "Wit", title: "Wit" },
    { key: "friend", label: "Friend", title: "Friend / Pal" },
    { key: "group", label: "Group", title: "Group" },
];

const SUPPORT_RARITIES: Array<{ value: number; label: string }> = [
    { value: 1, label: "R" },
    { value: 2, label: "SR" },
    { value: 3, label: "SSR" },
];

const getRarityLabel = (rarity: number): string =>
    SUPPORT_RARITIES.find(option => option.value === rarity)?.label ?? "?";

const getTypeLabel = (type: SupportCardTypeKey | null): string =>
    SUPPORT_TYPES.find(option => option.key === type)?.label ?? "Other";

const SupportCardSearchPanel = ({ umaMoeApiKey, onOpenSettings }: Props) => {
    const [selectedCardId, setSelectedCardId] = useState<number | null>(null);
    const [pickerOpen, setPickerOpen] = useState(false);
    const [search, setSearch] = useState("");
    const [selectedTypes, setSelectedTypes] = useState<SupportCardTypeKey[]>(
        () => SUPPORT_TYPES.map(option => option.key),
    );
    const [selectedRarities, setSelectedRarities] = useState<number[]>([3]);
    const [results, setResults] = useState<UmaMoeSupportCardMatch[]>([]);
    const [total, setTotal] = useState("0");
    const [searchedCardId, setSearchedCardId] = useState<number | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [copiedId, setCopiedId] = useState("");

    const options = useMemo<SupportCardOption[]>(() =>
        Object.values(UMDatabaseWrapper.supportCards)
            .filter(card => Number.isFinite(card.id) && !!card.name)
            .map(card => {
                const meta = SUPPORT_METADATA[String(card.id)];
                return {
                    id: card.id,
                    name: card.name,
                    rarity: meta?.rarity ?? Math.floor(card.id / 10000),
                    type: meta?.type ?? null,
                };
            })
            .sort((a, b) => a.name.localeCompare(b.name)),
    []);

    const selectedOption = options.find(option => option.id === selectedCardId);

    const filteredOptions = useMemo(() => {
        const query = search.trim().toLowerCase();
        const typeSet = new Set(selectedTypes);
        const raritySet = new Set(selectedRarities);

        return options.filter(option => {
            if (!raritySet.has(option.rarity)) return false;
            if (!option.type || !typeSet.has(option.type)) return false;
            return !query || option.name.toLowerCase().includes(query);
        });
    }, [options, search, selectedTypes, selectedRarities]);

    useEffect(() => {
        if (selectedCardId === null) return;

        const meta = SUPPORT_METADATA[String(selectedCardId)];
        const rarity = meta?.rarity ?? Math.floor(selectedCardId / 10000);
        if (
            !meta
            || !selectedTypes.includes(meta.type)
            || !selectedRarities.includes(rarity)
        ) {
            setSelectedCardId(null);
            setResults([]);
            setSearchedCardId(null);
            setTotal("0");
            setCopiedId("");
        }
    }, [selectedCardId, selectedTypes, selectedRarities]);

    const toggleType = (type: SupportCardTypeKey) => {
        setSelectedTypes(current => current.includes(type)
            ? current.filter(value => value !== type)
            : [...current, type]);
    };

    const toggleRarity = (rarity: number) => {
        setSelectedRarities(current => current.includes(rarity)
            ? current.filter(value => value !== rarity)
            : [...current, rarity]);
    };

    const selectCard = (cardId: number) => {
        setSelectedCardId(cardId);
        setResults([]);
        setSearchedCardId(null);
        setTotal("0");
        setError("");
        setCopiedId("");
        setPickerOpen(false);
    };

    const runSearch = async () => {
        if (selectedCardId === null) return;

        setLoading(true);
        setError("");
        setCopiedId("");
        setSearchedCardId(selectedCardId);

        try {
            const result = await searchUmaMoeSupportCards(selectedCardId, umaMoeApiKey, 10);
            setResults(result.matches);
            setTotal(result.total);
        } catch (err) {
            setResults([]);
            setSearchedCardId(null);
            setError(err instanceof Error ? err.message : String(err));
        } finally {
            setLoading(false);
        }
    };

    const copyId = async (accountId: string) => {
        try {
            await navigator.clipboard.writeText(accountId);
            setCopiedId(accountId);
        } catch {
            // Clipboard access can be unavailable; leave the label unchanged.
        }
    };

    return (
        <section className="vet-panel-card vet-support-card-search">
            <div className="vet-panel-header">
                <div>
                    <h2 className="vet-panel-title">Support card search</h2>
                    <p className="vet-best-combo-description">
                        Find trainers sharing a max-limit-break support card who can still accept friend
                        requests. Shows up to 10 trainers.
                    </p>
                </div>
            </div>

            <div className="support-card-search-controls">
                <div className="support-card-search-field">
                    <label className="best-combo-label" htmlFor="support-card-select">
                        Support card
                    </label>
                    <button
                        id="support-card-select"
                        type="button"
                        className="support-card-trigger"
                        onClick={() => {
                            setSearch("");
                            setPickerOpen(true);
                        }}
                        aria-haspopup="dialog"
                    >
                        {selectedOption ? (
                            <>
                                <img
                                    className="support-card-trigger-img"
                                    src={AssetLoader.getSupportCardIcon(selectedOption.id)}
                                    alt=""
                                    onError={event => { (event.currentTarget as HTMLImageElement).style.opacity = "0"; }}
                                />
                                <span className="support-card-trigger-text">
                                    <span className="support-card-trigger-name">{selectedOption.name}</span>
                                    <span className="support-card-trigger-meta">
                                        {getRarityLabel(selectedOption.rarity)}
                                        {" · "}
                                        {getTypeLabel(selectedOption.type)}
                                    </span>
                                </span>
                            </>
                        ) : (
                            <span className="support-card-placeholder">Select a support card...</span>
                        )}
                        <span className="support-card-caret" aria-hidden="true">{"\u25BE"}</span>
                    </button>
                </div>

                <Button
                    variant="primary"
                    onClick={() => { void runSearch(); }}
                    disabled={selectedCardId === null || loading || !umaMoeApiKey.trim()}
                >
                    {loading ? "Searching..." : "Search 10 trainers"}
                </Button>
            </div>

            {!umaMoeApiKey.trim() && (
                <Alert variant="info" className="support-card-api-warning">
                    Add a uma.moe API key in Settings to search support cards.
                    <Button
                        size="sm"
                        variant="outline-info"
                        className="support-card-settings-button"
                        onClick={onOpenSettings}
                    >
                        Open Settings
                    </Button>
                </Alert>
            )}

            {error && (
                <Alert variant="danger" dismissible onClose={() => setError("")}>
                    {error}
                </Alert>
            )}

            {searchedCardId !== null && !loading && !error && (
                <div className="support-card-results">
                    <div className="support-card-results-header">
                        <h3 className="best-combo-results-title">Trainers</h3>
                        <span className="best-combo-results-count">
                            Showing {results.length} of up to 10
                            {total && total !== "0" ? ` · ${total} matching trainers` : ""}
                        </span>
                    </div>

                    {results.length === 0 ? (
                        <Alert variant="warning" className="mb-0">
                            No trainers with this MLB support card are currently available for a friend
                            request.
                        </Alert>
                    ) : (
                        <div className="support-card-result-list">
                            {results.map(match => (
                                <div className="support-card-result" key={match.accountId}>
                                    <img
                                        className="support-card-result-img"
                                        src={AssetLoader.getSupportCardIcon(match.supportCardId)}
                                        alt=""
                                        onError={event => { (event.currentTarget as HTMLImageElement).style.opacity = "0"; }}
                                    />
                                    <div className="support-card-result-main">
                                        <div className="support-card-result-name">
                                            {match.trainerName}
                                        </div>
                                        <div className="support-card-result-meta">
                                            <button
                                                type="button"
                                                className="vet-badge friend-code vet-friend-code-button"
                                                title="Copy friend code"
                                                onClick={() => { void copyId(match.accountId); }}
                                            >
                                                {copiedId === match.accountId
                                                    ? "Copied!"
                                                    : `ID ${match.accountId}`}
                                            </button>
                                            <span>
                                                {match.followerNum === null
                                                    ? "Followers unknown"
                                                    : `${match.followerNum.toLocaleString()} followers`}
                                            </span>
                                            <span className="support-card-result-badge">MLB</span>
                                            <span className="support-card-result-badge open">
                                                Open friend slots
                                            </span>
                                        </div>
                                    </div>
                                    <div className="support-card-result-actions">
                                        <a
                                            className="support-card-profile-link"
                                            href={`https://uma.moe/profile/${match.accountId}`}
                                            target="_blank"
                                            rel="noreferrer"
                                        >
                                            Profile
                                        </a>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}

            <Modal show={pickerOpen} onHide={() => setPickerOpen(false)} size="lg" scrollable>
                <Modal.Header closeButton>
                    <Modal.Title>Select support card</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <div className="support-card-filters support-card-filters--modal">
                        <div className="support-card-filter-row">
                            <span className="best-combo-label">Card type</span>
                            <div className="best-combo-chip-row">
                                {SUPPORT_TYPES.map(option => (
                                    <button
                                        key={option.key}
                                        type="button"
                                        className={`best-combo-chip${selectedTypes.includes(option.key) ? " active" : ""}`}
                                        title={option.title}
                                        aria-pressed={selectedTypes.includes(option.key)}
                                        onClick={() => toggleType(option.key)}
                                    >
                                        {option.label}
                                    </button>
                                ))}
                            </div>
                        </div>
                        <div className="support-card-filter-row">
                            <span className="best-combo-label">Rarity</span>
                            <div className="best-combo-chip-row">
                                {SUPPORT_RARITIES.map(option => (
                                    <button
                                        key={option.value}
                                        type="button"
                                        className={`best-combo-chip${selectedRarities.includes(option.value) ? " active" : ""}`}
                                        aria-pressed={selectedRarities.includes(option.value)}
                                        onClick={() => toggleRarity(option.value)}
                                    >
                                        {option.label}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>
                    <Form.Control
                        size="sm"
                        placeholder="Search support cards..."
                        value={search}
                        onChange={event => setSearch(event.target.value)}
                        className="mb-3"
                        autoFocus
                    />
                    <div className="support-card-grid">
                        {filteredOptions.map(option => {
                            const isSelected = selectedCardId === option.id;
                            return (
                                <button
                                    key={option.id}
                                    type="button"
                                    className={`support-card-option${isSelected ? " selected" : ""}`}
                                    onClick={() => selectCard(option.id)}
                                >
                                    <img
                                        src={AssetLoader.getSupportCardIcon(option.id)}
                                        alt=""
                                        onError={event => { (event.currentTarget as HTMLImageElement).style.opacity = "0"; }}
                                    />
                                    <span className="support-card-option-text">
                                        <span className="support-card-option-name">{option.name}</span>
                                        <span className="support-card-option-meta">
                                            {getRarityLabel(option.rarity)}
                                            {" · "}
                                            {getTypeLabel(option.type)}
                                        </span>
                                    </span>
                                </button>
                            );
                        })}
                        {filteredOptions.length === 0 && (
                            <div className="text-muted">No support cards found.</div>
                        )}
                    </div>
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setPickerOpen(false)}>
                        Cancel
                    </Button>
                </Modal.Footer>
            </Modal>
        </section>
    );
};

export default SupportCardSearchPanel;
