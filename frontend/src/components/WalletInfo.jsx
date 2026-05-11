import { useEffect, useState } from "react";
import { useFreighter } from "../hooks/useFreighter";
import {
    getAccountInfo,
    explorerLink,
    shortAddress,
} from "../lib/stellar";
import "./WalletInfo.css";

export function WalletInfo() {
    const { status, address, network } = useFreighter();
    const [info, setInfo] = useState(null);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (status !== "connected" || !address) {
            setInfo(null);
            return;
        }

        setLoading(true);
        getAccountInfo(address)
            .then((data) => setInfo(data))
            .catch(() => setInfo(null))
            .finally(() => setLoading(false));
    }, [status, address]);

    if (status !== "connected" || !address) return null;

    return (
        <div className="wallet-card">
            <div className="card-header">
                <span className="label">Cüzdan Bilgileri</span>
                <a
                    href={explorerLink(address)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="explorer-link"
                >
                    Explorer'da Gör ↗
                </a>
            </div>

            <div className="address-row">
                <span className="field-label">Adres</span>
                <span className="address">{shortAddress(address)}</span>
                <button
                    className="copy-btn"
                    onClick={() => navigator.clipboard.writeText(address)}
                    title="Kopyala"
                >
                    ⧉
                </button>
            </div>

            <div className="grid">
                <div className="stat">
                    <span className="field-label">XLM Bakiye</span>
                    {loading ? (
                        <span className="loading">Yükleniyor...</span>
                    ) : (
                        <span className="balance">
                            {info ? parseFloat(info.balance).toFixed(4) : "—"}
                            <span className="unit">XLM</span>
                        </span>
                    )}
                </div>

                <div className="stat">
                    <span className="field-label">Ağ</span>
                    <span className="network-badge">{network ?? "—"}</span>
                </div>

                <div className="stat">
                    <span className="field-label">Alt Kayıtlar</span>
                    <span className="value">{info?.subentryCount ?? "—"}</span>
                </div>

                <div className="stat">
                    <span className="field-label">Sıra No</span>
                    <span className="value">{info?.sequence ?? "—"}</span>
                </div>
            </div>
        </div>
    );
}
