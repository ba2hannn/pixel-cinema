import { useState, useEffect, useCallback } from "react";
import axios from "axios";
import { motion, useMotionValue, useTransform, PanInfo } from "motion/react";
import { Heart, X, Eye, Play, Loader2, Film, Star, Sparkles, RotateCcw } from "lucide-react";
import { View, Movie } from "../types";
import { PixelButton } from "../components/PixelUI";

interface SwipeCard extends Movie {
  poster_url?: string;
}

interface Recommendation extends SwipeCard {
  reason?: string;
  matched_by?: number;
  liked_count?: number;
}

const SESSION_SIZE = 10;
const API = "http://127.0.0.1:8000";

export function TinderPage({ onNavigate }: { onNavigate: (v: View, movie?: Movie) => void }) {
  const [movies, setMovies] = useState<SwipeCard[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [swipeDir, setSwipeDir] = useState<"left" | "right" | null>(null);
  const [actionLabel, setActionLabel] = useState<string | null>(null);
  const [sessionDone, setSessionDone] = useState(false);
  const [recommendation, setRecommendation] = useState<Recommendation | null>(null);
  const [loadingRec, setLoadingRec] = useState(false);
  const [personalized, setPersonalized] = useState(false);

  const userId = localStorage.getItem("pixel_user_id");

  const fetchSession = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    setSessionDone(false);
    setRecommendation(null);
    try {
      const res = await axios.get(`${API}/api/tinder/session-movies?user_id=${userId}`);
      if (res.data.status === "success") {
        setMovies(res.data.data);
        setCurrentIndex(0);
        setPersonalized(res.data.personalized || false);
      }
    } catch {
      /* hata */
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => { fetchSession(); }, [fetchSession]);

  const saveAndAdvance = async (type: "LIKE" | "DISLIKE" | "SKIP", dir: "left" | "right" | null, label: string) => {
    const movie = movies[currentIndex];
    if (!movie || !userId) return;

    setSwipeDir(dir);
    setActionLabel(label);

    try {
      await axios.post(`${API}/api/tinder/swipe`, {
        user_id: parseInt(userId),
        movie_id: movie.movie_id,
        interaction_type: type,
      });
    } catch {
      /* sessiz */
    }

    setTimeout(() => {
      setSwipeDir(null);
      setActionLabel(null);

      const nextIndex = currentIndex + 1;
      if (nextIndex >= SESSION_SIZE || nextIndex >= movies.length) {
        // Oturum bitti — öneri al
        finishSession();
      } else {
        setCurrentIndex(nextIndex);
      }
    }, 350);
  };

  const finishSession = async () => {
    if (!userId) return;
    setSessionDone(true);
    setLoadingRec(true);
    try {
      const res = await axios.get(`${API}/api/tinder/recommendation/${userId}`);
      if (res.data.status === "success") {
        setRecommendation(res.data.recommendation);
      }
    } catch {
      /* hata */
    } finally {
      setLoadingRec(false);
    }
  };

  const handleWatchRecommendation = async () => {
    if (!recommendation || !userId) return;
    try {
      await axios.post(`${API}/api/tinder/swipe`, {
        user_id: parseInt(userId),
        movie_id: recommendation.movie_id,
        interaction_type: "WATCHED",
      });
    } catch {
      /* sessiz */
    }
    onNavigate("details", recommendation);
  };

  // --- Giriş kontrolü ---
  if (!userId) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-6">
        <Film size={64} className="text-pixel-primary opacity-50" />
        <p className="font-mono text-base md:text-lg text-on-surface-variant uppercase text-center px-4">
          Kaydırarak film keşfetmek için giriş yapmalısın!
        </p>
        <PixelButton onClick={() => onNavigate("login")} variant="primary">GİRİŞ YAP</PixelButton>
      </div>
    );
  }

  // --- Yükleniyor ---
  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-4">
        <Loader2 size={48} className="animate-spin text-pixel-secondary" />
        <p className="font-mono text-xs text-on-surface-variant uppercase">Oturum hazırlanıyor...</p>
      </div>
    );
  }

  // --- Oturum Sonuç Ekranı ---
  if (sessionDone) {
    return (
      <SessionResult
        recommendation={recommendation}
        loading={loadingRec}
        onWatch={handleWatchRecommendation}
        onNewSession={fetchSession}
        onNavigate={onNavigate}
      />
    );
  }

  // --- Ana Kart Ekranı ---
  const currentMovie = movies[currentIndex];
  const progress = currentIndex;

  return (
    <div className="space-y-6">
      {/* Başlık */}
      <header className="text-center space-y-2">
        <h1 className="font-mono text-2xl md:text-4xl text-pixel-secondary uppercase italic font-bold">
          KAYDIR & KEŞFET
        </h1>
        <p className="font-mono text-[10px] md:text-xs text-on-surface-variant uppercase">
          {personalized ? "Sana özel seçilen filmler" : "Rastgele filmler — beğendikçe kişiselleşir!"}
        </p>
      </header>

      {/* İlerleme çubuğu */}
      <div className="max-w-sm mx-auto space-y-2">
        <div className="flex justify-between font-mono text-[10px] text-on-surface-variant uppercase">
          <span>{progress} / {SESSION_SIZE} film</span>
          <span>{SESSION_SIZE - progress} kaldı</span>
        </div>
        <div className="w-full h-3 bg-surface-container border-2 border-black overflow-hidden">
          <motion.div
            className="h-full bg-pixel-secondary"
            initial={false}
            animate={{ width: `${(progress / SESSION_SIZE) * 100}%` }}
            transition={{ duration: 0.3 }}
          />
        </div>
      </div>

      {/* Kart */}
      {currentMovie ? (
        <div className="flex flex-col items-center gap-6">
          <div className="relative w-full max-w-sm h-[480px] md:h-[540px]">
            <SwipeCardComponent
              movie={currentMovie}
              onSwipe={saveAndAdvance}
              swipeDir={swipeDir}
              actionLabel={actionLabel}
            />
          </div>

          {/* 3 Aksiyon Butonu */}
          <div className="flex items-start gap-8 md:gap-12">
            <div className="flex flex-col items-center gap-2">
              <motion.button
                whileTap={{ scale: 0.9 }}
                onClick={() => saveAndAdvance("DISLIKE", "left", "BEĞENMEDİM")}
                className="w-16 h-16 bg-glitch-red/20 border-4 border-glitch-red flex items-center justify-center shadow-chunky hover:bg-glitch-red/30 transition-colors cursor-pointer"
              >
                <X size={28} className="text-glitch-red" />
              </motion.button>
              <span className="font-mono text-[10px] text-glitch-red uppercase font-bold">Beğenmedim</span>
            </div>

            <div className="flex flex-col items-center gap-2">
              <motion.button
                whileTap={{ scale: 0.9 }}
                onClick={() => saveAndAdvance("SKIP", null, "İZLEMEDİM")}
                className="w-16 h-16 bg-pixel-tertiary/20 border-4 border-pixel-tertiary flex items-center justify-center shadow-chunky hover:bg-pixel-tertiary/30 transition-colors cursor-pointer"
              >
                <Eye size={28} className="text-pixel-tertiary" />
              </motion.button>
              <span className="font-mono text-[10px] text-pixel-tertiary uppercase font-bold">İzlemedim</span>
            </div>

            <div className="flex flex-col items-center gap-2">
              <motion.button
                whileTap={{ scale: 0.9 }}
                onClick={() => saveAndAdvance("LIKE", "right", "BEĞENDİM")}
                className="w-16 h-16 bg-pixel-secondary/20 border-4 border-pixel-secondary flex items-center justify-center shadow-chunky hover:bg-pixel-secondary/30 transition-colors cursor-pointer"
              >
                <Heart size={28} className="text-pixel-secondary" />
              </motion.button>
              <span className="font-mono text-[10px] text-pixel-secondary uppercase font-bold">Beğendim</span>
            </div>
          </div>
        </div>
      ) : (
        <div className="text-center py-20 space-y-4">
          <p className="font-mono text-on-surface-variant uppercase">Film bulunamadı!</p>
          <PixelButton onClick={fetchSession} variant="primary">YENİDEN DENE</PixelButton>
        </div>
      )}
    </div>
  );
}

