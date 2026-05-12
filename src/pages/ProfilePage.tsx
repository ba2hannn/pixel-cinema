import { useState, useEffect } from "react";
import axios from "axios";
import { User, Heart, Eye, X, Film, Star, Loader2, ArrowLeft, LogOut, Trash2 } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { View, Movie } from "../types";
import { PixelButton, SectionHeader } from "../components/PixelUI";

interface InteractionMovie extends Movie {
  poster_url?: string;
  interaction_type: string;
  created_at: string;
}

export function ProfilePage({ onNavigate }: { onNavigate: (v: View, movie?: Movie) => void }) {
  const [history, setHistory] = useState<InteractionMovie[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"liked" | "disliked" | "watched">("liked");
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  const userId = localStorage.getItem("pixel_user_id");
  const email = localStorage.getItem("pixel_email") || "";

  useEffect(() => {
    if (!userId) return;
    axios.get(`http://127.0.0.1:8000/api/tinder/history/${userId}`)
      .then((res) => {
        if (res.data.status === "success") setHistory(res.data.data);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [userId]);

  if (!userId) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-6">
        <User size={64} className="text-pixel-primary opacity-50" />
        <p className="font-mono text-lg text-on-surface-variant uppercase">Profilini görüntülemek için giriş yapmalısın!</p>
        <PixelButton onClick={() => onNavigate("login")} variant="primary">GİRİŞ YAP</PixelButton>
      </div>
    );
  }

  const liked = history.filter((m) => m.interaction_type === "LIKE");
  const disliked = history.filter((m) => m.interaction_type === "DISLIKE");
  const watched = history.filter((m) => m.interaction_type === "WATCHED");

  const tabs = [
    { id: "liked" as const, label: "BEĞENİLEN", icon: Heart, count: liked.length, color: "text-pixel-secondary" },
    { id: "disliked" as const, label: "BEĞENİLMEYEN", icon: X, count: disliked.length, color: "text-glitch-red" },
    { id: "watched" as const, label: "İZLENEN", icon: Eye, count: watched.length, color: "text-pixel-tertiary" },
  ];

  const activeList = activeTab === "liked" ? liked : activeTab === "disliked" ? disliked : watched;

  const handleLogout = () => {
    localStorage.removeItem("pixel_token");
    localStorage.removeItem("pixel_email");
    localStorage.removeItem("pixel_user_id");
    onNavigate("home");
  };

  const handleDeleteAccount = async () => {
    if (!userId) return;
    try {
      const res = await axios.delete(`http://127.0.0.1:8000/api/auth/delete/${userId}`);
      if (res.data.status === "success") {
        localStorage.removeItem("pixel_token");
        localStorage.removeItem("pixel_email");
        localStorage.removeItem("pixel_user_id");
        onNavigate("home");
      }
    } catch {
      // hata
    }
  };

  return (
    <div className="space-y-12">
      {/* Profil Başlığı */}
      <div className="bg-surface-container border-4 border-black p-8 md:p-10 shadow-chunky-lg relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-2 bg-pixel-primary" />
        <div className="flex flex-col md:flex-row items-center gap-8">
          <div className="w-24 h-24 bg-pixel-secondary border-4 border-black flex items-center justify-center shadow-chunky-sm shrink-0">
            <User size={48} className="text-black" />
          </div>
          <div className="flex-1 text-center md:text-left space-y-2">
            <h1 className="font-mono text-2xl md:text-3xl text-pixel-primary uppercase font-bold italic">PROFİL</h1>
            <p className="font-mono text-sm text-on-surface-variant">{email}</p>
            <div className="flex items-center gap-6 justify-center md:justify-start font-mono text-xs text-on-surface-variant uppercase">
              <span className="flex items-center gap-1"><Heart size={14} className="text-pixel-secondary" /> {liked.length} beğeni</span>
              <span className="flex items-center gap-1"><Eye size={14} className="text-pixel-tertiary" /> {watched.length} izlenen</span>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={handleLogout}
              className="flex items-center gap-2 font-mono text-xs text-on-surface-variant hover:text-glitch-red uppercase border-2 border-outline-variant px-4 py-2 transition-colors cursor-pointer"
            >
              <LogOut size={16} /> ÇIKIŞ YAP
            </button>
            <button
              onClick={() => setShowDeleteModal(true)}
              className="flex items-center gap-2 font-mono text-xs text-glitch-red/70 hover:text-glitch-red uppercase border-2 border-glitch-red/40 hover:border-glitch-red px-4 py-2 transition-colors cursor-pointer"
            >
              <Trash2 size={16} /> HESABI SİL
            </button>
          </div>
        </div>
      </div>

      {/* Sekmeler */}
      <div className="flex gap-4 border-b-4 border-outline-variant overflow-x-auto pb-0">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 font-mono text-xs uppercase font-bold px-4 py-3 border-b-4 transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === tab.id
                ? `${tab.color} border-pixel-secondary -mb-1`
                : "text-on-surface-variant border-transparent hover:text-on-surface"
            }`}
          >
            <tab.icon size={16} /> {tab.label} ({tab.count})
          </button>
        ))}
      </div>

      {/* Film Listesi */}
      {loading ? (
        <div className="flex justify-center py-20">
          <Loader2 size={40} className="animate-spin text-pixel-secondary" />
        </div>
      ) : activeList.length === 0 ? (
        <div className="text-center py-20 space-y-4">
          <Film size={48} className="text-on-surface-variant opacity-30 mx-auto" />
          <p className="font-mono text-on-surface-variant uppercase">Bu kategoride henüz film yok</p>
          <PixelButton onClick={() => onNavigate("tinder")} variant="primary">KEŞFETMEYE BAŞLA</PixelButton>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 md:gap-6">
          {activeList.map((movie) => (
            <motion.div
              key={movie.movie_id}
              whileHover={{ y: -4 }}
              className="bg-surface-container border-4 border-black overflow-hidden shadow-chunky group cursor-pointer"
              onClick={() => onNavigate("details", movie)}
            >
              <div className="aspect-[2/3] bg-surface-container-highest relative overflow-hidden">
                {movie.poster_url ? (
                  <img src={movie.poster_url} alt={movie.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <Film size={40} className="text-on-surface-variant opacity-20" />
                  </div>
                )}
                <div className="absolute top-2 right-2 bg-black/80 text-pixel-tertiary font-mono text-[10px] px-2 py-0.5 border border-pixel-tertiary flex items-center gap-1">
                  <Star size={10} /> {movie.vote_average?.toFixed(1)}
                </div>
              </div>
              <div className="p-3 space-y-1">
                <h4 className="font-mono text-[11px] text-on-surface font-bold uppercase leading-tight line-clamp-2">{movie.title}</h4>
                <p className="font-mono text-[9px] text-on-surface-variant">{movie.year}</p>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Pixel Silme Onay Modalı */}
      <AnimatePresence>
        {showDeleteModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[200] flex items-center justify-center bg-black/60 px-4"
            onClick={() => setShowDeleteModal(false)}
          >
            <motion.div
              initial={{ scale: 0.85, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.85, opacity: 0 }}
              transition={{ type: "spring", stiffness: 300, damping: 25 }}
              className="bg-surface-container border-4 border-black shadow-chunky-lg p-8 max-w-sm w-full relative"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="absolute top-0 left-0 w-full h-2 bg-glitch-red" />

              <div className="flex flex-col items-center text-center gap-6">
                <div className="w-16 h-16 bg-glitch-red/20 border-4 border-glitch-red flex items-center justify-center">
                  <Trash2 size={32} className="text-glitch-red" />
                </div>

                <div className="space-y-3">
                  <h3 className="font-mono text-lg text-glitch-red uppercase font-bold italic">HESABI SİL</h3>
                  <p className="font-mono text-xs text-on-surface-variant leading-relaxed">
                    Hesabını ve tüm verilerini kalıcı olarak silmek istediğine emin misin?
                  </p>
                  <p className="font-mono text-[10px] text-glitch-red/80 uppercase font-bold">
                    Bu işlem geri alınamaz!
                  </p>
                </div>

                <div className="flex gap-4 w-full">
                  <PixelButton onClick={() => setShowDeleteModal(false)} variant="surface" className="flex-1 justify-center py-3 text-xs">
                    VAZGEÇ
                  </PixelButton>
                  <button
                    onClick={() => { setShowDeleteModal(false); handleDeleteAccount(); }}
                    className="flex-1 bg-glitch-red text-white border-4 border-black px-6 py-3 font-mono text-xs uppercase tracking-tighter shadow-chunky active:translate-x-1 active:translate-y-1 active:shadow-none transition-all cursor-pointer hover:bg-glitch-red/80"
                  >
                    SİL
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
