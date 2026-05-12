import { useState, useEffect } from "react";
import axios from "axios";
import { Database, Zap, Terminal, Play, CheckCircle2, TrendingUp, Loader2 } from "lucide-react";
import { View } from "../types";
import { PixelButton, SectionHeader } from "../components/PixelUI";

export function AnalysisPage({ onNavigate }: { onNavigate: (v: View) => void }) {
  const [dbMs, setDbMs] = useState<number | null>(null);

  useEffect(() => {
    axios.get("http://127.0.0.1:8000/api/stats")
      .then(res => {
        if (res.data.status === "success") setDbMs(res.data.db_query_ms);
      })
      .catch(() => {});
  }, []);

  return (
    <div className="space-y-16 animate-in fade-in slide-in-from-bottom-8 duration-500">
      <header className="space-y-4">
        <h1 className="font-mono text-4xl text-pixel-secondary uppercase italic leading-none font-bold">PROJE & SİSTEM ANALİZİ</h1>
        <p className="text-on-surface-variant max-w-3xl border-l-4 border-pixel-primary pl-6 italic leading-relaxed">
          MovieLens 32M devasa veri seti üzerinde uygulanan "Veri Madenciliği" adımları, karşılaşılan OOM (Out of Memory) problemleri ve uygulanan MLOps (SVD Matrix Factorization) çözüm mimarisi aşağıda özetlenmiştir.
        </p>
      </header>

      {/* Proje Durum Kartları - GERÇEK MİMARİYE GÖRE GÜNCELLENDİ */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
        {[
          { 
            title: "VERİ SETİ BİLGİSİ", 
            content: "MovieLens ml-32m. Yaklaşık 32 milyon kullanıcı puanlaması, 200 bin kullanıcı ve 87 binden fazla film içeren saf ham veri seti.", 
            icon: Database, 
            color: "bg-surface-container" 
          },
          { 
            title: "YAPAY ZEKA MODELİ", 
            content: "Basit KNN yerine SVD (Singular Value Decomposition) ile Boyut İndirgeme kullanılmış, 30M satırlık matris 50 boyutlu Latent Feature (Gömülü Özellik) vektörlerine sıkıştırılmıştır.", 
            icon: Zap, 
            color: "bg-surface-container" 
          },
          { 
            title: "VERİTABANI (DOCKER)", 
            content: "Sistem hızı için PostgreSQL Docker konteyneri olarak ayağa kaldırılmış, indeksleme ile API sorgu süreleri milisaniyelere düşürülmüştür.", 
            icon: CheckCircle2, 
            color: "bg-surface-container" 
          },
          { 
            title: "SİSTEM MİMARİSİ", 
            content: "Offline Batch Processing (Çevrimdışı Eğitim) yapılarak model ağırlıkları (.npy) FastAPI'ye gömülmüş, sıfır RAM tüketimli Real-Time Inference sağlanmıştır.", 
            icon: Terminal, 
            color: "bg-surface-container" 
          }
        ].map((card, i) => (
          <div key={i} className={`${card.color} border-4 border-black p-8 shadow-chunky hover:-translate-y-1 transition-all flex flex-col gap-4 group`}>
             <card.icon size={28} className="text-pixel-tertiary group-hover:scale-110 transition-transform" />
             <h3 className="font-mono text-xs text-pixel-primary uppercase tracking-widest font-bold">{card.title}</h3>
             <p className="text-[11px] leading-relaxed opacity-80">{card.content}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
        {/* İstatistik Tablosu */}
        <div className="lg:col-span-8 space-y-10">
          <div className="bg-surface-container border-4 border-black p-8 shadow-chunky">
            <SectionHeader title="Sistem İstatistikleri (Optimizasyon Sonrası)" />
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
               {[
                 { label: "İŞLENEN OY", val: "30.7M" },
                 { label: "OPTİMİZE FİLM", val: "9.278" },
                 { label: "YAPAY ZEKA (SVD)", val: "50 Boyut" },
                 { label: "YANIT SÜRESİ", val: dbMs !== null ? `${dbMs} ms` : "..." }
               ].map((s, i) => (
                 <div key={i} className="text-center p-4 border-2 border-outline-variant bg-black/5 hover:bg-black/10 transition-colors">
                    <div className="font-mono text-xl text-pixel-secondary mb-1 font-bold">{s.val}</div>
                    <div className="font-mono text-[9px] text-on-surface-variant uppercase">{s.label}</div>
                 </div>
               ))}
            </div>

            <div className="space-y-8">
               <h4 className="font-mono text-sm text-pixel-tertiary uppercase flex items-center gap-2 font-bold">
                 <TrendingUp size={16} /> VERİTABANI: EN ÇOK OYLANANLAR
               </h4>
               <div className="overflow-x-auto">
                 <table className="w-full text-left font-mono text-[10px] border-collapse">
                   <thead>
                     <tr className="border-b-4 border-black text-on-surface-variant italic">
                       <th className="py-4">SIRA</th>
                       <th>FİLM ADI</th>
                       <th>VİZYON</th>
                       <th>ORTALAMA PUAN</th>
                     </tr>
                   </thead>
                   <tbody className="divide-y-2 divide-outline-variant">
                     {[
                       { id: 1, name: "The Shawshank Redemption", year: "1994", avg: "4.41" },
                       { id: 2, name: "Forrest Gump", year: "1994", avg: "4.05" },
                       { id: 3, name: "Pulp Fiction", year: "1994", avg: "4.19" },
                       { id: 4, name: "The Silence of the Lambs", year: "1991", avg: "4.15" },
                       { id: 5, name: "The Matrix", year: "1999", avg: "4.15" }
                     ].map((m) => (
                       <tr key={m.id} className="hover:bg-black/5 transition-colors group">
                         <td className="py-4 text-pixel-secondary font-bold">#{m.id}</td>
                         <td className="text-on-surface font-bold group-hover:text-pixel-primary transition-colors">{m.name}</td>
                         <td className="text-on-surface-variant">{m.year}</td>
                         <td className="text-pixel-tertiary font-bold">⭐ {m.avg}</td>
                       </tr>
                     ))}
                   </tbody>
                 </table>
               </div>
            </div>
          </div>
        </div>

        {/* Aksiyon ve Log Paneli */}
        <aside className="lg:col-span-4 space-y-8">
           <div className="bg-pixel-secondary text-black border-4 border-black p-8 shadow-chunky space-y-6 relative overflow-hidden group">
              <div className="absolute -bottom-4 -right-4 opacity-10 group-hover:scale-110 transition-transform">
                 <Play size={120} />
              </div>
              <h3 className="font-mono text-lg uppercase italic leading-none font-bold relative z-10">Öneri Hazır!</h3>
              <p className="text-xs font-bold leading-relaxed relative z-10 italic">
                 Analiz ettiğimiz verilere dayanarak, saniyeler içinde sana özel film listeleri oluşturabiliriz. Başlamak için butona tıkla.
              </p>
              <PixelButton onClick={() => onNavigate("recommend")} variant="primary" className="w-full justify-center relative z-10">SİSTEMİ ÇALIŞTIR</PixelButton>
           </div>

           <div className="bg-surface-container border-4 border-black p-8 shadow-chunky">
              <h4 className="font-mono text-[10px] text-pixel-tertiary border-b-2 border-outline-variant pb-2 mb-6 uppercase flex items-center gap-2">
                 <Terminal size={14} /> ADIM ADIM GELİŞTİRME SÜRECİMİZ
              </h4>
              <ul className="space-y-6">
                 {[
                   { label: "Long-Tail Problemi", status: "Çözüldü (Min 200 Oy)" },
                   { label: "Seyrek Matris (Sparsity)", status: "SVD ile Giderildi" },
                   { label: "OOM (Out of Memory)", status: "Offline Mode Geçildi" },
                   { label: "API Performansı", status: "Indexed PostgreSQL" },
                   { label: "Canlı Filtreleme", status: "SQL WHERE Entegre" }
                 ].map((step, i) => (
                   <li key={i} className="flex justify-between items-center text-[10px] font-mono border-b border-outline-variant/30 pb-2">
                      <span className="flex items-center gap-2 text-on-surface-variant">
                         <div className="w-1.5 h-1.5 bg-pixel-primary" /> {step.label}
                      </span>
                      <span className="text-pixel-secondary font-bold uppercase text-[9px]">{step.status}</span>
                   </li>
                 ))}
              </ul>
           </div>
        </aside>
      </div>
    </div>
  );
}