/* ========== OTURUM SONU EKRANI ========== */

function SessionResult({
  recommendation,
  loading,
  onWatch,
  onNewSession,
  onNavigate,
}: {
  recommendation: Recommendation | null;
  loading: boolean;
  onWatch: () => void;
  onNewSession: () => void;
  onNavigate: (v: View) => void;
}) {
  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-6">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
        >
          <Sparkles size={48} className="text-pixel-secondary" />
        </motion.div>
        <p className="font-mono text-sm text-on-surface-variant uppercase">
          Yapay zeka senin için en uygun filmi buluyor...
        </p>
      </div>
    );
  }

  if (!recommendation) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-6">
        <p className="font-mono text-on-surface-variant uppercase">Öneri üretilemedi. Tekrar dene!</p>
        <PixelButton onClick={onNewSession} variant="primary">YENİ OTURUM</PixelButton>
      </div>
    );
  }

  const genres = recommendation.genres?.split("|").slice(0, 4) || [];

  return (
    <div className="space-y-8">
      <header className="text-center space-y-2">
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: "spring", stiffness: 200 }}
          className="flex justify-center mb-4"
        >
          <Sparkles size={40} className="text-pixel-secondary" />
        </motion.div>
        <h1 className="font-mono text-2xl md:text-4xl text-pixel-primary uppercase italic font-bold">
          BU FİLMİ İZLEMELİSİN!
        </h1>
        <p className="font-mono text-[10px] md:text-xs text-on-surface-variant uppercase">
          Beğendiğin filmlere göre yapay zeka bu filmi önerdi
        </p>
      </header>

      <motion.div
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3, duration: 0.5 }}
        className="max-w-lg mx-auto bg-surface-container border-4 border-black shadow-chunky-lg overflow-hidden"
      >
        {/* Poster */}
        <div className="aspect-[16/9] bg-surface-container-highest relative overflow-hidden">
          {recommendation.poster_url ? (
            <img
              src={recommendation.poster_url}
              alt={recommendation.title}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <Film size={80} className="text-on-surface-variant opacity-20" />
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
          <div className="absolute bottom-4 left-4 right-4">
            <div className="flex items-center gap-2">
              <Star size={16} className="text-pixel-secondary" />
              <span className="font-mono text-lg text-pixel-secondary font-bold">
                {recommendation.vote_average?.toFixed(1)}
              </span>
              <span className="font-mono text-xs text-white/70">{recommendation.year}</span>
            </div>
          </div>
        </div>

        {/* Bilgi */}
        <div className="p-6 space-y-4">
          <h2 className="font-mono text-xl md:text-2xl text-on-surface font-bold uppercase leading-tight">
            {recommendation.title}
          </h2>
          <div className="flex flex-wrap gap-1.5">
            {genres.map((g) => (
              <span key={g} className="bg-pixel-primary text-black font-mono text-[9px] px-2 py-0.5 border-2 border-black uppercase">
                {g}
              </span>
            ))}
          </div>

          {/* SVD istatistik */}
          {recommendation.matched_by !== undefined && (
            <div className="bg-surface-container-highest border-2 border-outline-variant p-3 space-y-1">
              <p className="font-mono text-[10px] text-on-surface-variant uppercase">
                SVD Eşleşme Skoru: <span className="text-pixel-secondary font-bold">{recommendation.matched_by} beğenilen filmle örtüşüyor</span>
              </p>
              {recommendation.liked_count !== undefined && (
                <p className="font-mono text-[10px] text-on-surface-variant uppercase">
                  Analiz edilen beğeni: <span className="text-pixel-primary font-bold">{recommendation.liked_count} film</span>
                </p>
              )}
            </div>
          )}

          {/* Aksiyonlar */}
          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <PixelButton onClick={onWatch} variant="primary" icon={Play} className="flex-1 justify-center py-4 text-sm font-bold">
              FİLMİ BAŞLAT
            </PixelButton>
            <PixelButton onClick={onNewSession} variant="surface" icon={RotateCcw} className="flex-1 justify-center py-4 text-sm">
              YENİ OTURUM
            </PixelButton>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

/* ========== SWIPE KART BİLEŞENİ ========== */

function SwipeCardComponent({
  movie,
  onSwipe,
  swipeDir,
  actionLabel,
}: {
  movie: SwipeCard;
  onSwipe: (type: "LIKE" | "DISLIKE" | "SKIP", dir: "left" | "right" | null, label: string) => void;
  swipeDir: "left" | "right" | null;
  actionLabel: string | null;
}) {
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-300, 300], [-18, 18]);
  const likeOpacity = useTransform(x, [0, 100], [0, 1]);
  const nopeOpacity = useTransform(x, [-100, 0], [1, 0]);

  const handleDragEnd = (_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    const threshold = 100;
    if (info.offset.x > threshold) onSwipe("LIKE", "right", "BEĞENDİM");
    else if (info.offset.x < -threshold) onSwipe("DISLIKE", "left", "BEĞENMEDİM");
  };

  const genres = movie.genres?.split("|").slice(0, 3) || [];

  return (
    <motion.div
      drag="x"
      dragConstraints={{ left: 0, right: 0 }}
      style={{ x, rotate }}
      onDragEnd={handleDragEnd}
      animate={
        swipeDir === "right"
          ? { x: 600, opacity: 0, rotate: 30 }
          : swipeDir === "left"
          ? { x: -600, opacity: 0, rotate: -30 }
          : { x: 0, opacity: 1, rotate: 0 }
      }
      transition={{ duration: 0.3 }}
      className="absolute inset-0 bg-surface-container border-4 border-black shadow-chunky-lg overflow-hidden cursor-grab active:cursor-grabbing select-none"
    >
      {/* Poster */}
      {movie.poster_url ? (
        <img src={movie.poster_url} alt={movie.title} className="w-full h-[60%] object-cover" draggable={false} />
      ) : (
        <div className="w-full h-[60%] bg-surface-container-highest flex items-center justify-center">
          <Film size={80} className="text-on-surface-variant opacity-30" />
        </div>
      )}

      {/* Sürükleme etiketleri */}
      <motion.div
        style={{ opacity: likeOpacity }}
        className="absolute top-6 left-5 bg-pixel-secondary text-black font-mono text-xl font-bold border-4 border-black px-3 py-1.5 rotate-[-12deg] uppercase"
      >
        BEĞENDİM
      </motion.div>
      <motion.div
        style={{ opacity: nopeOpacity }}
        className="absolute top-6 right-5 bg-glitch-red text-white font-mono text-xl font-bold border-4 border-black px-3 py-1.5 rotate-[12deg] uppercase"
      >
        BEĞENMEDİM
      </motion.div>

      {/* Aksiyon etiketi animasyonu */}
      {actionLabel && (
        <motion.div
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="absolute inset-0 flex items-center justify-center pointer-events-none bg-black/30"
        >
          <div className={`font-mono text-3xl md:text-4xl font-bold border-4 border-black px-6 py-3 ${
            actionLabel === "BEĞENDİM" ? "bg-pixel-secondary text-black"
            : actionLabel === "BEĞENMEDİM" ? "bg-glitch-red text-white"
            : "bg-pixel-tertiary text-black"
          }`}>
            {actionLabel === "BEĞENDİM" ? "♥" : actionLabel === "BEĞENMEDİM" ? "✗" : "👁"} {actionLabel}
          </div>
        </motion.div>
      )}

      {/* Film bilgisi */}
      <div className="p-4 md:p-5 space-y-2">
        <h3 className="font-mono text-sm md:text-base text-on-surface font-bold uppercase leading-tight line-clamp-2">
          {movie.title}
        </h3>
        <div className="flex items-center gap-3 flex-wrap">
          <span className="font-mono text-xs text-pixel-tertiary font-bold">{movie.year}</span>
          <span className="flex items-center gap-1 font-mono text-xs text-pixel-primary font-bold">
            <Star size={12} /> {movie.vote_average?.toFixed(1)}
          </span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {genres.map((g) => (
            <span key={g} className="bg-pixel-primary text-black font-mono text-[9px] px-2 py-0.5 border-2 border-black uppercase">
              {g}
            </span>
          ))}
        </div>
      </div>
    </motion.div>
  );
}
