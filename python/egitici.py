import pandas as pd
import numpy as np
from scipy.sparse import csr_matrix
from sklearn.decomposition import TruncatedSVD
import joblib

base_path = '/home/ba2hann/film-oneri/odev/kaynaklar/ml-32m/'

print("1. Makine Öğrenimi için Veriler Yükleniyor...")
ratings_df = pd.read_csv(base_path + 'ratings_final_for_model.csv', usecols=['userId', 'movieId', 'rating'])

print("2. Seyrek Matris Oluşturuluyor...")
user_u = list(sorted(ratings_df.userId.unique()))
item_u = list(sorted(ratings_df.movieId.unique()))

row = ratings_df.movieId.astype('category').cat.codes
col = ratings_df.userId.astype('category').cat.codes
data = ratings_df['rating'].tolist()

movie_user_mat = csr_matrix((data, (row, col)), shape=(len(item_u), len(user_u)))

# ID eşleştirmeleri (API'de hangi satırın hangi filme ait olduğunu bilmek için)
movie_id_to_index = {m_id: i for i, m_id in enumerate(item_u)}
index_to_movie_id = {i: m_id for i, m_id in enumerate(item_u)}

del ratings_df, row, col, data # RAM'i temizle

print("3. PROFESYONEL MİMARİ: SVD (Matrix Factorization) Eğitiliyor...")
# 200.000 kullanıcının davranışını, 50 adet "Gizli Yapay Zeka Özelliğine" (Embedding) sıkıştırıyoruz.
svd_model = TruncatedSVD(n_components=50, random_state=42)
movie_embeddings = svd_model.fit_transform(movie_user_mat)

print(f"Başarı! 30 Milyonluk veri, {movie_embeddings.shape} boyutunda (Sadece 5MB) bir matrise sıkıştırıldı.")

print("4. Model (Ağırlıklar) Dosyaya Kaydediliyor (Serialization)...")
# Bu dosyaları FastAPI'nin olduğu 'api' klasörüne kaydedelim
api_model_path = '/home/ba2hann/film-oneri/api/'

# Yapay Zeka ağırlıklarını kaydet (Senin istediğin şey!)
np.save(api_model_path + 'movie_embeddings.npy', movie_embeddings)

# Sözlükleri kaydet (Hızlı arama için)
joblib.dump(movie_id_to_index, api_model_path + 'movie_id_to_index.pkl')
joblib.dump(index_to_movie_id, api_model_path + 'index_to_movie_id.pkl')

print("BÜTÜN İŞLEMLER BİTTİ! 🚀 Artık gerçek bir sektör standardı modelimiz var.")