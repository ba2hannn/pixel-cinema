# Pixel Cinema SVD Modeli — Başarım Metrikleri

**Değerlendirme modu:** `heldout`  

**Yeniden üretilebilirlik:** ✅ kaydedilen modelle matematiksel olarak eşdeğer (göreceli hata < 0.01%)  

**sklearn sürümü:** 1.3.0


## Veri Seti

- Toplam rating: **30,770,501**
- Kullanıcı sayısı: **200,947**
- Film sayısı: **9,278**
- Seyreltik (sparsity): **%0.98**
- Rating aralığı: **0.5 – 5.0** (ort. 3.56)

## Başarı Skorları

| Metrik | Değer | Açıklama |
|---|---|---|
| **Açıklanan Varyans (kümülatif, 50 boyut)** | **%36.55** | 50 boyutun veriyi ne kadar özetlediği (ANA SKOR) |
| RMSE (held-out) | 2.6780 | Rating tahmin hatası |
| RMSE (kırpılmış 0.5–5.0) | 2.5808 | Skala kırpılmış tahmin hatası |
| MAE | 2.3987 | Ortalama mutlak hata |
| Precision@10 | 0.1679 | Her 10 öneriden kaçı isabet |
| Recall@10 | 0.2639 | Relevant filmlerin kaçı yakalandı |
| NDCG@10 | 0.2843 | Sıralama kalitesi (endüstri std.) |
| Catalog Coverage | %10.75 | Kaç farklı film önerilebiliyor |
| Inference (ort.) | 3.88 ms | Tek öneri gecikmesi (sub-3s kanıtı) |
| Inference (p95) | 6.01 ms | %95 persentil gecikme |

## Yöntem

- **Train/Test split:** %90/%10 (seed=42)
- **Değerlendirilen kullanıcı sayısı:** 10,000 (örnekleme)
- **Relevant eşiği:** rating ≥ 4.0
- **Algoritma:** TruncatedSVD (n_components=50, random_state=42)

## Örnek Öneriler (Production Modeli)

Belirli filmler için modelin ürettiği en benzer 10 film:

**🎬 Inception** (ID: 79132)
  1. Dark Knight, The
  2. Interstellar
  3. Dark Knight Rises, The
  4. Shutter Island
  5. Prestige, The
  6. Avatar
  7. Django Unchained
  8. Inglourious Basterds
  9. The Imitation Game
  10. The Martian

**🎬 The Matrix Resurrections** (ID: 263009)
  1. Prey
  2. Glass
  3. Dungeons & Dragons: Honor Among Thieves
  4. Godzilla vs. Kong
  5. The Old Guard
  6. Love and Monsters
  7. Avatar: The Way of Water
  8. Army of the Dead
  9. Wonder Woman 1984
  10. Zack Snyder's Justice League

**🎬 Toy Story** (ID: 1)
  1. Toy Story 2
  2. Bug's Life, A
  3. Willy Wonka & the Chocolate Factory
  4. Lion King, The
  5. Aladdin
  6. Back to the Future
  7. Independence Day (a.k.a. ID4)
  8. Monsters, Inc.
  9. Shrek
  10. Finding Nemo

**🎬 Pulp Fiction** (ID: 296)
  1. Silence of the Lambs, The
  2. Seven (a.k.a. Se7en)
  3. Usual Suspects, The
  4. Reservoir Dogs
  5. Léon: The Professional (a.k.a. The Professional) (Léon)
  6. Fargo
  7. Trainspotting
  8. Fight Club
  9. Taxi Driver
  10. Forrest Gump

**🎬 Interstellar** (ID: 109487)
  1. The Martian
  2. The Imitation Game
  3. Ex Machina
  4. Inception
  5. Wolf of Wall Street, The
  6. Arrival
  7. Django Unchained
  8. Dark Knight Rises, The
  9. Mad Max: Fury Road
  10. Edge of Tomorrow

**🎬 Memento** (ID: 4226)
  1. Donnie Darko
  2. Fight Club
  3. Eternal Sunshine of the Spotless Mind
  4. Requiem for a Dream
  5. American History X
  6. Snatch
  7. Amelie (Fabuleux destin d'Amélie Poulain, Le)
  8. Beautiful Mind, A
  9. Minority Report
  10. City of God (Cidade de Deus)

**🎬 Forrest Gump** (ID: 356)
  1. Jurassic Park
  2. Braveheart
  3. Silence of the Lambs, The
  4. Lion King, The
  5. Pulp Fiction
  6. Apollo 13
  7. Terminator 2: Judgment Day
  8. Shawshank Redemption, The
  9. Speed
  10. Mrs. Doubtfire
