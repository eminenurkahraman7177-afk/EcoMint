const fs = require('fs');
const path = require('path');

const appPath = path.join(__dirname, '../src/App.jsx');

const appContent = `import React, { useState } from "react";
import {
  Wallet,
  Store,
  LayoutDashboard,
  History,
  Leaf,
  Droplets,
  Hammer,
  Info,
  Camera,
  Video,
  Image,
  QrCode,
} from "lucide-react";
import "./App.css";

const TAB_INFO = [
  { id: "student", label: "Ogrenci", icon: LayoutDashboard },
  { id: "admin", label: "Admin", icon: Hammer },
  { id: "canteen", label: "Kantin", icon: Store },
];

const CANTEEN_ITEMS = [
  { id: "tost", name: "Tost", price: 10, icon: "🥪" },
  { id: "ayran", name: "Ayran", price: 5, icon: "🥛" },
  { id: "hamburger", name: "Hamburger", price: 25, icon: "🍔" },
  { id: "kahve", name: "Kahve", price: 15, icon: "☕" },
  { id: "makarna", name: "Makarna", price: 20, icon: "🍝" },
  { id: "pizza", name: "Pizza", price: 30, icon: "🍕" },
];

const RECYCLE_ITEMS = [
  {
    id: "plastik",
    name: "Plastik Şişe",
    icon: "🧴",
  },
  {
    id: "kagit",
    name: "Kagit Kutusu",
    icon: "📄",
  },
  {
    id: "cam",
    name: "Cam Kavanoz",
    icon: "🍾",
  },
  {
    id: "metal",
    name: "Metal Kutu",
    icon: "🥫",
  },
];

const MEDIA_OPTIONS = [
  { id: "QrCode", label: "QR", icon: QrCode },
  { id: "Camera", label: "Kamera", icon: Camera },
  { id: "Image", label: "Resim", icon: Image },
  { id: "Video", label: "Video", icon: Video },
];

export default function App() {
  const [activeTab, setActiveTab] = useState("student");
  const [balance, setBalance] = useState(50);
  const [history, setHistory] = useState([]);
  const [stats, setStats] = useState({ co2: 0.0, water: 0.0 });
  const [canteenRevenue, setCanteenRevenue] = useState(0);
  const [recycledItems, setRecycledItems] = useState(["plastik", "kagit"]);
  const [selectedMedia, setSelectedMedia] = useState("QrCode");
  const [notification, setNotification] = useState("");
  const [showNotification, setShowNotification] = useState(false);

  const toggleRecycle = (itemId) => {
    setRecycledItems((prev) =>
      prev.includes(itemId) ? prev.filter((id) => id !== itemId) : [...prev, itemId]
    );
  };

  const notify = (message) => {
    setNotification(message);
    setShowNotification(true);
    window.setTimeout(() => setShowNotification(false), 2600);
  };

  const addBalance = (amount) => {
    setBalance((prev) => prev + amount);
    setStats((prev) => ({
      co2: prev.co2 + amount * 0.03,
      water: prev.water + amount * 0.8,
    }));
    setHistory((prev) => [
      {
        id: Date.now(),
        title: "Atik Donusumu",
        amount: \`+\${amount} ECO\`,
        type: "gain",
        time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      },
      ...prev,
    ]);
    notify(\`\${amount} ECO cuzdana eklendi.\`);
  };

  const spendBalance = (item, price) => {
    if (balance < price) {
      notify("Yetersiz bakiye!");
      return;
    }
    const tlAmount = price;
    setBalance((prev) => prev - price);
    setCanteenRevenue((prev) => prev + tlAmount);
    setHistory((prev) => [
      {
        id: Date.now(),
        title: item + " (Kantin)",
        amount: \`-\${price} ECO\`,
        detail: tlAmount + " TL kantinci hesabina gecti",
        type: "spend",
        time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      },
      ...prev,
    ]);
    notify(\`\${item} icin \${price} ECO odendi.\`);
  };

  const renderHeader = () => (
    <header className="hero">
      <div className="hero-top">
        <div className="hero-logo">
          <Leaf size={26} />
        </div>
        <div>
          <p className="hero-subtitle">Geri donusum → Token → Kampus Ekonomisi</p>
          <h1>EcoMint</h1>
        </div>
      </div>

      <div className="hero-tabs">
        {TAB_INFO.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              className={\`tab-button \${activeTab === tab.id ? "active" : ""}\`}
              onClick={() => setActiveTab(tab.id)}
              type="button"
            >
              <Icon size={18} />
              {tab.label}
            </button>
          );
        })}
      </div>
    </header>
  );

  const renderStudent = () => (
    <section className="panel-section">
      <div className="student-grid">
        <div className="balance-card card">
          <div className="balance-top">
            <span className="balance-label">Ogrenci Paneli</span>
            <Wallet size={24} />
          </div>
          <h2>{balance}</h2>
          <p className="balance-currency">ECO</p>
          <div className="balance-actions">
            <button className="button button-primary" type="button" onClick={() => addBalance(20)}>Token Ekle</button>
            <button className="button button-secondary" type="button" onClick={() => setActiveTab("canteen")}>Harca</button>
          </div>
        </div>

        <div className="stats-panel card">
          <div className="stat-item">
            <div className="stat-icon green-bg">
              <Leaf size={22} />
            </div>
            <div>
              <span>CO2 Tasarrufu</span>
              <strong>{stats.co2.toFixed(2)} kg</strong>
            </div>
          </div>
          <div className="stat-item">
            <div className="stat-icon blue-bg">
              <Droplets size={22} />
            </div>
            <div>
              <span>Su Tasarrufu</span>
              <strong>{stats.water.toFixed(1)} L</strong>
            </div>
          </div>
        </div>

        <div className="history-panel card">
          <div className="history-top">
            <div>
              <p className="history-title">Son Hareketler</p>
              <span className="history-subtitle">Islem gecmisi</span>
            </div>
            <History size={18} />
          </div>
          <div className="history-list">
            {history.length === 0 ? (
              <div className="empty-state">
                <Info size={38} />
                <p>Henuz islem yok</p>
              </div>
            ) : (
              history.map((item) => (
                <div key={item.id} className="history-item">
                  <div>
                    <p className="history-name">{item.title}</p>
                    <span className="history-time">{item.time}</span>
                    {item.detail && <span className="history-detail">{item.detail}</span>}
                  </div>
                  <strong className={item.type === "gain" ? "gain" : "spend"}>{item.amount}</strong>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <div className="recycle-section">
        <div className="recycle-card card">
          <p className="panel-label">Geri dönüşüm takip</p>
          <div className="recycle-list">
            {RECYCLE_ITEMS.map((item) => (
              <div key={item.id} className={\`recycle-item \${recycledItems.includes(item.id) ? "recycled" : ""}\`}>
                <div className="recycle-icon">{item.icon}</div>
                <span>{item.name}</span>
                <button
                  className="recycle-button"
                  type="button"
                  onClick={() => toggleRecycle(item.id)}
                >
                  {recycledItems.includes(item.id) ? "✓" : "+"}
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="media-card card">
          <div className="media-card-content">
            <div>
              <p className="panel-label">Medya Sistemi</p>
              <h3>QR, fotoğraf, kamera ve video ile belgele</h3>
              <p>Geri dönüşüm sürecini gerçek zamanlı olarak QR, fotoğraf ve video ile göstererek takip edebilirsin.</p>
            </div>
            <div className="media-buttons">
              {MEDIA_OPTIONS.map((option) => {
                const Icon = option.icon;
                return (
                  <button
                    key={option.id}
                    className={\`media-button \${selectedMedia === option.id ? "active" : ""}\`}
                    type="button"
                    onClick={() => setSelectedMedia(option.id)}
                  >
                    <Icon size={16} />
                    {option.label}
                  </button>
                );
              })}
            </div>
            <div className="selected-media-note">Secili medya: {selectedMedia}</div>
          </div>
        </div>
      </div>
    </section>
  );

  const renderAdmin = () => (
    <section className="panel-section">
      <div className="admin-card card">
        <div className="admin-top">
          <div>
            <p className="admin-label">Admin Panel</p>
            <h2>Atik → Token donusum sistemi</h2>
          </div>
          <Hammer size={40} className="admin-icon" />
        </div>
        <p className="admin-note">Öğrencinin geri dönüşümünden kazandığı tokenlar burada yönetilir. Yönetici, kampüs ekonomisini gerçek zamanlı takip eder.</p>
        <button className="button button-primary button-large" type="button" onClick={() => addBalance(20)}>+20 ECO Ver</button>
      </div>

      <div className="admin-grid">
        <div className="admin-media card">
          <div className="admin-media-card">
            <div>
              <p className="panel-label">Medya Sistemi</p>
              <h3>QR, fotoğraf, kamera ve video ile belgele</h3>
              <p>Geri dönüşüm sürecini gerçek zamanlı olarak QR, fotoğraf ve video ile göstererek takip edebilirsin.</p>
            </div>
            <div className="media-buttons">
              {MEDIA_OPTIONS.map((option) => {
                const Icon = option.icon;
                return (
                  <button
                    key={option.id}
                    className={\`media-button \${selectedMedia === option.id ? "active" : ""}\`}
                    type="button"
                    onClick={() => setSelectedMedia(option.id)}
                  >
                    <Icon size={16} />
                    {option.label}
                  </button>
                );
              })}
            </div>
            <div className="selected-media-note">Secili medya: {selectedMedia}</div>
          </div>
        </div>

        <div className="revenue-card card">
          <div className="revenue-top">
            <div>
              <p className="panel-label">Kantin Geliri</p>
              <h3>{canteenRevenue} TL</h3>
            </div>
            <Store size={24} />
          </div>
          <p>Bu ay toplanan toplam gelir</p>
        </div>
      </div>
    </section>
  );

  const renderCanteen = () => (
    <section className="panel-section">
      <div className="canteen-top">
        <div>
          <p className="panel-label">Kantin Menusu</p>
          <h2>Lezzetli ECO secenekleri</h2>
        </div>
        <div className="canteen-balance card">
          <Wallet size={20} />
          <div>
            <span>Bakiye</span>
            <strong>{balance} ECO</strong>
          </div>
        </div>
      </div>
      <div className="canteen-grid">
        {CANTEEN_ITEMS.map((item) => (
          <div key={item.id} className="product-card card">
            <div className="product-emoji">{item.icon}</div>
            <h3>{item.name}</h3>
            <p>{item.price} ECO</p>
            <button className="button button-primary" type="button" onClick={() => spendBalance(item.name, item.price)}>Satin Al</button>
          </div>
        ))}
      </div>
    </section>
  );

  return (
    <div className="app-shell">
      {showNotification && <div className="notification">{notification}</div>}
      {renderHeader()}
      <main className="content">
        {activeTab === "student" && renderStudent()}
        {activeTab === "admin" && renderAdmin()}
        {activeTab === "canteen" && renderCanteen()}
      </main>
      <footer className="footer">EcoMint © 2026 - Surdurulebilir Kampus Yasami</footer>
    </div>
  );
}
`;

fs.writeFileSync(appPath, appContent);
console.log('App.jsx updated');