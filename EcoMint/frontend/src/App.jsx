import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowRightLeft,
  Banknote,
  BatteryCharging,
  Camera,
  CheckCircle2,
  Coffee,
  CupSoda,
  Droplets,
  History,
  ImagePlus,
  Leaf,
  MapPin,
  Newspaper,
  Pizza,
  PlusCircle,
  QrCode,
  ReceiptText,
  Recycle,
  Salad,
  Sandwich,
  ShieldCheck,
  ShoppingBag,
  Soup,
  Store,
  TicketPercent,
  Trees,
  TrendingUp,
  User,
  UtensilsCrossed,
  Wallet,
  X,
  Zap,
} from "lucide-react";
import { useFreighter } from "./hooks/useFreighter";
import { shortAddress, explorerLink, explorerTxLink, getAccountInfo } from "./lib/stellar";
import { earnXLM, purchaseWithXLM } from "./lib/transactions";
import "./App.css";

const XLM_TO_TRY_RATE = 100;
const MERCHANT_NAME = "Kampüs Kantin";

const RECYCLE_METHODS = {
  qr: {
    id: "qr",
    label: "QR ile Bildir",
    icon: QrCode,
    amount: 0.10,
    description: "Geri dönüşüm ürününü QR ile doğrula ve XLM kazan.",
  },
  camera: {
    id: "camera",
    label: "Kamera ile Gönder",
    icon: Camera,
    amount: 0.14,
    description: "Atık fotoğrafını kamera ile çekerek cüzdana ekle.",
  },
  upload: {
    id: "upload",
    label: "Fotoğraf Yükle",
    icon: ImagePlus,
    amount: 0.12,
    description: "Geri dönüşüm görselini yükleyerek işlem tamamla.",
  },
};

const RECYCLE_CATEGORIES = [
  { id: "plastic", label: "Plastik Geri Dönüşüm", icon: Recycle },
  { id: "paper", label: "Kağıt Geri Dönüşüm", icon: Newspaper },
  { id: "organic", label: "Organik Geri Dönüşüm", icon: Coffee },
  { id: "e-waste", label: "E-Atık Geri Dönüşüm", icon: BatteryCharging },
];

const ITEM_ICONS = {
  "club-sandwich": Sandwich,
  "salata-bowl": Salad,
  "filtre-kahve": Coffee,
  smoothie: CupSoda,
  makarna: Soup,
  pizza: Pizza,
  yemekhane: UtensilsCrossed,
  kirtasiye: TicketPercent,
};

const FALLBACK_CANTEEN_ITEMS = [
  { id: "club-sandwich", name: "Sıcak Kulüp Sandviç", price: 0.34, category: "Yiyecek" },
  { id: "salata-bowl",   name: "Akdeniz Salata Bowl",  price: 0.28, category: "Yiyecek" },
  { id: "filtre-kahve",  name: "Taze Filtre Kahve",    price: 0.16, category: "İçecek"  },
  { id: "smoothie",      name: "Yeşil Smoothie",       price: 0.22, category: "İçecek"  },
  { id: "makarna",       name: "Fırın Makarna",        price: 0.30, category: "Sıcak"   },
  { id: "pizza",         name: "Mini Pizza Dilimi",    price: 0.26, category: "Sıcak"   },
  { id: "yemekhane",     name: "Yemekhane Kuponu",     price: 0.42, category: "Kupon"   },
  { id: "kirtasiye",     name: "Kırtasiye İndirimi",   price: 0.18, category: "Kupon"   },
];

const REWARD_ICONS = {
  "plastic-bottle": Recycle,
  "paper-pack": Newspaper,
  "organic-cup": Coffee,
  "e-waste": BatteryCharging,
};

const FALLBACK_REWARD_ACTIONS = [
  {
    id: "plastic-bottle",
    label: "Şişe Teslimi",
    unit: "5 plastik şişe",
    amount: 0.08,
  },
  {
    id: "paper-pack",
    label: "Kağıt Paketi",
    unit: "1 kg kağıt/karton",
    amount: 0.18,
  },
  {
    id: "organic-cup",
    label: "Tekrar Kullanım",
    unit: "Kendi bardağınla alışveriş",
    amount: 0.06,
  },
  {
    id: "e-waste",
    label: "E-Atık",
    unit: "Pil/kablo/küçük elektronik",
    amount: 0.40,
  },
];

const TABS = [
  { id: "student", label: "Cüzdan", icon: User },
  { id: "canteen", label: "Market", icon: ShoppingBag },
  { id: "impact", label: "Etki", icon: TrendingUp },
  { id: "admin", label: "Kantin", icon: Store },
];

