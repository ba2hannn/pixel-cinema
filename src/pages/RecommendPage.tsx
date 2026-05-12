import { useState, useMemo, useRef, useEffect } from "react";
import axios from "axios";
import { Search, Zap, Loader2, AlertCircle, SlidersHorizontal, X, Film, ChevronLeft, ChevronRight, BarChart4 } from "lucide-react";
import { View, Movie } from "../types";
import { GENRES_LIST } from "../constants";
import { PixelButton } from "../components/PixelUI";
import { MovieCard } from "../components/MovieCard";

type SortKey = "rating" | "year" | "title";

export function RecommendPage({ onNavigate }: { onNavigate: (v: View, movie?: Movie) => void }) {
  // Arama filtreleri
  const [searchGenres, setSearchGenres] = useState<string[]>([]);
  const [searchMinRating, setSearchMinRating] = useState(2.5);
  const [searchMinYear, setSearchMinYear] = useState(0);
  const [searchMaxYear, setSearchMaxYear] = useState(2025);

  // Referans film
  const [refSearch, setRefSearch] = useState("");
  const [refSuggestions, setRefSuggestions] = useState<Movie[]>([]);
  const [selectedRef, setSelectedRef] = useState<Movie | null>(null);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const suggestionRef = useRef<HTMLDivElement>(null);

  // Sonuçlar
  const [rawResults, setRawResults] = useState<Movie[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);
  const [processTime, setProcessTime] = useState<number | null>(null);

  // Sonuç sonrası filtreler
  const [postGenre, setPostGenre] = useState<string>("");
  const [sortBy, setSortBy] = useState<SortKey>("rating");

  // Sayfalama
  const [currentPage, setCurrentPage] = useState(1);
  const ITEMS_PER_PAGE = 6;

  // Filtrelenmiş sonuçlar
  const filtered = useMemo(() => {
    let f = [...rawResults];
    if (postGenre) f = f.filter(m => m.genres.toLowerCase().includes(postGenre.toLowerCase()));
    if (sortBy === "rating") f.sort((a, b) => b.vote_average - a.vote_average);
    else if (sortBy === "year") f.sort((a, b) => b.year - a.year);
    else if (sortBy === "title") f.sort((a, b) => a.title.localeCompare(b.title));
    return f;
  }, [rawResults, postGenre, sortBy]);

  // Sayfalama hesaplaması
  const totalPages = Math.max(1, Math.ceil(filtered.length / ITEMS_PER_PAGE));
  const paginated = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return filtered.slice(start, start + ITEMS_PER_PAGE);
  }, [filtered, currentPage]);

  // Filtre değiştiğinde sayfayı sıfırla
  useEffect(() => { setCurrentPage(1); }, [rawResults, postGenre, sortBy]);

  // Sonuçlardaki benzersiz türler
  const resultGenres = useMemo(() => {
    const s = new Set<string>();
    rawResults.forEach(m => m.genres.split("|").forEach(g => { if (g) s.add(g); }));
    return Array.from(s).sort();
  }, [rawResults]);

  // Referans film arama (debounce)
  useEffect(() => {
    if (!refSearch || refSearch.length < 2) { setRefSuggestions([]); return; }
    if (searchTimer.current) clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(async () => {
      try {
        const res = await axios.get(`http://127.0.0.1:8000/api/search?q=${encodeURIComponent(refSearch)}&limit=6`);
        if (res.data.status === "success") setRefSuggestions(res.data.data);
      } catch { setRefSuggestions([]); }
    }, 300);
    return () => { if (searchTimer.current) clearTimeout(searchTimer.current); };
  }, [refSearch]);

  // Dışarı tıklayınca suggestion'ı kapat
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (suggestionRef.current && !suggestionRef.current.contains(e.target as Node)) setShowSuggestions(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  // Hesapla
  const handleSearch = async () => {
    setLoading(true);
    setError(null);
    setHasSearched(true);
    setPostGenre("");
    setSortBy("rating");
    setCurrentPage(1);
    setProcessTime(null);

    const genreParam = searchGenres.length > 0 ? searchGenres.join(",") : "";

    try {
      let url: string;

      if (selectedRef) {
        // SVD tabanlı öneri - referans film var
        url = `http://127.0.0.1:8000/api/recommend/${selectedRef.movie_id}?`;
        if (searchMinYear > 0) url += `min_year=${searchMinYear}&`;
        if (genreParam) url += `genre=${encodeURIComponent(genreParam)}&`;

        const res = await axios.get(url);
        if (res.data.status === "success") {
          let movies: Movie[] = res.data.recommendations || [];
          if (res.data.process_time_ms !== undefined) setProcessTime(res.data.process_time_ms);
          if (searchMinRating > 0) movies = movies.filter(m => m.vote_average >= searchMinRating);
          if (searchMaxYear < 2025) movies = movies.filter(m => m.year <= searchMaxYear);
          setRawResults(movies);
        } else {
          setError(res.data.message || "Sonuç bulunamadı.");
          setRawResults([]);
        }
      } else {
        // Filtre tabanlı keşif - referans film yok
        const params = new URLSearchParams();
        if (genreParam) params.set("genre", genreParam);
        if (searchMinRating > 0) params.set("min_rating", searchMinRating.toString());
        if (searchMinYear > 0) params.set("min_year", searchMinYear.toString());
        if (searchMaxYear < 2025) params.set("max_year", searchMaxYear.toString());
        params.set("limit", "60");

        url = `http://127.0.0.1:8000/api/discover?${params.toString()}`;

        const res = await axios.get(url);
        if (res.data.status === "success") {
          setRawResults(res.data.recommendations || []);
        } else {
          setError(res.data.message || "Sonuç bulunamadı.");
          setRawResults([]);
        }
      }
    } catch {
      setError("Sunucuya bağlanılamadı.");
      setRawResults([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Başlık - tam genişlik, iki sütunun üstünde */}
      <header className="bg-surface-container-highest border-4 border-black p-6 md:p-8 flex flex-col md:flex-row justify-between items-center gap-4 shadow-chunky relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-pixel-secondary/10 -rotate-45 translate-x-16 -translate-y-16" />
        <div className="space-y-2 relative z-10 text-center md:text-left">
          <h1 className="font-mono text-2xl md:text-3xl text-pixel-secondary uppercase leading-none font-bold">
            ÖNERİ SİSTEMİ
          </h1>
          <p className="text-xs text-on-surface-variant flex items-center justify-center md:justify-start gap-2 italic">
            <Zap size={16} className="text-pixel-tertiary" /> Film özelliklerine göre arayın, sonuçları filtreleyin.
          </p>
        </div>
        <div className="hidden md:block relative z-10">
          <div className="bg-black text-pixel-tertiary px-4 py-2 font-mono text-xs border-2 border-pixel-tertiary animate-pulse uppercase font-bold tracking-widest">
            MOTOR AKTİF
          </div>
        </div>
      </header>

      {/* ANA LAYOUT: Sol sidebar + Sağ sonuçlar */}
      <div className="flex flex-col lg:flex-row gap-6">

        {/* ===== SOL SIDEBAR (1/3) ===== */}
        <aside className="w-full lg:w-1/3 lg:min-w-[320px] lg:max-w-[400px]">
          <div className="lg:sticky lg:top-4 bg-surface-container border-4 border-black p-6 shadow-chunky space-y-5">

            {/* Sidebar başlık */}
            <h3 className="font-mono text-sm text-pixel-tertiary uppercase italic font-bold flex items-center gap-2">
              <SlidersHorizontal size={16} /> ARAMA KRİTERLERİ
            </h3>

            <div className="border-b-2 border-outline-variant pb-4 mb-4">
              {/* Tür seçimi - çoklu chip butonlar */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <label className="font-mono text-[10px] text-on-surface-variant uppercase font-bold">Türler</label>
                  {searchGenres.length > 0 && (
                    <button
                      onClick={() => setSearchGenres([])}
                      className="font-mono text-[9px] text-glitch-red uppercase hover:underline cursor-pointer"
                    >
                      TEMİZLE
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  {GENRES_LIST.map(g => {
                    const isSelected = searchGenres.includes(g);
                    return (
                      <button
                        key={g}
                        onClick={() => {
                          setSearchGenres(prev =>
                            isSelected ? prev.filter(x => x !== g) : [...prev, g]
                          );
                        }}
                        className={`px-2 py-1 font-mono text-[10px] border-2 uppercase transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-pixel-secondary border-black text-black font-bold shadow-chunky'
                            : 'bg-surface-container-lowest border-outline-variant text-on-surface-variant hover:border-pixel-secondary'
                        }`}
                      >
                        {g}
                      </button>
                    );
                  })}
                </div>
                {searchGenres.length > 0 && (
                  <p className="font-mono text-[9px] text-pixel-tertiary italic">
                    {searchGenres.length} tür seçili — seçilen tüm türleri içeren filmler gösterilecek
                  </p>
                )}
              </div>
            </div>

            <div className="border-b-2 border-outline-variant pb-4 mb-4">
              {/* Min puan */}
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <label className="font-mono text-[10px] text-on-surface-variant uppercase font-bold">Min. Puan</label>
                  <span className="font-mono text-sm text-pixel-tertiary font-bold">{searchMinRating}</span>
                </div>
                <input
                  type="range" min="0" max="5" step="0.5" value={searchMinRating}
                  onChange={(e) => setSearchMinRating(parseFloat(e.target.value))}
                  className="w-full h-3 bg-surface-container-lowest border-2 border-black accent-pixel-secondary cursor-pointer"
                />
              </div>
            </div>

            <div className="border-b-2 border-outline-variant pb-4 mb-4">
              {/* Yıl aralığı */}
              <div className="space-y-2">
                <label className="font-mono text-[10px] text-on-surface-variant uppercase font-bold">Yıl Aralığı</label>
                <div className="flex gap-3">
                  <div className="flex-1">
                    <input
                      type="number" placeholder="Min" value={searchMinYear || ""}
                      onChange={(e) => setSearchMinYear(parseInt(e.target.value) || 0)}
                      className="w-full bg-surface-container-lowest border-4 border-black px-3 py-3 font-mono text-xs focus:border-pixel-primary outline-none"
                    />
                  </div>
                  <span className="self-center font-mono text-on-surface-variant">-</span>
                  <div className="flex-1">
                    <input
                      type="number" placeholder="Max" value={searchMaxYear < 2025 ? searchMaxYear : ""}
                      onChange={(e) => setSearchMaxYear(parseInt(e.target.value) || 2025)}
                      className="w-full bg-surface-container-lowest border-4 border-black px-3 py-3 font-mono text-xs focus:border-pixel-primary outline-none"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="border-b-2 border-outline-variant pb-4 mb-4">
              {/* Referans film (opsiyonel) */}
              <div className="space-y-2 relative" ref={suggestionRef}>
                <label className="font-mono text-[10px] text-on-surface-variant uppercase font-bold italic">
                  Referans Film <span className="opacity-50">(opsiyonel — seçilirse yapay zeka ile benzer filmler bulunur)</span>
                </label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant" size={14} />
                  <input
                    type="text"
                    value={selectedRef ? selectedRef.title : refSearch}
                    onChange={(e) => { setRefSearch(e.target.value); setSelectedRef(null); setShowSuggestions(true); }}
                    onFocus={() => { if (refSuggestions.length > 0) setShowSuggestions(true); }}
                    placeholder="Film adı yazın... (Örn: Inception)"
                    className="w-full bg-surface-container-lowest border-4 border-black pl-9 pr-4 py-2.5 font-mono text-xs focus:border-pixel-primary outline-none"
                  />
                  {selectedRef && (
                    <button
                      onClick={() => { setSelectedRef(null); setRefSearch(""); setRefSuggestions([]); }}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-glitch-red hover:scale-110 cursor-pointer"
                    >
                      <X size={16} />
                    </button>
                  )}
                </div>

                {/* Arama önerileri dropdown */}
                {showSuggestions && refSuggestions.length > 0 && !selectedRef && (
                  <div className="absolute z-50 w-full bg-surface-container border-4 border-black shadow-chunky-lg mt-1 max-h-64 overflow-y-auto">
                    {refSuggestions.map(m => (
                      <button
                        key={m.movie_id}
                        onClick={() => { setSelectedRef(m); setRefSearch(""); setShowSuggestions(false); }}
                        className="w-full flex items-center gap-3 p-3 hover:bg-surface-container-highest transition-colors cursor-pointer text-left border-b-2 border-outline-variant last:border-0"
                      >
                        <Film size={14} className="text-pixel-secondary shrink-0" />
                        <div className="flex-1 min-w-0">
                          <span className="font-mono text-xs text-pixel-primary font-bold block truncate">{m.title}</span>
                          <span className="font-mono text-[9px] text-on-surface-variant">{m.year} • {m.genres.split("|")[0]}</span>
                        </div>
                        <span className="font-mono text-[10px] text-pixel-tertiary font-bold shrink-0">⭐ {m.vote_average}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Hesapla butonu */}
            <PixelButton
              onClick={handleSearch}
              variant="tertiary"
              className="w-full justify-center py-4 text-sm font-bold shadow-chunky-lg hover:-translate-y-1 active:translate-y-0 transition-transform"
            >
              {loading ? "HESAPLANIYOR..." : "ÖNERİLERİ BUL"}
            </PixelButton>
          </div>
        </aside>

        {/* ===== SAĞ İÇERİK ALANI (2/3) ===== */}
        <main className="flex-1 min-w-0 space-y-6">

          {/* YÜKLENİYOR */}
          {loading && (
            <div className="flex flex-col items-center justify-center py-20 text-pixel-tertiary bg-surface-container border-4 border-black shadow-chunky">
              <Loader2 size={50} className="animate-spin mb-4" />
              <p className="font-mono text-sm uppercase tracking-widest animate-pulse">
                {selectedRef ? "Yapay Zeka Çalışıyor..." : "Filmler Aranıyor..."}
              </p>
            </div>
          )}

          {/* HATA */}
          {error && !loading && (
            <div className="flex flex-col items-center justify-center py-16 text-glitch-red bg-black/20 border-4 border-dashed border-glitch-red">
              <AlertCircle size={50} className="mb-4" />
              <p className="font-mono text-sm uppercase tracking-widest font-bold text-center">{error}</p>
            </div>
          )}

          {/* SONUÇLAR */}
          {hasSearched && !loading && !error && (
            <>
              {/* Sonuç üstü filtre barı */}
              <div className="flex flex-wrap items-center gap-2 bg-surface-container border-4 border-black p-3 shadow-chunky">
                <span className="font-mono text-[10px] text-on-surface-variant uppercase font-bold mr-1">Sırala:</span>
                {([
                  { key: "rating" as SortKey, label: "PUAN" },
                  { key: "year" as SortKey, label: "YIL" },
                  { key: "title" as SortKey, label: "A-Z" },
                ]).map(s => (
                  <button
                    key={s.key}
                    onClick={() => setSortBy(s.key)}
                    className={`px-3 py-1 font-mono text-[10px] border-2 uppercase transition-all cursor-pointer ${
                      sortBy === s.key
                        ? 'bg-pixel-secondary border-black text-black font-bold'
                        : 'bg-surface-container-highest border-outline-variant text-on-surface-variant hover:border-pixel-secondary'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}

                {resultGenres.length > 0 && (
                  <>
                    <span className="font-mono text-[10px] text-on-surface-variant uppercase font-bold ml-3 mr-1">Tür:</span>
                    {postGenre && (
                      <button
                        onClick={() => setPostGenre("")}
                        className="px-2 py-1 font-mono text-[9px] bg-glitch-red text-white border-2 border-black uppercase cursor-pointer"
                      >
                        TEMİZLE
                      </button>
                    )}
                    {resultGenres.map(g => (
                      <button
                        key={g}
                        onClick={() => setPostGenre(postGenre === g ? "" : g)}
                        className={`px-2 py-1 font-mono text-[9px] border-2 uppercase transition-all cursor-pointer ${
                          postGenre === g
                            ? 'bg-pixel-secondary border-black text-black font-bold'
                            : 'bg-surface-container-highest border-outline-variant text-on-surface-variant hover:border-pixel-secondary'
                        }`}
                      >
                        {g}
                      </button>
                    ))}
                  </>
                )}

                <span className="ml-auto font-mono text-[10px] text-on-surface-variant font-bold">
                  {filtered.length} film — Sayfa {currentPage} / {totalPages}
                </span>
              </div>

              {/* Sonuç yoksa */}
              {filtered.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-on-surface-variant bg-black/10 border-4 border-dashed border-outline-variant">
                  <Search size={50} className="mb-4 opacity-50" />
                  <p className="font-mono text-sm uppercase tracking-widest font-bold">Filtrelere uygun film bulunamadı.</p>
                </div>
              ) : (
                <>
                  {/* Film kartları grid */}
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-4 md:gap-6">
                    {paginated.map(movie => (
                      <MovieCard key={movie.movie_id} movie={movie} onClick={() => onNavigate("details", movie)} />
                    ))}
                  </div>

                  {/* Sayfalama */}
                  {totalPages > 1 && (
                    <div className="flex items-center justify-center gap-2 pt-4">
                      <button
                        onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                        disabled={currentPage === 1}
                        className="flex items-center gap-1 px-3 py-2 font-mono text-[10px] uppercase border-2 border-black transition-all cursor-pointer bg-surface-container-highest text-on-surface-variant hover:border-pixel-secondary disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:border-black"
                      >
                        <ChevronLeft size={14} /> ÖNCEKİ
                      </button>

                      <div className="flex items-center gap-1">
                        {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                          <button
                            key={page}
                            onClick={() => setCurrentPage(page)}
                            className={`w-8 h-8 font-mono text-[10px] border-2 uppercase transition-all cursor-pointer ${
                              currentPage === page
                                ? 'bg-pixel-secondary border-black text-black font-bold shadow-chunky'
                                : 'bg-surface-container-highest border-outline-variant text-on-surface-variant hover:border-pixel-secondary'
                            }`}
                          >
                            {page}
                          </button>
                        ))}
                      </div>

                      <button
                        onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                        disabled={currentPage === totalPages}
                        className="flex items-center gap-1 px-3 py-2 font-mono text-[10px] uppercase border-2 border-black transition-all cursor-pointer bg-surface-container-highest text-on-surface-variant hover:border-pixel-secondary disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:border-black"
                      >
                        SONRAKİ <ChevronRight size={14} />
                      </button>
                    </div>
                  )}
                </>
              )}

              {/* Sistem Notu - gerçek yanıt süresi */}
              {selectedRef && processTime !== null && (
                <div className="bg-surface-container-highest border-4 border-black p-6 flex items-center gap-6 text-sm shadow-chunky border-l-8 border-l-pixel-secondary">
                  <BarChart4 size={28} className="text-pixel-secondary shrink-0" />
                  <p className="text-on-surface italic leading-relaxed">
                    <span className="font-bold text-pixel-secondary uppercase not-italic">Sistem Notu:</span><br/>
                    Sonuçlar SVD matris tabanlı yapay zeka ve PostgreSQL ile filtrelendi.
                    <span className="block mt-2 font-mono text-pixel-tertiary">
                      Gerçek Zamanlı Yanıt Süresi: <span className="font-bold text-lg">{processTime} ms</span>
                    </span>
                  </p>
                </div>
              )}
            </>
          )}

          {/* Henüz arama yapılmadıysa */}
          {!hasSearched && !loading && (
            <div className="flex flex-col items-center justify-center py-20 text-on-surface-variant bg-surface-container border-4 border-dashed border-outline-variant shadow-chunky">
              <Film size={50} className="mb-4 opacity-50" />
              <p className="font-mono text-sm uppercase tracking-widest font-bold text-center px-4">
                Kriterleri belirle ve "ÖNERİLERİ BUL" butonuna bas.
              </p>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
