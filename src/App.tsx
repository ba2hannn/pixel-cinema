import { useState, useEffect } from "react";
import { Search, Terminal, Zap, User, LogOut, Menu, X, Heart } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { View, Movie } from "./types";
import { PixelButton } from "./components/PixelUI";
import { HomePage } from "./pages/HomePage";
import { AnalysisPage } from "./pages/AnalysisPage";
import { RecommendPage } from "./pages/RecommendPage";
import { DetailsPage } from "./pages/DetailsPage";
import { AuthPage } from "./pages/AuthPage";
import { TinderPage } from "./pages/TinderPage";
import { ProfilePage } from "./pages/ProfilePage";

const viewToPath: Record<View, string> = {
  home: "/",
  recommend: "/oneri",
  tinder: "/kesfet",
  analysis: "/proje-analiz",
  details: "/film",
  profile: "/profil",
  login: "/giris",
  register: "/kayit",
};

const pathToView = (path: string): { view: View; movieId?: string } => {
  const segments = path.replace(/\/+$/, "").split("/");
  switch (segments[1]) {
    case "":
    case undefined:
      return { view: "home" };
    case "oneri":
      return { view: "recommend" };
    case "kesfet":
      return { view: "tinder" };
    case "proje-analiz":
      return { view: "analysis" };
    case "film":
      return { view: "details", movieId: segments[2] };
    case "profil":
      return { view: "profile" };
    case "giris":
      return { view: "login" };
    case "kayit":
      return { view: "register" };
    default:
      return { view: "home" };
  }
};

