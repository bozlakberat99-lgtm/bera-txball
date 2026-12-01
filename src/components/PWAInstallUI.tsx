import { Download, MoreVertical, Share, Smartphone, WifiOff, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export function PWAInstallButton({ compact = false }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isAndroid, isIOS, install } = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (!accepted) {
        setShowGuideModal(true);
      }
      return;
    }
    setShowGuideModal(true);
  };

  const label = isInstallable
    ? isAndroid
      ? "Android'e Yükle"
      : 'Uygulamayı Yükle'
    : isIOS
      ? 'Apple / iOS Kurulum'
      : 'Telefona Yükle';

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={`inline-flex items-center gap-1.5 rounded-lg border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
          isInstallable
            ? 'border-red-500/60 bg-red-600 text-white hover:bg-red-500'
            : 'border-[#24283B] bg-[#161928] text-slate-200 hover:bg-[#1E2236]'
        } ${compact ? 'px-3 py-1.5 text-xs font-semibold' : 'px-3.5 py-2 text-xs font-semibold'}`}
      >
        <Download className="h-3.5 w-3.5" />
        {label}
      </button>

      {showGuideModal && (
        <PWAInstallGuideModal onClose={() => setShowGuideModal(false)} />
      )}
    </>
  );
}

interface PWAInstallGuideModalProps {
  onClose: () => void;
}

export function PWAInstallGuideModal({ onClose }: PWAInstallGuideModalProps) {
  const { isInstallable, install } = usePWAInstall();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#07080D]/88 p-4">
      <div className="w-full max-w-lg rounded-2xl border border-[#24283B] bg-[#10121C] p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Smartphone className="h-5 w-5 text-rose-400" />
            <div>
              <h3 className="font-display text-xl font-bold text-white">
                Telefona Uygulama Olarak Yükle
              </h3>
              <p className="text-xs text-slate-400">
                Android ve Apple cihazlarda tam ekran ve çevrimdışı oyna
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="rounded-lg border border-[#24283B] bg-[#161928] p-1.5 text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {isInstallable && (
          <div className="mt-4 rounded-xl border border-red-500/40 bg-red-950/30 p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="text-xs text-slate-200">
                <div className="font-semibold text-white">
                  Otomatik Yükleme Hazır
                </div>
                <p className="mt-0.5 text-slate-300">
                  Tek dokunuşla cihazının ana ekranına uygulama olarak kur.
                </p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  const ok = await install();
                  if (ok) onClose();
                }}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-500 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Download className="h-3.5 w-3.5" />
                Otomatik Yükle
              </button>
            </div>
          </div>
        )}

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {/* Android Instructions */}
          <div className="rounded-xl border border-[#24283B] bg-[#07080D] p-4">
            <div className="font-display text-sm font-bold text-emerald-400">
              Android (Chrome)
            </div>
            <ol className="mt-2.5 space-y-2 text-xs leading-relaxed text-slate-300">
              <li>
                1. Yayınlanan bağlantıyı <strong className="text-white">Google Chrome</strong> ile aç.
              </li>
              <li>
                2. Ekranda çıkan <strong className="text-white">Android&apos;e Otomatik Yükle</strong>{' '}
                uyarısına dokun veya sağ üstteki{' '}
                <MoreVertical className="inline h-3.5 w-3.5 text-slate-200" /> menüsünü aç.
              </li>
              <li>
                3. <strong className="text-white">«Uygulamayı yükle»</strong> veya{' '}
                <strong className="text-white">«Ana ekrana ekle»</strong> seçeneğini onayla.
              </li>
            </ol>
          </div>

          {/* Apple iOS Instructions */}
          <div className="rounded-xl border border-[#24283B] bg-[#07080D] p-4">
            <div className="font-display text-sm font-bold text-sky-400">
              Apple (iPhone / iPad)
            </div>
            <ol className="mt-2.5 space-y-2 text-xs leading-relaxed text-slate-300">
              <li>
                1. Bağlantıyı <strong className="text-white">Safari</strong> tarayıcısında aç.
              </li>
              <li>
                2. Alt menüdeki <Share className="inline h-3.5 w-3.5 text-sky-300" />{' '}
                <strong className="text-white">Paylaş</strong> simgesine dokun.
              </li>
              <li>
                3. Aşağı kaydırıp <strong className="text-white">«Ana Ekrana Ekle»</strong>{' '}
                butonuna bas ve sağ üstten <strong className="text-white">Ekle</strong> de.
              </li>
            </ol>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-5 w-full rounded-lg border border-[#24283B] bg-[#161928] py-2.5 text-xs font-semibold text-slate-200 transition-colors hover:bg-[#1E2236] cursor-pointer"
        >
          Anladım, Kapat
        </button>
      </div>
    </div>
  );
}

