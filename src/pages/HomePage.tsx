import { useState, useEffect } from "react";
import axios from "axios";
import { Star, Play, Info, Zap, Loader2 } from "lucide-react";
import { View, Movie } from "../types";
import { PixelButton, SectionHeader } from "../components/PixelUI";
import { MovieCard } from "../components/MovieCard";

interface HomePageProps {
  onNavigate: (view: View, movie?: Movie) => void;
}

interface HomeData {
  hero: Movie | null;
  popular: Movie[];
  newest: Movie[];
  top_rated: Movie[];
}

// Sekmeler arası geçişte veriyi koruyan modül düzeyinde cache
// F5 ile sayfa yenilendiğinde sıfırlanır, sekme değişiminde korunur
let _homeCache: HomeData | null = null;

export function HomePage({ onNavigate }: HomePageProps) {
  const [homeData, setHomeData] = useState<HomeData>(_homeCache || { hero: null, popular: [], newest: [], top_rated: [] });
  const [loading, setLoading] = useState(_homeCache === null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Cache varsa tekrar çekme
    if (_homeCache) return;

    const fetchHomeData = async () => {
      try {
        setLoading(true);
        const response = await axios.get("http://127.0.0.1:8000/api/homepage");

        if (response.data.status === "success") {
          const data = response.data.data as HomeData;
          _homeCache = data;
          setHomeData(data);
        } else {
          setError("Filmler yüklenemedi.");
        }
      } catch (err) {
        console.error("API Bağlantı Hatası:", err);
        setError("Sunucuya bağlanılamadı. Lütfen API'nin çalıştığından emin olun.");
      } finally {
        setLoading(false);
      }
    };

    fetchHomeData();
  }, []);

  // Yükleniyor durumu
  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-pixel-secondary space-y-4">
        <Loader2 size={48} className="animate-spin" />
        <p className="font-mono uppercase tracking-widest animate-pulse">Sistem Başlatılıyor...</p>
      </div>
    );
  }

  // Hata durumu
  if (error || !homeData.hero) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-glitch-red space-y-4">
        <Zap size={48} />
        <p className="font-mono uppercase text-xl font-bold">Kritik Hata: {error}</p>
        <p className="font-mono text-sm text-on-surface-variant">Uvicorn sunucusunu çalıştırdığınıza emin olun.</p>
      </div>
    );
  }

  const heroMovie = homeData.hero;

  // "Türüne Göre Kesfet" icin popular'dan rastgele 5 film sec
  const discoverMovies = [...homeData.popular]
    .sort(() => Math.random() - 0.5)
    .slice(0, 5);

  const categories = [
    { title: "EN POPÜLERLER", movies: homeData.popular },
    { title: "EN YENİLER", movies: homeData.newest },
    { title: "EN ÇOK PUANLANANLAR", movies: homeData.top_rated },
    { title: "TÜRÜNE GÖRE KEŞFET", movies: discoverMovies },
  ];

  return (
    <div className="space-y-16">
      {/* Hero Movie */}
      <section
        className="relative h-[500px] lg:h-[550px] border-4 border-black bg-black shadow-chunky-lg overflow-hidden group cursor-pointer flex"
        onClick={() => onNavigate("details", heroMovie)}
      >
        {/* Sol taraf - Yazı */}
        <div className="relative z-10 w-1/2 flex flex-col justify-end p-12">
          <div className="absolute inset-0 bg-gradient-to-r from-black via-black/90 to-transparent" />
          <div className="relative z-10 space-y-6">
            <div className="inline-flex items-center gap-2 bg-pixel-secondary text-black px-2 py-1 font-mono text-[10px] uppercase border-2 border-black font-bold">
              <Star size={12} className="fill-black" /> ÖNE ÇIKAN FİLM ({heroMovie.vote_average})
            </div>
            <h2 className="font-mono text-4xl lg:text-5xl text-pixel-primary pixel-text-shadow uppercase leading-none font-bold">
              {heroMovie.title}
            </h2>
            <p className="text-on-surface text-sm line-clamp-3 leading-relaxed opacity-90 italic font-mono">
              Tür: {heroMovie.genres.split('|').join(' • ')} | Çıkış Yılı: {heroMovie.year}
            </p>
            <div className="flex gap-4">
               <PixelButton onClick={(e) => { e.stopPropagation(); onNavigate("recommend"); }} icon={Play}>BENZERLERİNİ BUL</PixelButton>
               <PixelButton onClick={(e) => { e.stopPropagation(); onNavigate("details", heroMovie); }} variant="secondary" icon={Info}>AYRINTILAR</PixelButton>
            </div>
          </div>
        </div>

        {/* Sağ taraf - Afiş */}
        <div className="w-1/2 relative overflow-hidden">
          <img
            src={(heroMovie as any).poster_url || ''}
            alt={heroMovie.title}
            onError={(e) => { e.currentTarget.style.display = 'none'; }}
            className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-700"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-black via-black/40 to-transparent" />
        </div>
      </section>

      {/* Movie Rows (Film Kategorileri) */}
      {categories.map((cat, idx) => (
        cat.movies.length > 0 && (
          <section key={idx}>
            <SectionHeader title={cat.title} onSeeAll={() => onNavigate("recommend")} />
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-6">
              {cat.movies.map(movie => (
                <MovieCard key={movie.movie_id} movie={movie} onClick={() => onNavigate("details", movie)} />
              ))}
            </div>
          </section>
        )
      ))}

      {/* CTA Box */}
      <section className="bg-surface-container border-4 border-black p-12 text-center shadow-chunky space-y-6 relative overflow-hidden">
         <div className="absolute -top-10 -right-10 opacity-5 rotate-12">
            <Zap size={200} />
         </div>
         <h3 className="font-mono text-2xl text-pixel-secondary uppercase italic leading-none relative z-10">Sana Özel Öneriler İster Misin?</h3>
         <p className="text-sm text-on-surface-variant max-w-xl mx-auto relative z-10">
            Gelişmiş Yapay Zeka algoritmamız ile yüzbinlerce kullanıcı arasından sana en yakın olanları buluyor ve onların beğendiği filmleri sana öneriyoruz.
         </p>
         <PixelButton onClick={() => onNavigate("recommend")} icon={Zap} variant="tertiary" className="mx-auto relative z-10">HEMEN BAŞLA</PixelButton>
      </section>
    </div>
  );
}
