# api/recommender.py
import numpy as np
import joblib
import os
from sklearn.metrics.pairwise import cosine_similarity

class ProfessionalRecommender:
    def __init__(self):
        # Model yolları (main.py ile aynı dizinde olduğunu varsayıyoruz)
        base_dir = os.path.dirname(os.path.abspath(__file__))
        
        print("🤖 [Recommender] Eğitilmiş Yapay Zeka Modeli (Embeddings) Yükleniyor...")
        try:
            # Kaydedilmiş Ağırlıkları (SVD modelini) yüklüyoruz.
            self.movie_embeddings = np.load(os.path.join(base_dir, 'movie_embeddings.npy'))
            self.movie_id_to_index = joblib.load(os.path.join(base_dir, 'movie_id_to_index.pkl'))
            self.index_to_movie_id = joblib.load(os.path.join(base_dir, 'index_to_movie_id.pkl'))
            print("✅ Model Başarıyla Yüklendi! RAM kullanımı: Minimal.")
            self.is_ready = True
        except Exception as e:
            print("❌ Model yüklenemedi! Önce Jupyter'de eğitimi tamamlayın.", e)
            self.is_ready = False

    def get_recommendations(self, movie_id: int, top_n: int = 10):
        if not self.is_ready or movie_id not in self.movie_id_to_index:
            return []
            
        # İstenen filmin 50 boyutlu yapay zeka vektörünü (embedding) bul
        target_idx = self.movie_id_to_index[movie_id]
        target_vector = self.movie_embeddings[target_idx].reshape(1, -1)
        
        # Gerçek zamanlı (Real-time) Kosinüs Benzerliği ölçümü yap
        similarities = cosine_similarity(target_vector, self.movie_embeddings).flatten()
        
        # En çok benzeyen (en yüksek skorlu) indeksleri getir
        # [::-1] büyükten küçüğe sıralar, [1:top_n+1] kendisini atlayıp diğerlerini alır
        similar_indices = similarities.argsort()[::-1][1:top_n+1]
        
        # ÇÖZÜM BURADA: psycopg2 hatasını (numpy.int64) önlemek için int() kullanıyoruz
        recommended_movie_ids = [int(self.index_to_movie_id[idx]) for idx in similar_indices]
        
        return recommended_movie_ids

# Singleton olarak başlat
recommender = ProfessionalRecommender()