/**
 * Title screen on-screen installation instruction panel for Android & Apple devices,
 * plus automatic Android prompt toast when `beforeinstallprompt` fires.
 */
export function PWAInstallGuideSection() {
  const { isInstallable, isInstalled, install } = usePWAInstall();

  if (isInstalled) {
    return null;
  }

  return (
    <section
      aria-label="Mobil Otomatik Yükleme Talimatları"
      className="mt-6 rounded-2xl border border-[#24283B] bg-[#10121C] p-5 sm:p-6"
    >
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-red-500/30 bg-red-600/15 text-rose-400">
            <Smartphone className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display text-base font-bold text-white">
              Android ve Apple Otomatik Uygulama Yükleme Talimatı
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Oyun yayınlandığında telefona uygulama olarak kurulur ve internetsiz (çevrimdışı) çalışır.
            </p>
          </div>
        </div>

        {isInstallable && (
          <button
            type="button"
            onClick={() => void install()}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-xs font-bold text-white transition-colors hover:bg-red-500 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Download className="h-4 w-4" />
            Android&apos;e Otomatik Yükle
          </button>
        )}
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
        <div className="rounded-xl border border-[#1E2233] bg-[#07080D] p-3.5 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="font-display font-bold text-emerald-400">
              Android · Otomatik Kurulum
            </span>
            <span className="text-[11px] text-slate-500">Chrome / Edge</span>
          </div>
          <p className="mt-1.5 leading-relaxed text-slate-300">
            Yayınlanan adresi Android Chrome ile açtığında{' '}
            <strong className="text-white">otomatik yükleme penceresi</strong> belirir.
            Görünmezse sağ üst <MoreVertical className="inline h-3.5 w-3.5 text-slate-200" />{' '}
            menüsünden <strong className="text-white">«Uygulamayı yükle»</strong> seçeneğine dokun.
          </p>
        </div>

        <div className="rounded-xl border border-[#1E2233] bg-[#07080D] p-3.5 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="font-display font-bold text-sky-400">
              Apple · iPhone &amp; iPad Kurulumu
            </span>
            <span className="text-[11px] text-slate-500">Safari</span>
          </div>
          <p className="mt-1.5 leading-relaxed text-slate-300">
            Safari&apos;de alt araç çubuğundaki{' '}
            <Share className="inline h-3.5 w-3.5 text-sky-300" />{' '}
            <strong className="text-white">Paylaş</strong> simgesine dokun, ardından{' '}
            <strong className="text-white">«Ana Ekrana Ekle»</strong> seçeneğiyle tam ekran
            uygulama olarak kur.
          </p>
        </div>
      </div>
    </section>
  );
}

/**
 * Floating automatic prompt banner on Android/Chromium when beforeinstallprompt fires.
 */
export function AndroidAutoInstallToast() {
  const { isInstallable, isInstalled, isAndroid, install } = usePWAInstall();
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (isInstalled) setDismissed(true);
  }, [isInstalled]);

  if (isInstalled || !isInstallable || dismissed) {
    return null;
  }

  return (
    <div className="fixed bottom-4 right-4 z-50 w-[calc(100%-2rem)] max-w-sm rounded-xl border border-red-500/50 bg-[#10121C] p-4 shadow-2xl">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <Smartphone className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" />
          <div>
            <div className="font-display text-sm font-bold text-white">
              {isAndroid ? "Android'e Otomatik Yükle" : 'Uygulamayı Cihaza Yükle'}
            </div>
            <p className="mt-0.5 text-xs leading-relaxed text-slate-300">
              DX-Ball: Tokyo Ghoul Arenası cihazına tam ekran ve çevrimdışı kurulmaya hazır.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Kapat"
          className="text-slate-400 hover:text-white cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-3 flex items-center gap-2">
        <button
          type="button"
          onClick={() => void install()}
          className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-red-600 px-3 py-2 text-xs font-bold text-white hover:bg-red-500 cursor-pointer"
        >
          <Download className="h-3.5 w-3.5" />
          Şimdi Yükle
        </button>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          className="rounded-lg border border-[#24283B] bg-[#161928] px-3 py-2 text-xs font-medium text-slate-300 hover:bg-[#1E2236] cursor-pointer"
        >
          Daha Sonra
        </button>
      </div>
    </div>
  );
}

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-lg border border-amber-500/40 bg-[#10121C] px-3 py-2 text-xs font-medium text-amber-300 shadow-lg">
      <WifiOff className="h-3.5 w-3.5 shrink-0" />
      <span>Çevrimdışı Mod · Önbellekten oynanıyor</span>
    </div>
  );
}
