import { useState, useEffect, useCallback } from "react";
import { useFreighter } from "../hooks/useFreighter";
import {
    COUNTER_CONTRACT_ID,
    getCount,
    increment,
    decrement,
} from "../lib/contract";
import { explorerTxLink, explorerLink } from "../lib/stellar";
import "./CounterContract.css";

export function CounterContract() {
    const { status, address } = useFreighter();
    const connected = status === "connected" && !!address;

    const [count, setCount] = useState(null);
    const [loading, setLoading] = useState(false);
    const [txState, setTxState] = useState("idle"); // idle | signing | success | error
    const [errorMsg, setErrorMsg] = useState(null);
    const [lastTxHash, setLastTxHash] = useState(null);

    const fetchCount = useCallback(async () => {
        if (!connected || !address || !COUNTER_CONTRACT_ID) return;
        setLoading(true);
        try {
            setCount(await getCount(address));
        } catch {
            setCount(null);
        } finally {
            setLoading(false);
        }
    }, [connected, address]);

    useEffect(() => {
        fetchCount();
    }, [fetchCount]);

    const handleAction = async (action) => {
        if (!address) return;
        setTxState("signing");
        setErrorMsg(null);
        setLastTxHash(null);
        try {
            const result = await action(address);
            setCount(result.count);
            setLastTxHash(result.txHash);
            setTxState("success");
            setTimeout(() => setTxState("idle"), 5000);
        } catch (err) {
            setErrorMsg(err instanceof Error ? err.message : "Bilinmeyen hata");
            setTxState("error");
            setTimeout(() => setTxState("idle"), 4000);
        }
    };

    const busy = txState === "signing";

    // Sözleşme ID'si yoksa kurulum rehberini göster
    if (!COUNTER_CONTRACT_ID) {
        return (
            <div className="contract-card">
                <div className="card-header">
                    <span className="label">Akıllı Sözleşme Demo</span>
                    <span className="badge">Kurulum gerekli</span>
                </div>
                <p className="desc">
                    Testnet'e bir Soroban sayaç sözleşmesi deploy etmek için aşağıdaki
                    adımları izleyin.
                </p>
                <ol className="steps">
                    <li>
                        <strong>Rust + Stellar CLI'yi kurun</strong>
                        <code>cargo install --locked stellar-cli</code>
                    </li>
                    <li>
                        <strong>Kimlik oluşturun ve fonlayın</strong>
                        <code>stellar keys generate --global alice --network testnet --fund</code>
                    </li>
                    <li>
                        <strong>Sözleşmeyi derleyin</strong>
                        <code>cd contracts/counter && stellar contract build</code>
                    </li>
                    <li>
                        <strong>Deploy edin</strong>
                        <code>
                            {
                                "stellar contract deploy \\\n  --wasm target/wasm32-unknown-unknown/release/counter.wasm \\\n  --source alice --network testnet \\\n  -- --admin alice"
                            }
                        </code>
                    </li>
                    <li>
                        <strong>Contract ID'yi kaydedin</strong>
                        <code>VITE_COUNTER_CONTRACT_ID=C… &gt; frontend/.env</code>
                    </li>
                </ol>
            </div>
        );
    }

    if (!connected) return null;

    return (
        <div className="contract-card">
            <div className="card-header">
                <span className="label">Sayaç Sözleşmesi</span>
                <span className="contract-id" title={COUNTER_CONTRACT_ID}>
                    {COUNTER_CONTRACT_ID.slice(0, 6)}…{COUNTER_CONTRACT_ID.slice(-6)}
                </span>
            </div>

            <div className="counter">
                {loading ? (
                    <span className="loading">Yükleniyor…</span>
                ) : (
                    <span className="count-value">{count ?? "—"}</span>
                )}
                <span className="count-label">sayaç değeri</span>
            </div>

            <div className="actions">
                <button
                    className="btn btn-muted"
                    onClick={() => handleAction(decrement)}
                    disabled={busy}
                >
                    − Azalt
                </button>
                <button
                    className="btn btn-primary"
                    onClick={() => handleAction(increment)}
                    disabled={busy}
                >
                    + Artır
                </button>
            </div>

            {txState !== "idle" && (
                <div
                    className={`status-bar status-${txState === "success"
                            ? "success"
                            : txState === "error"
                                ? "error"
                                : "pending"
                        }`}
                >
                    {txState === "signing" && (
                        <div className="status-content">
                            <span className="spinner-small" />
                            Freighter'da imzalayın, işlem bekleniyor…
                        </div>
                    )}
                    {txState === "success" && lastTxHash && (
                        <div className="status-content">
                            ✓ İşlem onaylandı!
                            <a
                                href={explorerTxLink(lastTxHash)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="tx-link"
                            >
                                Transaction ID: {lastTxHash.slice(0, 8)}…
                            </a>
                        </div>
                    )}
                    {txState === "error" && (
                        <div className="status-content">
                            ✗ Hata: {errorMsg}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
