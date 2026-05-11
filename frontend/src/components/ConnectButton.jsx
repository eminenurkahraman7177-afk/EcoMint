import { useFreighter } from "../hooks/useFreighter";
import "./ConnectButton.css";

export function ConnectButton() {
    const { status, address, connect, disconnect, isInstalled } = useFreighter();

    if (status === "connected" && address) {
        return (
            <div className="connected-row">
                <span className="dot" />
                <span className="address-badge">
                    {address.slice(0, 6)}...{address.slice(-6)}
                </span>
                <button className="disconnect-btn" onClick={disconnect}>
                    Bağlantıyı Kes
                </button>
            </div>
        );
    }

    if (!isInstalled && status === "error") {
        return (
            <a
                href="https://www.freighter.app/"
                target="_blank"
                rel="noopener noreferrer"
                className="install-link"
            >
                Freighter Yükle →
            </a>
        );
    }

    return (
        <button
            className="connect-btn"
            onClick={connect}
            disabled={status === "connecting"}
        >
            {status === "connecting" ? (
                <>
                    <span className="spinner" />
                    Bağlanıyor...
                </>
            ) : (
                <>
                    <FreighterIcon />
                    Freighter ile Bağlan
                </>
            )}
        </button>
    );
}

function FreighterIcon() {
    return (
        <svg width="20" height="20" viewBox="0 0 32 32" fill="none">
            <rect width="32" height="32" rx="8" fill="#6C63FF" />
            <path
                d="M8 10h16M8 16h10M8 22h13"
                stroke="white"
                strokeWidth="2.5"
                strokeLinecap="round"
            />
        </svg>
    );
}
