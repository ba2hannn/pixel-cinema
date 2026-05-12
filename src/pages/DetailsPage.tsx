import { useState, useEffect } from "react";
import axios from "axios";
import { ArrowLeft, Star, TrendingUp, Database, Zap, Info, Play, Plus, LayoutGrid, Clock, Loader2, X, Heart, Share2, Check, Eye } from "lucide-react";
import { motion } from "motion/react";
import { View, Movie } from "../types";
import { PixelButton, GenreBadge, SectionHeader } from "../components/PixelUI";
import { MovieCard } from "../components/MovieCard";

export function DetailsPage({ movie, onNavigate }: { movie: Movie, onNavigate: (v: View, movieArg?: Movie) => void }) {
  const posterUrl = (movie as any).poster_url || '';
  const genreList = movie.genres.split('|');
  const userId = localStorage.getItem("pixel_user_id");

  // API State'leri
  const [recommendations, setRecommendations] = useState<Movie[]>([]);
  const [loadingRecs, setLoadingRecs] = useState(true);

  // Oynatıcı (Iframe) State'i
  const [isPlaying, setIsPlaying] = useState(false);

  // Etkileşim state'leri
  const [isLiked, setIsLiked] = useState(false);
  const [isWatched, setIsWatched] = useState(false);
  const [isDisliked, setIsDisliked] = useState(false);
  const [notif, setNotif] = useState<string | null>(null);

  // Bildirim zamanlayıcı
  useEffect(() => {
    if (!notif) return;
    const t = setTimeout(() => setNotif(null), 2500);
    return () => clearTimeout(t);
  }, [notif]);

  const API = "http://127.0.0.1:8000";

  // Sayfa yüklendiğinde: AI önerileri + kullanıcının bu filmle ilgili durumunu çek
  useEffect(() => {
    setIsPlaying(false);
    setIsLiked(false);
    setIsWatched(false);
    setIsDisliked(false);
    window.scrollTo(0, 0);

    // AI önerileri
    const fetchRecommendations = async () => {
      setLoadingRecs(true);
      try {
        const response = await axios.get(`${API}/api/recommend/${movie.movie_id}`);
        if (response.data.status === "success") {
          setRecommendations(response.data.recommendations);
        }
      } catch {
        // hata
      } finally {
        setLoadingRecs(false);
      }
    };

    // Kullanıcının bu filmle olan etkileşimini kontrol et
    const fetchUserStatus = async () => {
      if (!userId) return;
      try {
        const res = await axios.get(`${API}/api/tinder/history/${userId}`);
        if (res.data.status === "success") {
          const entry = res.data.data.find((m: any) => m.movie_id === movie.movie_id);
          if (entry) {
            if (entry.interaction_type === "LIKE") setIsLiked(true);
            if (entry.interaction_type === "WATCHED") setIsWatched(true);
            if (entry.interaction_type === "DISLIKE") setIsDisliked(true);
          }
        }
      } catch {
        // hata
      }
    };

    fetchRecommendations();
    fetchUserStatus();
  }, [movie.movie_id, userId]);

  // --- Swipe API'sine kayıt gönderen yardımcı ---
  const saveInteraction = async (type: "LIKE" | "DISLIKE" | "WATCHED") => {
    if (!userId) return;
    try {
      await axios.post(`${API}/api/tinder/swipe`, {
        user_id: parseInt(userId),
        movie_id: movie.movie_id,
        interaction_type: type,
      });
    } catch {
      // sessiz
    }
  };

  // Listeme ekle / çıkar (LIKE toggle)
  const handleToggleLike = async () => {
    if (!userId) { onNavigate("login"); return; }
    if (isLiked) {
      setIsLiked(false);
      // Tekrar tıklayınca beğeniyi kaldır — DISLIKE olarak güncelle
      await saveInteraction("DISLIKE");
      setNotif("LİSTEDEN ÇIKARILDI");
    } else {
      setIsLiked(true);
      setIsDisliked(false);
      await saveInteraction("LIKE");
      setNotif("LİSTENE EKLENDİ!");
    }
  };

  // Paylaş (panoya kopyala)
  const handleShare = async () => {
    const text = `${movie.title} (${movie.year}) - PIXEL CINEMA`;
    try {
      await navigator.clipboard.writeText(text);
      setNotif("PANoya KOPYALANDI!");
    } catch {
      setNotif("KOPYALANAMADI");
    }
  };

  // Film oynat → WATCHED olarak kaydet
  const handlePlay = async () => {
    setIsPlaying(true);
    if (!userId) return;
    if (!isWatched) {
      setIsWatched(true);
      await saveInteraction("WATCHED");
      setNotif("İZLENENLERE EKLENDİ!");
    }
  };

  // Beğen / Beğenme (izlenen film için)
  const handleRate = async (type: "LIKE" | "DISLIKE") => {
    if (!userId) { onNavigate("login"); return; }
    if (type === "LIKE") {
      setIsLiked(true);
      setIsDisliked(false);
      await saveInteraction("LIKE");
      setNotif("BEĞENİLDİ!");
    } else {
      setIsDisliked(true);
      setIsLiked(false);
      await saveInteraction("DISLIKE");
      setNotif("BEĞENİLMEDİ");
    }
  };

  return (
    <div className="space-y-12 animate-in fade-in slide-in-from-bottom-8 duration-700">
      <button
        onClick={() => onNavigate("home")}
        className="flex items-center gap-2 font-mono text-xs text-pixel-secondary hover:text-pixel-primary transition-colors uppercase font-bold group"
      >
        <ArrowLeft size={16} className="group-hover:-translate-x-1 transition-transform" /> Listeye Geri Dön
      </button>

      {/* --- OYNATICI (IFRAME) ALANI --- */}
      {isPlaying && movie.imdb_id && (
        <div className="w-full bg-black border-4 border-pixel-secondary p-2 shadow-chunky-lg relative animate-in zoom-in duration-300">
          <button 
            onClick={() => setIsPlaying(false)}
            className="absolute -top-4 -right-4 bg-glitch-red text-white p-2 border-2 border-black hover:scale-110 z-10"
          >
            <X size={20} />
          </button>
          <div className="aspect-video w-full relative overflow-hidden">
            <iframe
              src={`https://streamimdb.ru/embed/movie/${movie.imdb_id}`}
              className="w-full h-full border-none absolute top-0 left-0"
              sandbox="allow-scripts allow-same-origin allow-presentation"
              allow="encrypted-media *; autoplay *"
              allowFullScreen
            ></iframe>
          </div>
          <div className="bg-pixel-secondary text-black text-center font-mono text-xs py-1 mt-2 uppercase font-bold">
            Sistem Bağlantısı Kuruldu: {movie.imdb_id}
          </div>
        </div>
      )}

      {/* FİLM BİLGİLERİ (ÜST KISIM) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-16 items-start">
        <div className="lg:col-span-4 lg:sticky lg:top-32">
          <div className="border-8 border-black p-1 bg-surface-container shadow-chunky-lg relative group">
             <img 
               src={posterUrl} 
               alt={movie.title} 
               className="w-full aspect-[2/3] object-cover"
               onError={(e) => { e.currentTarget.style.display = 'none'; }} 
             />
             <div className="absolute -bottom-6 -right-6 w-24 h-24 bg-pixel-primary border-4 border-black flex items-center justify-center transform rotate-12 shadow-chunky-sm group-hover:rotate-0 transition-transform">
                <span className="font-mono text-2xl text-black font-bold tracking-tighter">HD</span>
             </div>
             <div className="bg-pixel-tertiary p-6 border-t-8 border-black flex justify-between items-center">
               <div className="flex flex-col">
                  <span className="font-mono text-[10px] text-black/70 uppercase font-bold tracking-widest mb-1 italic">VİZYON YILI</span>
                  <span className="font-mono text-xl text-black font-bold tracking-tighter">{movie.year}</span>
               </div>
               <div className="flex gap-2 bg-black/10 p-2 border-2 border-black/20">
                 {[1,2,3,4,5].map(s => <Star key={s} size={18} className={s <= Math.round(movie.vote_average) ? "fill-black" : "text-black/10"} />)}
               </div>
             </div>
          </div>
        </div>

        <div className="lg:col-span-8 space-y-12">
          <header className="space-y-6">
            <h1 className="font-mono text-6xl text-pixel-primary pixel-text-shadow leading-tight uppercase font-bold tracking-tighter decoration-pixel-secondary decoration-8 italic underline-offset-8">
              {movie.title}
            </h1>
            <div className="flex flex-wrap gap-3">
              {genreList.map((g: string) => (
                <GenreBadge key={g} genre={g} color="bg-surface-container-highest" />
              ))}
              <span className="px-5 py-2 bg-glitch-red text-white font-mono text-xs border-4 border-black uppercase flex items-center gap-2 italic font-bold shadow-chunky-sm">
                <TrendingUp size={16} /> ⭐ {movie.vote_average}
              </span>
            </div>
          </header>

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-10">
            <div className="bg-surface-container-highest border-4 border-black p-10 relative overflow-hidden group">
               <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:rotate-12 transition-transform">
                  <Database size={100} />
               </div>
               <h4 className="font-mono text-xs text-pixel-secondary mb-8 uppercase flex items-center gap-3 font-bold border-b-4 border-black pb-4 italic tracking-widest">
                 <Info size={20} /> TEKNİK METAVERİ
               </h4>
               <ul className="space-y-6">
                 <li className="flex justify-between items-center text-sm font-bold border-b-2 border-outline-variant/30 pb-4">
                   <div className="flex items-center gap-4 text-on-surface-variant uppercase tracking-tighter">
                     <Database size={18} className="text-pixel-primary" />
                     Film ID
                   </div>
                   <span className="font-mono text-pixel-secondary text-lg">{movie.movie_id}</span>
                 </li>
                 <li className="flex justify-between items-center text-sm font-bold border-b-2 border-outline-variant/30 pb-4">
                   <div className="flex items-center gap-4 text-on-surface-variant uppercase tracking-tighter">
                     <Zap size={18} className="text-pixel-primary" />
                     IMDB ID
                   </div>
                   <span className="font-mono text-pixel-tertiary text-lg">{movie.imdb_id || '—'}</span>
                 </li>
                 <li className="flex justify-between items-center text-sm font-bold">
                   <div className="flex items-center gap-4 text-on-surface-variant uppercase tracking-tighter">
                     <Clock size={18} className="text-pixel-primary" />
                     TMDB ID
                   </div>
                   <span className="font-mono text-on-surface text-lg">{movie.tmdb_id || '—'}</span>
                 </li>
               </ul>
            </div>

            <div className="flex flex-col gap-6">
               {/* SİHİRLİ OYNAT BUTONU */}
               {movie.imdb_id ? (
                 <PixelButton
                   onClick={handlePlay}
                   icon={Play}
                   className="py-8 text-2xl tracking-tighter w-full justify-center shadow-chunky-lg hover:-translate-y-1 active:translate-y-0 transition-all font-bold"
                 >
                   FİLMİ OYNAT
                 </PixelButton>
               ) : (
                 <div className="py-8 text-xl font-mono text-center border-4 border-dashed border-outline-variant text-on-surface-variant uppercase">
                   Oynatıcı Bağlantısı Yok
                 </div>
               )}

               {/* İzlenme durumu */}
               {isWatched && (
                 <motion.div
                   initial={{ opacity: 0, y: -10 }}
                   animate={{ opacity: 1, y: 0 }}
                   className="bg-pixel-tertiary/20 border-4 border-pixel-tertiary p-4 flex items-center gap-3"
                 >
                   <Eye size={20} className="text-pixel-tertiary" />
                   <span className="font-mono text-xs text-pixel-tertiary uppercase font-bold">İZLENDİ</span>
                 </motion.div>
               )}

               <div className="grid grid-cols-2 gap-4">
                  <PixelButton
                    onClick={handleToggleLike}
                    variant={isLiked ? "primary" : "secondary"}
                    icon={isLiked ? Heart : Plus}
                    className="py-5 text-sm justify-center font-bold uppercase tracking-widest"
                  >
                    {isLiked ? "EKLENDİ" : "LİSTEM"}
                  </PixelButton>
                  <PixelButton onClick={handleShare} variant="surface" icon={Share2} className="py-5 text-sm justify-center uppercase font-bold tracking-widest">PAYLAŞ</PixelButton>
               </div>

               {/* Beğen / Beğenme — sadece izlendiyse göster */}
               {isWatched && (
                 <motion.div
                   initial={{ opacity: 0, y: 10 }}
                   animate={{ opacity: 1, y: 0 }}
                   className="flex gap-4"
                 >
                   <button
                     onClick={() => handleRate("LIKE")}
                     className={`flex-1 flex items-center justify-center gap-2 py-4 border-4 border-black font-mono text-sm uppercase font-bold transition-all cursor-pointer ${
                       isLiked
                         ? "bg-pixel-secondary text-black shadow-chunky"
                         : "bg-pixel-secondary/10 text-pixel-secondary hover:bg-pixel-secondary/20"
                     }`}
                   >
                     <Heart size={18} /> BEĞENDİM
                   </button>
                   <button
                     onClick={() => handleRate("DISLIKE")}
                     className={`flex-1 flex items-center justify-center gap-2 py-4 border-4 border-black font-mono text-sm uppercase font-bold transition-all cursor-pointer ${
                       isDisliked
                         ? "bg-glitch-red text-white shadow-chunky"
                         : "bg-glitch-red/10 text-glitch-red hover:bg-glitch-red/20"
                     }`}
                   >
                     <X size={18} /> BEĞENMEDİM
                   </button>
                 </motion.div>
               )}

               <div className="bg-black/5 border-2 border-dashed border-outline-variant p-5 text-center">
                  <p className="text-[10px] text-on-surface-variant font-bold uppercase tracking-widest">ID: {movie.movie_id} • AI-SVD: ACTIVE</p>
               </div>
            </div>
          </div>
        </div>
      </div>

      {/* --- YAPAY ZEKA ÖNERİLERİ ALANI (SVD MODELİ ÇIKTISI) --- */}
      <div className="mt-20 border-t-8 border-black pt-12">
        <SectionHeader title="Yapay Zeka Önerileri" />
        <p className="font-mono text-sm text-pixel-secondary mb-8 uppercase tracking-widest italic flex items-center gap-2">
          <Zap size={16} /> Matrix Factorization (SVD) modeli bu filmi sevenlerin bunları da sevdiğini tespit etti:
        </p>
        
        {loadingRecs ? (
          <div className="flex flex-col items-center justify-center py-12 text-pixel-tertiary">
             <Loader2 size={40} className="animate-spin mb-4" />
             <span className="font-mono uppercase tracking-widest">AI Matrisleri Hesaplanıyor...</span>
          </div>
        ) : recommendations.length > 0 ? (
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-6">
            {recommendations.map((recMovie) => (
              <MovieCard 
                key={recMovie.movie_id} 
                movie={recMovie} 
                // Önerilen filme tıklandığında yine bu detay sayfasını o film için açar
                onClick={() => onNavigate("details", recMovie)} 
              />
            ))}
          </div>
        ) : (
          <div className="text-center font-mono py-12 text-on-surface-variant border-4 border-dashed border-outline-variant">
            Yeterli veri olmadığı için benzer film bulunamadı.
          </div>
        )}
      </div>

      {/* Pixel Bildirim */}
      {notif && (
        <motion.div
          initial={{ opacity: 0, y: -30 }}
          animate={{ opacity: 1, y: 0 }}
          className="fixed top-24 left-1/2 -translate-x-1/2 z-[100] bg-surface-container-highest border-4 border-black px-6 py-3 shadow-chunky-lg"
        >
          <p className="font-mono text-sm text-pixel-secondary uppercase font-bold tracking-widest">{notif}</p>
        </motion.div>
      )}

    </div>
  );
}