export default function App() {
  const [currentView, setCurrentView] = useState<View>(() => pathToView(window.location.pathname).view);
  const [selectedMovie, setSelectedMovie] = useState<Movie | null>(null);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userEmail, setUserEmail] = useState("");
  const [notification, setNotification] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem("pixel_token");
    const email = localStorage.getItem("pixel_email");
    if (token && email) {
      setIsLoggedIn(true);
      setUserEmail(email);
    }
  }, []);

  useEffect(() => {
    const onPopState = () => {
      const { view, movieId } = pathToView(window.location.pathname);
      setCurrentView(view);
      if (view === "details" && movieId) {
        // Movie details requires the full movie object; if not available, go home
      }
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  useEffect(() => {
    if (!notification) return;
    const timer = setTimeout(() => setNotification(null), 3000);
    return () => clearTimeout(timer);
  }, [notification]);

  const navigate = (view: View, movie?: Movie) => {
    if (movie) setSelectedMovie(movie);
    setCurrentView(view);
    setMobileMenuOpen(false);
    window.scrollTo(0, 0);
    const token = localStorage.getItem("pixel_token");
    const email = localStorage.getItem("pixel_email");
    setIsLoggedIn(!!token);
    if (email) setUserEmail(email);

    const path = movie ? `${viewToPath[view]}/${movie.movie_id}` : viewToPath[view];
    if (window.location.pathname !== path) {
      window.history.pushState(null, "", path);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("pixel_token");
    localStorage.removeItem("pixel_email");
    localStorage.removeItem("pixel_user_id");
    setIsLoggedIn(false);
    setUserEmail("");
    setNotification("ÇIKIŞ YAPILDI");
    navigate("home");
  };

  const navItems = [
    { id: "home", label: "ANA SAYFA" },
    { id: "recommend", label: "ÖNERİ" },
    { id: "tinder", label: "KEŞFET" },
    { id: "analysis", label: "PROJE & ANALİZ" },
  ];

  return (
    <div className="min-h-screen font-sans bg-surface text-on-surface">
      {/* Navbar */}
      <nav className="sticky top-0 bg-surface border-b-4 border-outline-variant z-50 shadow-chunky">
        <div className="max-w-7xl mx-auto px-4 md:px-8 py-3 md:py-4 flex justify-between items-center gap-4">
          {/* Logo */}
          <div
            onClick={() => navigate("home")}
            className="font-mono text-lg md:text-xl italic text-pixel-tertiary cursor-pointer hover:scale-105 transition-transform shrink-0"
          >
            PIXEL CINEMA
          </div>

          {/* Desktop Nav */}
          <div className="hidden md:flex gap-6 lg:gap-8 items-center">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => navigate(item.id as View)}
                className={`font-mono text-xs lg:text-sm uppercase tracking-tighter cursor-pointer transition-colors whitespace-nowrap ${
                  currentView === item.id
                    ? "text-pixel-secondary border-b-4 border-pixel-secondary pb-1"
                    : "text-on-surface-variant hover:text-pixel-secondary"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {/* Desktop Sağ Taraf */}
          <div className="hidden md:flex items-center gap-3">
            {isLoggedIn ? (
              <div className="flex items-center gap-3">
                <button
                  onClick={() => navigate("profile")}
                  className="flex items-center gap-2 bg-surface-container border-2 border-pixel-primary px-3 py-1.5 cursor-pointer hover:bg-surface-container-highest transition-colors"
                >
                  <User size={14} className="text-pixel-primary" />
                  <span className="font-mono text-[10px] text-pixel-primary uppercase font-bold truncate max-w-[100px]">
                    {userEmail}
                  </span>
                </button>
                <button
                  onClick={handleLogout}
                  className="flex items-center gap-1 font-mono text-[10px] text-on-surface-variant hover:text-glitch-red uppercase transition-colors cursor-pointer"
                >
                  <LogOut size={14} /> ÇIKIŞ
                </button>
              </div>
            ) : (
              <PixelButton onClick={() => navigate("login")} variant="surface" className="px-4 py-2 text-xs">
                GİRİŞ YAP
              </PixelButton>
            )}
            <div className="hidden lg:flex items-center bg-surface-container border-2 border-outline px-3 py-1.5">
              <Search size={16} className="text-pixel-secondary mr-2" />
              <input placeholder="Arama..." className="bg-transparent border-none focus:outline-none font-sans text-xs w-24" />
            </div>
          </div>

          {/* Mobil Hamburger */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 cursor-pointer"
          >
            {mobileMenuOpen ? <X size={24} className="text-pixel-primary" /> : <Menu size={24} className="text-pixel-primary" />}
          </button>
        </div>

        {/* Mobil Menü */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="md:hidden overflow-hidden border-t-2 border-outline-variant bg-surface-container"
            >
              <div className="px-4 py-4 space-y-2">
                {navItems.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => navigate(item.id as View)}
                    className={`block w-full text-left font-mono text-sm uppercase py-2 px-3 cursor-pointer ${
                      currentView === item.id ? "text-pixel-secondary bg-surface-container-highest" : "text-on-surface-variant"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}

                {isLoggedIn ? (
                  <>
                    <button
                      onClick={() => navigate("profile")}
                      className="flex items-center gap-2 w-full font-mono text-sm uppercase py-2 px-3 text-pixel-primary cursor-pointer"
                    >
                      <User size={16} /> PROFİL
                    </button>
                    <button
                      onClick={handleLogout}
                      className="flex items-center gap-2 w-full font-mono text-sm uppercase py-2 px-3 text-glitch-red cursor-pointer"
                    >
                      <LogOut size={16} /> ÇIKIŞ YAP
                    </button>
                  </>
                ) : (
                  <button
                    onClick={() => navigate("login")}
                    className="block w-full text-left font-mono text-sm uppercase py-2 px-3 text-pixel-secondary cursor-pointer"
                  >
                    GİRİŞ YAP
                  </button>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </nav>

      {/* Ana İçerik */}
      <AnimatePresence mode="wait">
        <motion.main
          key={currentView}
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 1.02 }}
          transition={{ duration: 0.3 }}
          className="max-w-7xl mx-auto px-4 md:px-8 py-6 md:py-10"
        >
          {currentView === "home" && <HomePage onNavigate={navigate} />}
          {currentView === "analysis" && <AnalysisPage onNavigate={navigate} />}
          {currentView === "recommend" && <RecommendPage onNavigate={navigate} />}
          {currentView === "tinder" && <TinderPage onNavigate={navigate} />}
          {currentView === "profile" && <ProfilePage onNavigate={navigate} />}
          {currentView === "details" && selectedMovie && (
            <DetailsPage movie={selectedMovie} onNavigate={navigate} />
          )}
          {currentView === "login" && <AuthPage type="login" onNavigate={navigate} />}
          {currentView === "register" && <AuthPage type="register" onNavigate={navigate} />}
        </motion.main>
      </AnimatePresence>

      {/* Pixel Bildirim */}
      <AnimatePresence>
        {notification && (
          <motion.div
            initial={{ opacity: 0, y: -40 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -40 }}
            className="fixed top-20 left-1/2 -translate-x-1/2 z-[100] bg-surface-container-highest border-4 border-black px-6 py-3 shadow-chunky-lg"
          >
            <p className="font-mono text-sm text-pixel-secondary uppercase font-bold tracking-widest">{notification}</p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Footer */}
      <footer className="bg-surface-container-highest border-t-4 border-outline-variant mt-20">
        <div className="max-w-7xl mx-auto px-4 md:px-8 py-8 md:py-12 flex flex-col md:flex-row justify-between items-center gap-6 text-center md:text-left">
          <div className="flex flex-col gap-2">
            <span className="font-mono text-xl text-pixel-primary">PIXEL CINEMA</span>
            <span className="font-mono text-[10px] text-on-surface-variant uppercase">
              Web Tabanlı Film Öneri Sistemi Projesi &bull; 2026
            </span>
          </div>
          <div className="flex gap-4">
            <div className="w-10 h-10 border-2 border-outline-variant flex items-center justify-center hover:bg-surface-container transition-colors cursor-pointer">
              <Terminal size={18} className="text-pixel-primary" />
            </div>
            <div className="w-10 h-10 border-2 border-outline-variant flex items-center justify-center hover:bg-surface-container transition-colors cursor-pointer">
              <Zap size={18} className="text-pixel-primary" />
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
