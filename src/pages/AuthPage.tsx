import React, { useState } from "react";
import axios from "axios";
import { LogIn, UserPlus, Mail, Lock, Loader2, AlertCircle } from "lucide-react";
import { motion } from "motion/react";
import { View } from "../types";
import { PixelButton } from "../components/PixelUI";

export function AuthPage({ type, onNavigate }: { type: "login" | "register", onNavigate: (v: View) => void }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!email || !password) return setError("Tüm alanları doldurunuz.");
    if (type === "register" && password !== confirmPassword) return setError("Şifreler uyuşmuyor!");

    setLoading(true);

    try {
      if (type === "register") {
        const res = await axios.post("http://127.0.0.1:8000/api/auth/register", { email, password });
        if (res.data.status === "success") {
          setSuccess("KAYIT BAŞARILI! YÖNLENDİRİLİYORSUNUZ...");
          setTimeout(() => onNavigate("login"), 1500);
        } else setError(res.data.message);
      } else {
        const res = await axios.post("http://127.0.0.1:8000/api/auth/login", { email, password });
        if (res.data.status === "success") {
          localStorage.setItem("pixel_token", res.data.token);
          localStorage.setItem("pixel_email", res.data.email);
          localStorage.setItem("pixel_user_id", res.data.user_id);
          onNavigate("home");
        } else setError(res.data.message);
      }
    } catch {
      setError("Sunucuya bağlanılamadı.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[70vh] flex items-center justify-center">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-surface-container border-4 border-black p-10 shadow-chunky-lg w-full max-w-md relative overflow-hidden"
      >
        <div className="absolute top-0 left-0 w-full h-2 bg-pixel-secondary" />

        <header className="mb-8 text-center">
          <div className="w-20 h-20 bg-surface-container-highest border-4 border-black mx-auto mb-6 flex items-center justify-center shadow-chunky-sm">
            {type === "login" ? <LogIn size={40} className="text-pixel-secondary" /> : <UserPlus size={40} className="text-pixel-primary" />}
          </div>
          <h1 className="font-mono text-2xl uppercase italic text-pixel-primary font-bold">{type === "login" ? "Kullanıcı Girişi" : "Yeni Kayıt"}</h1>
        </header>

        {error && (
          <div className="mb-6 bg-glitch-red/20 border-2 border-glitch-red p-3 flex items-center gap-3 text-glitch-red text-xs font-mono font-bold">
            <AlertCircle size={16} /> {error}
          </div>
        )}

        {success && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6 bg-pixel-secondary/20 border-2 border-pixel-secondary p-3 flex items-center gap-3 text-pixel-secondary text-xs font-mono font-bold"
          >
            <UserPlus size={16} /> {success}
          </motion.div>
        )}

        <form className="space-y-6" onSubmit={handleSubmit}>
          <div className="space-y-3">
            <label className="font-mono text-[10px] text-on-surface-variant uppercase flex items-center gap-2 font-bold italic">
              <Mail size={14} /> E-Posta
            </label>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full bg-surface-container-lowest border-4 border-black px-4 py-4 font-mono text-sm focus:border-pixel-secondary outline-none shadow-inner" required />
          </div>

          <div className="space-y-3">
            <label className="font-mono text-[10px] text-on-surface-variant uppercase flex items-center gap-2 font-bold italic">
              <Lock size={14} /> Şifre
            </label>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full bg-surface-container-lowest border-4 border-black px-4 py-4 font-mono text-sm focus:border-pixel-secondary outline-none shadow-inner" required />
          </div>

          {type === "register" && (
            <div className="space-y-3">
              <label className="font-mono text-[10px] text-on-surface-variant uppercase flex items-center gap-2 font-bold italic">
                <Lock size={14} /> Şifre Tekrar
              </label>
              <input type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className="w-full bg-surface-container-lowest border-4 border-black px-4 py-4 font-mono text-sm focus:border-pixel-secondary outline-none shadow-inner" required />
            </div>
          )}

          <PixelButton type="submit" className="w-full justify-center py-5 text-lg font-bold disabled:opacity-50">
            {loading ? <Loader2 size={24} className="animate-spin" /> : (type === "login" ? "SİSTEME GİR" : "KAYIT OL")}
          </PixelButton>
        </form>

        <div className="mt-12 pt-8 border-t-4 border-outline-variant text-center border-dashed">
          <button type="button" onClick={() => onNavigate(type === "login" ? "register" : "login")} className="font-mono text-xs text-pixel-secondary hover:text-pixel-primary transition-colors uppercase font-bold underline underline-offset-4">
            {type === "login" ? "Hemen Kayıt Ol" : "Giriş Ekranına Dön"}
          </button>
        </div>
      </motion.div>
    </div>
  );
}