const viewMotion = {
  initial: { opacity: 0, y: 26, scale: 0.96, filter: "blur(10px)" },
  animate: { opacity: 1, y: 0, scale: 1, filter: "blur(0px)" },
  exit: { opacity: 0, y: -18, scale: 0.98, filter: "blur(8px)" },
  transition: { duration: 0.34, ease: [0.22, 1, 0.36, 1] },
};

function formatTry(value) {
  return new Intl.NumberFormat("tr-TR", {
    style: "currency",
    currency: "TRY",
    maximumFractionDigits: 2,
  }).format(value);
}

function formatXLM(value) {
  return parseFloat(value).toFixed(4) + " XLM";
}

async function apiRequest(path, options = {}) {
  const response = await fetch(`/api${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || "Backend isteği tamamlanamadı");
  }

  return data;
}

export default function App() {
  const {
    status: walletStatus,
    address: walletAddress,
    network: walletNetwork,
    connect: connectWallet,
    disconnect: disconnectWallet,
    isInstalled: freighterInstalled,
    error: walletError,
  } = useFreighter();

  const [activeView, setActiveView] = useState("student");
  const [xlmBalance, setXlmBalance] = useState(null);
  const balance = xlmBalance !== null ? parseFloat(xlmBalance) : 0;
  const [history, setHistory] = useState([]);
  const [settlements, setSettlements] = useState([]);
  const [recyclingCount, setRecyclingCount] = useState(0);
  const [canteenItems, setCanteenItems] = useState(FALLBACK_CANTEEN_ITEMS);
  const [rewardActions, setRewardActions] = useState(FALLBACK_REWARD_ACTIONS);
  const [pendingItem, setPendingItem] = useState(null);
  const [recycleMode, setRecycleMode] = useState(null);
  const [recycleCategory, setRecycleCategory] = useState(null);
  const [cameraError, setCameraError] = useState(null);
  const [cameraPhoto, setCameraPhoto] = useState(null);
  const [uploadedImage, setUploadedImage] = useState(null);
  const [scanComplete, setScanComplete] = useState(false);
  const [notification, setNotification] = useState(null);
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const canvasRef = useRef(null);
  const recycleCardRef = useRef(null);

  const showNotification = (message) => {
    setNotification(message);
    setTimeout(() => setNotification(null), 3500);
  };

  const syncSession = (data) => {
    if (data?.wallet) {
      setHistory(data.wallet.history ?? []);
      setRecyclingCount(data.wallet.recyclingCount ?? 0);
    }

    if (data?.merchant) {
      setSettlements(data.merchant.settlements ?? []);
    }

    if (data?.catalog?.items) {
      setCanteenItems(data.catalog.items);
    }

    if (data?.catalog?.rewards) {
      setRewardActions(data.catalog.rewards);
    }
  };

  useEffect(() => {
    if (!walletAddress) {
      setHistory([]);
      setSettlements([]);
      setRecyclingCount(0);
      return;
    }

    let cancelled = false;

    // Backend opsiyonel — geçmiş & katalog için kullanılır, yoksa fallback çalışır
    apiRequest(`/ecomint/session/${walletAddress}`)
      .then((data) => {
        if (!cancelled) syncSession(data);
      })
      .catch(() => {
        // Backend kapalı: fallback veriler zaten yüklü, sessizce geç
      });

    return () => {
      cancelled = true;
    };
  }, [walletAddress]);

  const refreshBalance = async () => {
    if (!walletAddress) return;
    try {
      const data = await getAccountInfo(walletAddress);
      setXlmBalance(parseFloat(data.balance).toFixed(7));
    } catch {
      // silently ignore
    }
  };

  useEffect(() => {
    if (!walletAddress) {
      setXlmBalance(null);
      return;
    }
    refreshBalance();
  }, [walletAddress]);

  const impact = useMemo(() => {
    const totalEarned = history
      .filter((tx) => tx.type === "earn")
      .reduce((acc, tx) => acc + tx.amount, 0);

    const categoryCounts = history
      .filter((tx) => tx.type === "earn" && tx.meta?.recycle)
      .reduce((acc, tx) => {
        const category = tx.meta?.category || "Diğer";
        acc[category] = (acc[category] || 0) + 1;
        return acc;
      }, {});

    const categoryList = RECYCLE_CATEGORIES.map((category) => ({
      label: category.label,
      count: categoryCounts[category.label] || 0,
    }));

    return {
      co2Saved: (totalEarned * 0.15).toFixed(2),
      waterSaved: (totalEarned * 2.5).toFixed(1),
      recyclingCount,
      categoryList,
    };
  }, [history, recyclingCount]);

  const merchantSummary = useMemo(() => {
    const totalTry = settlements.reduce((acc, tx) => acc + tx.tryAmount, 0);
    const totalEco = settlements.reduce((acc, tx) => acc + tx.ecoAmount, 0);
    return { totalTry, totalEco, count: settlements.length };
  }, [settlements]);

  const stopCameraStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  };

  useEffect(() => {
    if (recycleMode !== "camera") {
      return undefined;
    }

    setCameraError(null);
    setCameraPhoto(null);
    setScanComplete(false);

    const startCamera = async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError("Kamera desteği bulunmuyor.");
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
      } catch (error) {
        setCameraError("Kameraya erişilemiyor. Lütfen izin verin veya farklı bir cihaz kullanın.");
      }
    };

    startCamera();
    return () => {
      stopCameraStream();
    };
  }, [recycleMode]);

  const capturePhoto = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) {
      setCameraError("Kamera görüntüsü alınamadı.");
      return;
    }

    if (!canvasRef.current) {
      canvasRef.current = document.createElement("canvas");
    }

    canvasRef.current.width = video.videoWidth;
    canvasRef.current.height = video.videoHeight;
    const context = canvasRef.current.getContext("2d");
    context.drawImage(video, 0, 0, canvasRef.current.width, canvasRef.current.height);
    const photoData = canvasRef.current.toDataURL("image/jpeg", 0.85);
    setCameraPhoto(photoData);
    setScanComplete(true);
  };

  const handleUploadImage = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    setUploadedImage({ file, url });
    setRecycleMode("upload");
    setScanComplete(false);
  };

  const resetRecycleFlow = () => {
    stopCameraStream();
    setRecycleMode(null);
    setRecycleCategory(null);
    setCameraPhoto(null);
    setUploadedImage(null);
    setScanComplete(false);
    setCameraError(null);
  };

  const openEarnTokens = () => {
    // View değiştirme - RecycleCard zaten wallet view'de olduğu için
    setCameraError(null);
    setScanComplete(false);
    stopCameraStream();

    // Scroll işlemini biraz sonra yap (DOM render olduktan sonra)
    window.setTimeout(() => {
      const element = recycleCardRef.current;
      if (element) {
        element.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      }
    }, 300);
  };

  const openWallet = () => {
    setActiveView("student");
  };

  const openHeroQrPayment = () => {
    setActiveView("canteen");
  };

  const confirmRecycle = async (method, detail) => {
    if (!walletAddress) { showNotification("Önce cüzdanını bağla."); return; }
    const cfg = RECYCLE_METHODS[method];
    if (!cfg) return;

    showNotification("İşlem gönderiliyor...");

    try {
      const { hash, explorerLink: txLink } = await earnXLM(
        walletAddress,
        cfg.amount,
        `EcoMint recycle ${method}`
      );
      await refreshBalance();
      setRecyclingCount((c) => c + 1);
      setHistory((h) => [
        {
          id: hash,
          type: "earn",
          item: `Geri Dönüşüm (${method})`,
          amount: cfg.amount,
          date: new Date().toLocaleDateString("tr-TR"),
          meta: { txHash: hash, txLink },
        },
        ...h,
      ]);
      showNotification(`+${formatXLM(cfg.amount)} ödülü cüzdana eklendi ✓`);
      resetRecycleFlow();
    } catch (error) {
      showNotification("Hata: " + error.message);
    }
  };

  const addTokens = async (amount, reason) => {
    if (!walletAddress) { showNotification("Önce cüzdanını bağla."); return; }
    showNotification("İşlem gönderiliyor...");
    try {
      const { hash, explorerLink: txLink } = await earnXLM(walletAddress, amount, reason);
      await refreshBalance();
      setHistory((h) => [
        {
          id: hash,
          type: "earn",
          item: reason,
          amount,
          date: new Date().toLocaleDateString("tr-TR"),
          meta: { txHash: hash, txLink },
        },
        ...h,
      ]);
      showNotification(`+${formatXLM(amount)} cüzdana eklendi ✓`);
    } catch (error) {
      showNotification("Hata: " + error.message);
    }
  };

  const openQrPayment = (item) => {
    if (balance < item.price) {
      showNotification("Yetersiz XLM bakiyesi. Freighter'dan testnet hesabınıza XLM ekleyin.");
      setTimeout(() => {
        setActiveView("impact");
        setTimeout(() => {
          recycleCardRef.current?.scrollIntoView({
            behavior: "smooth",
            block: "start",
          });
        }, 100);
      }, 1500);
      return;
    }

    setPendingItem(item);
  };

  const confirmQrPayment = async () => {
    if (!pendingItem || !walletAddress) return;

    showNotification("Freighter'da onayla...");

    try {
      const { hash, explorerLink: txLink } = await purchaseWithXLM(
        walletAddress,
        pendingItem.price,
        pendingItem.name
      );
      await refreshBalance();
      setHistory((h) => [
        {
          id: hash,
          type: "spend",
          item: pendingItem.name,
          amount: pendingItem.price,
          date: new Date().toLocaleDateString("tr-TR"),
          meta: {
            tryAmount: pendingItem.price * XLM_TO_TRY_RATE,
            txHash: hash,
            txLink,
          },
        },
        ...h,
      ]);
      showNotification(`${pendingItem.name} ödendi ✓`);
      setPendingItem(null);
    } catch (error) {
      showNotification("Ödeme reddedildi: " + error.message);
    }
  };

  return (
    <div className="app-shell">
      <header className="hero">
        <div className="hero-bg" />
        <motion.div
          initial={{ y: -20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="hero-content"
        >
          <div className="brand-mark">
            <Leaf size={32} />
          </div>
          <h1>EcoMint</h1>
          <p>Öğrenci XLM ile öder, kantinci gün sonunda TL karşılığını alır.</p>

          <div className="hero-wallet-bar">
            {walletStatus === "connected" && walletAddress ? (
              <div className="wallet-connected-pill">
                <span className="wallet-dot" />
                <a
                  href={explorerLink(walletAddress)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="wallet-address-link"
                  title={walletAddress}
                >
                  {shortAddress(walletAddress)}
                </a>
                {walletNetwork && (
                  <span className="wallet-network-tag">{walletNetwork}</span>
                )}
                {xlmBalance !== null && (
                  <span className="wallet-xlm-tag">{xlmBalance} XLM</span>
                )}
                <button className="wallet-disconnect-btn" onClick={disconnectWallet}>
                  Çıkış
                </button>
              </div>
            ) : (
              <button
                className="wallet-connect-btn"
                onClick={connectWallet}
                disabled={walletStatus === "connecting"}
              >
                {walletStatus === "connecting" ? (
                  <><span className="wallet-spinner" />Bağlanıyor...</>
                ) : (
                  <><FreighterIcon />Freighter ile Bağlan</>
                )}
              </button>
            )}
            {!freighterInstalled && walletStatus === "error" && (
              <a
                href="https://www.freighter.app/"
                target="_blank"
                rel="noopener noreferrer"
                className="freighter-install-link"
              >
                Freighter Yükle →
              </a>
            )}
          </div>

          {walletStatus === "connected" && (
            <div className="hero-pills">
              <button type="button" onClick={openHeroQrPayment}>
                QR ile ECO ödeme
              </button>
              <button type="button" onClick={() => setActiveView("admin")}>
                Kantinci için TL hak ediş
              </button>
              <button type="button" onClick={() => setActiveView("canteen")}>
                Kampüs market
              </button>
            </div>
          )}
        </motion.div>
      </header>

      <nav className="tabs" aria-label="EcoMint bölümleri">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveView(tab.id)}
              className={activeView === tab.id ? "tab active" : "tab"}
            >
              <Icon size={18} />
              {tab.label}
            </button>
          );
        })}
      </nav>

      <main className="content">
        <AnimatePresence mode="wait">
          {walletStatus !== "connected" && (
            <motion.section key="wallet-gate" {...viewMotion} className="wallet-gate">
              <div className="wallet-gate-card real-card">
                <div className="wallet-gate-icon">
                  <Wallet size={52} />
                </div>
                <h2>Cüzdanını Bağla</h2>
                <p>
                  EcoMint'i kullanmak için Freighter cüzdanını bağla. Tüm ECO
                  bakiyen ve işlem geçmişin cüzdan adresinle ilişkilendirilir.
                </p>
                {walletStatus === "error" && walletError && (
                  <p className="wallet-gate-error">{walletError}</p>
                )}
                {!freighterInstalled && walletStatus === "error" ? (
                  <a
                    href="https://www.freighter.app/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="primary-btn"
                    style={{ textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 8 }}
                  >
                    <Zap size={18} />
                    Freighter Eklentisini Yükle
                  </a>
                ) : (
                  <button
                    className="primary-btn"
                    onClick={connectWallet}
                    disabled={walletStatus === "connecting"}
                  >
                    {walletStatus === "connecting" ? (
                      <><span className="wallet-spinner" />Bağlanıyor...</>
                    ) : (
                      <><FreighterIcon />Freighter ile Bağlan</>
                    )}
                  </button>
                )}
                <div className="wallet-gate-steps">
                  <div className="gate-step">
                    <span>1</span>
                    <p>Freighter eklentisini tarayıcına yükle</p>
                  </div>
                  <div className="gate-step">
                    <span>2</span>
                    <p>Stellar Testnet hesabı oluştur veya içe aktar</p>
                  </div>
                  <div className="gate-step">
                    <span>3</span>
                    <p>Bağlan butonuna tıkla, izni onayla</p>
                  </div>
                </div>
              </div>
            </motion.section>
          )}

          {walletStatus === "connected" && activeView === "student" && (
            <motion.section key="student" {...viewMotion} className="wallet-grid">
              <div className="wallet-main">
                <motion.div
                  className="balance-card real-card"
                  whileHover={{ y: -8, rotateX: 4, rotateY: -5 }}
                  transition={{ type: "spring", stiffness: 220, damping: 18 }}
                >
                  <Wallet className="balance-watermark" size={128} />
                  <div className="card-shine" />
                  <div className="card-chip" aria-hidden="true">
                    <span />
                    <span />
                    <span />
                    <span />
                  </div>
                  <div className="card-network">EcoMint Card</div>
                  <span className="eyebrow">Stellar Testnet Bakiyesi</span>
                  <div className="balance">
                    <strong>{xlmBalance !== null ? parseFloat(xlmBalance).toFixed(4) : "—"}</strong>
                    <span>XLM</span>
                  </div>
                  <div className="card-number">
                    {walletAddress ? shortAddress(walletAddress) : "XLM • QR ÖDEME • KAMPÜS"}
                  </div>
                  <div className="action-row">
                    <button type="button" className="primary-btn" onClick={openEarnTokens}>
                      <PlusCircle size={20} />
                      Token Kazan
                    </button>
                    <button type="button" className="secondary-btn" onClick={() => setActiveView("canteen")}>
                      <QrCode size={20} />
                      QR ile Öde
                    </button>
                  </div>
                </motion.div>

                <div className="impact-row">
                  <ImpactStat icon={Trees} label="CO2 Tasarrufu" value={`${impact.co2Saved} kg`} />
                  <ImpactStat icon={Droplets} label="Su Tasarrufu" value={`${impact.waterSaved} L`} tone="blue" />
                  <ImpactStat icon={Recycle} label="Geri Dönüşüm" value={`${impact.recyclingCount} işlem`} />
                </div>

                <div ref={recycleCardRef} className="recycle-actions-card real-card">
                  <div className="recycle-card-header">
                    <h2>Geri Dönüşüm Bildirimi</h2>
                    <p>QR, kamera veya resim yükleme ile geri dönüşümünü bildir, treasury'den XLM kazan.</p>
                  </div>

                  <div className="earn-impact-summary" aria-label="Token kazanım etkisi">
                    <div>
                      <Trees size={20} />
                      <span>CO2 Tasarrufu</span>
                      <strong>{impact.co2Saved} kg</strong>
                    </div>
                    <div>
                      <Droplets size={20} />
                      <span>Su Tasarrufu</span>
                      <strong>{impact.waterSaved} L</strong>
                    </div>
                    <div>
                      <Recycle size={20} />
                      <span>Geri Dönüşüm</span>
                      <strong>{impact.recyclingCount} işlem</strong>
                    </div>
                  </div>

                  <div className="recycle-actions">
                    {Object.values(RECYCLE_METHODS).map((method) => {
                      const Icon = method.icon;
                      return (
                        <button
                          type="button"
                          key={method.id}
                          className={recycleMode === method.id ? "primary-btn" : "secondary-btn"}
                          onClick={() => {
                            setRecycleMode(method.id);
                            setCameraError(null);
                            setScanComplete(false);
                            if (method.id !== "camera") {
                              stopCameraStream();
                              setCameraPhoto(null);
                            }
                          }}
                        >
                          <Icon size={18} />
                          {method.label}
                        </button>
                      );
                    })}
                  </div>

                  {recycleMode && (
                    <RecycleSystem
                      mode={recycleMode}
                      category={recycleCategory}
                      onCategoryChange={setRecycleCategory}
                      onClose={resetRecycleFlow}
                      onCapture={capturePhoto}
                      onFileChange={handleUploadImage}
                      onConfirm={confirmRecycle}
                      cameraRef={videoRef}
                      cameraPhoto={cameraPhoto}
                      uploadedImage={uploadedImage}
                      scanComplete={scanComplete}
                      cameraError={cameraError}
                    />
                  )}
                </div>
              </div>

              <HistoryPanel history={history} />
            </motion.section>
          )}

          {walletStatus === "connected" && activeView === "canteen" && (
            <motion.section key="canteen" {...viewMotion} className="market">
              <div className="section-heading">
                <div>
                  <h2>Kampüs Market</h2>
                  <p>Öğrenci XLM harcar; kantinci bu işlemi TL hak ediş olarak görür.</p>
                </div>
                <div className="mini-wallet" onClick={openWallet} style={{ cursor: "pointer" }}>
                  <span>Bakiye</span>
                  <strong>{xlmBalance !== null ? parseFloat(xlmBalance).toFixed(4) : "—"} XLM</strong>
                  <Wallet size={24} />
                </div>
              </div>

              <div className="settlement-note">
                <QrCode size={24} />
                <div>
                  <strong>Stellar Testnet — Gerçek XLM ödemesi</strong>
                  <span>1 XLM = {formatTry(XLM_TO_TRY_RATE)}. Freighter imzalı transfer, zincire yazılır.</span>
                </div>
              </div>

              <div className="product-grid">
                {canteenItems.map((item) => (
                  <ProductCard key={item.id} item={item} balance={balance} onBuy={openQrPayment} />
                ))}
              </div>
            </motion.section>
          )}

          {walletStatus === "connected" && activeView === "impact" && (
            <motion.section key="impact" {...viewMotion} className="impact-view">
              <div className="nature-card">
                <h2>
                  <Trees size={26} />
                  Doğa Karnesi
                </h2>
                <Metric label="Azaltılan CO2" value={`${impact.co2Saved} kg`} />
                <Metric label="Kurtarılan Su" value={`${impact.waterSaved} L`} />
                <p>Veriler geri dönüştürdüğünüz materyallerin ortalama ekolojik karşılığıdır.</p>
              </div>

              <div className="recycle-breakdown-card">
                <h2>
                  <Recycle size={26} />
                  Geri Dönüşüm Etkisi
                </h2>
                <p>Geri dönüşüm kategorilerine göre kaç bildirim yaptığınızı gösterir.</p>
                <div className="recycle-breakdown-list">
                  {impact.categoryList.map((category) => (
                    <div key={category.label} className="breakdown-row">
                      <strong>{category.label}</strong>
                      <span>{category.count} işlem</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="locations-card">
                <h2>
                  <MapPin size={22} />
                  En yakın atık merkezi
                </h2>
                {[
                  { name: "Kütüphane Girişi", dist: "150m" },
                  { name: "Yemekhane Yanı", dist: "300m" },
                  { name: "Mühendislik Fakültesi", dist: "550m" },
                ].map((loc) => (
                  <div key={loc.name} className="location-row">
                    <span />
                    <strong>{loc.name}</strong>
                    <small>{loc.dist}</small>
                  </div>
                ))}
              </div>
            </motion.section>
          )}

          {walletStatus === "connected" && activeView === "admin" && (
            <motion.section key="admin" {...viewMotion} className="merchant-view">
              <MerchantPanel summary={merchantSummary} settlements={settlements} />

              <div className="admin-card">
                <ShieldCheck size={58} />
                <h2>Geri Dönüşüm Onayı</h2>
                <div className="admin-actions">
                  {rewardActions.map((reward) => {
                    const Icon = REWARD_ICONS[reward.id] || Recycle;
                    return (
                      <button
                        key={reward.id}
                        type="button"
                        onClick={() => addTokens(reward.amount, reward.label)}
                      >
                        <Icon size={34} />
                        <strong>+{reward.amount} XLM</strong>
                        <span>{reward.label}</span>
                        <small>{reward.unit}</small>
                      </button>
                    );
                  })}
                </div>
              </div>
            </motion.section>
          )}
        </AnimatePresence>
      </main>

      <footer className="footer">
        2026 EcoMint — Stellar Testnet · XLM
        {walletAddress && (
          <> •{" "}
            <a href={explorerLink(walletAddress)} target="_blank" rel="noopener noreferrer" className="footer-address">
              {shortAddress(walletAddress)}
            </a>
          </>
        )}
      </footer>

      <PaymentModal item={pendingItem} balance={balance} onClose={() => setPendingItem(null)} onConfirm={confirmQrPayment} />

      <AnimatePresence>
        {notification && (
          <motion.div
            initial={{ opacity: 0, y: 80 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className="toast"
          >
            <Leaf size={16} />
            {notification}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function ImpactStat({ icon: Icon, label, value, tone = "green" }) {
  return (
    <div className="stat-card">
      <div className={`stat-icon ${tone}`}>
        <Icon size={24} />
      </div>
      <div>
        <span>{label}</span>
        <strong>{value}</strong>
      </div>
    </div>
  );
}

function HistoryPanel({ history }) {
  return (
    <aside className="history-panel">
      <h2>
        <History size={18} />
        Son Hareketler
      </h2>
      <div className="history-list">
        {history.length > 0 ? (
          history.map((tx) => (
            <motion.div
              key={tx.id}
              className="history-item real-card compact-card"
              initial={{ opacity: 0, x: 18, rotateY: -8 }}
              animate={{ opacity: 1, x: 0, rotateY: 0 }}
              whileHover={{ y: -4, rotateX: 3, rotateY: -3 }}
            >
              <div className={tx.type === "earn" ? "tx-icon earn" : "tx-icon spend"}>
                {tx.type === "earn" ? <PlusCircle size={18} /> : <ShoppingBag size={18} />}
              </div>
              <div>
                <strong>{tx.item}</strong>
                <span>
                  {tx.date}
                  {tx.meta?.tryAmount ? ` • ${formatTry(tx.meta.tryAmount)}` : ""}
                  {tx.meta?.txLink && (
                    <a href={tx.meta.txLink} target="_blank" rel="noopener noreferrer" className="tx-explorer-link"> · ↗</a>
                  )}
                </span>
              </div>
              <b className={tx.type === "earn" ? "earn-text" : ""}>
                {tx.type === "earn" ? "+" : "-"}
                {typeof tx.amount === "number" ? tx.amount.toFixed(4) : tx.amount} XLM
              </b>
            </motion.div>
          ))
        ) : (
          <div className="empty-history">
            <History size={46} />
            <span>Henüz işlem yok</span>
          </div>
        )}
      </div>
    </aside>
  );
}

function ProductCard({ item, balance, onBuy }) {
  const Icon = ITEM_ICONS[item.id];
  const tryAmount = item.price * XLM_TO_TRY_RATE;

  return (
    <motion.article
      whileHover={{ y: -10, rotateX: 6, rotateY: -5 }}
      transition={{ type: "spring", stiffness: 260, damping: 18 }}
      className="product-card real-card"
    >
      <div className="card-shine" />
      <small>{item.category}</small>
      <div className="product-icon">{Icon ? <Icon size={36} /> : <span>{item.label}</span>}</div>
      <h3>{item.name}</h3>
      <strong>{item.price.toFixed(2)} XLM</strong>
      <span className="merchant-price">Kantinci: {formatTry(tryAmount)}</span>
      <button type="button" onClick={() => onBuy(item)} disabled={balance < item.price}>
        QR ile Öde
      </button>
    </motion.article>
  );
}

function Metric({ label, value }) {
  return (
    <div className="metric">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function RecycleSystem({ mode, category, onCategoryChange, onClose, onCapture, onFileChange, onConfirm, cameraRef, cameraPhoto, uploadedImage, cameraError }) {
  const method = RECYCLE_METHODS[mode];
  if (!method) return null;

  return (
    <div className="recycle-system">
      <div className="recycle-category-row">
        {RECYCLE_CATEGORIES.map((cat) => {
          const Icon = cat.icon;
          return (
            <button
              key={cat.id}
              type="button"
              className={category === cat.id ? "primary-btn" : "secondary-btn"}
              onClick={() => onCategoryChange(cat.id)}
            >
              <Icon size={16} />
              {cat.label}
            </button>
          );
        })}
      </div>
      {category ? null : <p className="category-hint">Kategori seçmezseniz bildirim Genel olarak kaydedilir.</p>}
      <div className="recycle-system-header">
        <div>
          <h3>{method.label}</h3>
          <p>{method.description}</p>
        </div>
        <button type="button" className="secondary-btn" onClick={onClose}>
          Kapat
        </button>
      </div>

      {mode === "qr" && (
        <div className="qr-scan-box">
          <QrCode size={96} />
          <p>QR kodu tarayarak geri dönüşüm bildirimini tamamla.</p>
          <button
            type="button"
            className="primary-btn"
            onClick={() => onConfirm("qr", "QR tarama ile geri dönüşüm bildirildi.")}
          >
            QR Gönder
          </button>
        </div>
      )}

      {mode === "camera" && (
        <div className="camera-system">
          {cameraError ? (
            <p className="error-text">{cameraError}</p>
          ) : (
            <>
              <video ref={cameraRef} autoPlay muted playsInline className="camera-video" />
              <button type="button" className="secondary-btn" onClick={onCapture}>
                Fotoğraf Çek
              </button>
              {cameraPhoto && (
                <div className="recycle-preview">
                  <img src={cameraPhoto} alt="Kamera önizleme" className="recycle-image-preview" />
                  <button
                    type="button"
                    className="primary-btn"
                    onClick={() => onConfirm("camera", "Kamera ile çekilen fotoğraf gönderildi.")}
                  >
                    Gönder
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {mode === "upload" && (
        <div className="upload-system">
          <label className="file-upload">
            <input type="file" accept="image/*" onChange={onFileChange} />
            Fotoğraf Seç
          </label>
          {uploadedImage && (
            <div className="recycle-preview">
              <img src={uploadedImage.url} alt="Yüklenen görsel" className="recycle-image-preview" />
              <button
                type="button"
                className="primary-btn"
                onClick={() => onConfirm("upload", "Fotoğraf yüklenerek geri dönüşüm bildirildi.")}
              >
                Gönder
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function PaymentModal({ item, balance, onClose, onConfirm }) {
  if (!item) return null;

  const tryAmount = item.price * XLM_TO_TRY_RATE;

  return (
    <AnimatePresence>
      <motion.div className="modal-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
        <motion.div
          className="payment-modal real-card"
          initial={{ opacity: 0, y: 34, scale: 0.94, rotateX: 8 }}
          animate={{ opacity: 1, y: 0, scale: 1, rotateX: 0 }}
          exit={{ opacity: 0, y: 20, scale: 0.96 }}
        >
          <button type="button" className="modal-close" onClick={onClose} aria-label="Kapat">
            <X size={20} />
          </button>

          <div className="qr-panel">
            <QrCode size={92} />
            <span>XLM QR</span>
          </div>

          <div className="payment-copy">
            <span className="eyebrow">Stellar Testnet Ödemesi</span>
            <h2>{item.name}</h2>
            <p>Freighter cüzdanından XLM gönderilir. İşlem Stellar ağına yazılır.</p>

            <div className="payment-lines">
              <div>
                <span>Öğrenci öder</span>
                <strong>{item.price.toFixed(4)} XLM</strong>
              </div>
              <div>
                <span>Kantinci alacağı</span>
                <strong>{formatTry(tryAmount)}</strong>
              </div>
              <div>
                <span>Tahmini kalan</span>
                <strong>{(balance - item.price).toFixed(4)} XLM</strong>
              </div>
            </div>

            <button type="button" className="primary-btn payment-confirm" onClick={onConfirm}>
              <CheckCircle2 size={20} />
              Ödemeyi Onayla
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

function MerchantPanel({ summary, settlements }) {
  return (
    <div className="merchant-card">
      <div className="merchant-card-header">
        <div>
          <span className="eyebrow">Kantinci hesabı</span>
          <h2>{MERCHANT_NAME}</h2>
        </div>
        <Banknote size={34} />
      </div>

      <div className="merchant-stats">
        <div>
          <span>TL hak ediş</span>
          <strong>{formatTry(summary.totalTry)}</strong>
        </div>
        <div>
          <span>Toplanan XLM</span>
          <strong>{summary.totalEco?.toFixed ? summary.totalEco.toFixed(4) : "0.0000"} XLM</strong>
        </div>
        <div>
          <span>İşlem</span>
          <strong>{summary.count}</strong>
        </div>
      </div>

      <div className="settlement-list">
        <h3>
          <ReceiptText size={18} />
          Gün sonu tahsil listesi
        </h3>
        {settlements.length > 0 ? (
          settlements.map((tx) => (
            <div key={tx.id} className="settlement-row">
              <div>
                <strong>{tx.item}</strong>
                <span>{tx.date} • {tx.status}</span>
              </div>
              <b>{formatTry(tx.tryAmount)}</b>
            </div>
          ))
        ) : (
          <p className="empty-settlement">Henüz kantinciye yazılmış ödeme yok.</p>
        )}
      </div>
    </div>
  );
}

function FreighterIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 32 32" fill="none" style={{ flexShrink: 0 }}>
      <rect width="32" height="32" rx="8" fill="#6C63FF" />
      <path d="M8 10h16M8 16h10M8 22h13" stroke="white" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}
