# api/main.py
from fastapi import FastAPI, Query
from fastapi.middleware.cors import CORSMiddleware
import time
import threading
from typing import Optional
from concurrent.futures import ThreadPoolExecutor
from pydantic import BaseModel
from passlib.context import CryptContext
import jwt
from datetime import datetime, timedelta
import random
from .database import get_popular_movies, get_db_connection, return_db_connection, _fetch_posters_batch, get_movies_by_category, discover_movies, prewarm_poster_cache, _fix_imdb_ids
from psycopg2.extras import RealDictCursor
from .recommender import recommender

app = FastAPI(title="Film Öneri Sistemi API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
def startup_event():
    print("✅ Öneri sistemi hazır!")
    # Poster cache ön-ısınmasını arka planda başlat (sunucuyu bloklamaz)
    thread = threading.Thread(target=prewarm_poster_cache, daemon=True)
    thread.start()

@app.get("/")
def read_root():
    return {"mesaj": "Sektör Standartlarında Film Öneri API'si Çalışıyor! 🚀"}

@app.get("/api/popular")
def get_popular(limit: int = 20):
    filmler = get_popular_movies(limit)
    return {"status": "success", "data": filmler}


@app.get("/api/search")
def search_movies(q: str = Query(..., min_length=2), limit: int = 8):
    """Film adına göre arama yapar. Öneri sistemi için referans film seçmekte kullanılır."""
    conn = get_db_connection()
    if not conn:
        return {"status": "error", "message": "Veritabanı bağlantı hatası."}

    cur = conn.cursor(cursor_factory=RealDictCursor)
    cur.execute("""
        SELECT m.movie_id, m.title, m.genres, m.year, m.vote_average,
               l.imdb_id, (l.tmdb_id::numeric::integer) as tmdb_id
        FROM movies m
        LEFT JOIN links l ON m.movie_id = l.movie_id
        WHERE m.title ILIKE %s
        ORDER BY m.vote_count DESC
        LIMIT %s;
    """, (f"%{q}%", limit))
    results = cur.fetchall()
    cur.close()
    return_db_connection(conn)

    _fix_imdb_ids(results)
    _fetch_posters_batch(results)
    return {"status": "success", "data": results}

# YENİ ÖZELLİK: Query parametreleri eklendi (min_year ve genre)
@app.get("/api/recommend/{movie_id}")
def get_recommendations(
    movie_id: int, 
    min_year: Optional[int] = Query(None, description="Minimum çıkış yılı (Örn: 2005)"),
    genre: Optional[str] = Query(None, description="İstenen film türü (Örn: Action, Comedy)")
):
    start_time = time.time()

    # 1. AI Modelinden daha geniş bir havuz iste (Filtrelemede elenecekleri düşünerek 50 tane istiyoruz)
    benzer_id_listesi = recommender.get_recommendations(movie_id, top_n=100)
    
    if not benzer_id_listesi:
        return {"status": "error", "message": "Film bulunamadı veya modelde yok."}
        
    # 2. Veritabanına Bağlan
    conn = get_db_connection()
    if not conn:
         return {"status": "error", "message": "Veritabanı bağlantı hatası."}
         
    cur = conn.cursor(cursor_factory=RealDictCursor)
    
    # SQL IN komutu için format
    format_strings = ','.join(['%s'] * len(benzer_id_listesi))
    
    # 3. DİNAMİK SQL SORGUSU (Filtreler burada devreye giriyor)
    query = f"""
        SELECT m.movie_id, m.title, m.genres, m.year, m.vote_average,
               l.imdb_id, (l.tmdb_id::numeric::integer) as tmdb_id
        FROM movies m
        LEFT JOIN links l ON m.movie_id = l.movie_id
        WHERE m.movie_id IN ({format_strings})
    """
    
    params = list(benzer_id_listesi)

    # Kullanıcı min_year girdiyse SQL'e AND şartı ekle
    if min_year:
        query += " AND m.year >= %s"
        params.append(min_year)
        
    # Kullanıcı genre girdiyse SQL'e AND şartı ekle (ILIKE: büyük/küçük harf duyarsız arama)
    if genre:
        for g in genre.split(","):
            g = g.strip()
            if g:
                query += " AND m.genres ILIKE %s"
                params.append(f"%{g}%")

    cur.execute(query, tuple(params))
    onerilen_filmler = cur.fetchall()
    
    # 4. Veritabanı sonuçları karışık dönebilir, AI'ın belirlediği benzerlik sırasına göre tekrar diziyoruz
    onerilen_filmler.sort(key=lambda x: benzer_id_listesi.index(x['movie_id']))
    
    # İlk 60 tanesini al (sayfalama icin daha fazla sonuc)
    onerilen_filmler = onerilen_filmler[:60]

    # IMDB ID düzeltmeleri ve poster URL eklemeleri
    _fix_imdb_ids(onerilen_filmler)
    _fetch_posters_batch(onerilen_filmler)

    cur.close()
    return_db_connection(conn)

    end_time = time.time()
    process_time_ms = round((end_time - start_time) * 1000, 2)

    return {
        "status": "success",
        "target_movie_id": movie_id,
        "filters": {"min_year": min_year, "genre": genre},
        "recommendations": onerilen_filmler,
        "process_time_ms": process_time_ms
    }


@app.get("/api/discover")
def discover_movies_endpoint(
    genre: Optional[str] = Query(None, description="Film turu"),
    min_rating: Optional[float] = Query(None, description="Minimum puan"),
    min_year: Optional[int] = Query(None, description="Minimum yil"),
    max_year: Optional[int] = Query(None, description="Maksimum yil"),
    limit: int = Query(20, description="Sonuc sayisi")
):
    """Referans film OLMADAN sadece filtre parametreleriyle film onerisi yapar."""
    movies = discover_movies(
        genre=genre, min_rating=min_rating,
        min_year=min_year, max_year=max_year, limit=limit
    )
    return {"status": "success", "recommendations": movies}


@app.get("/api/homepage")
def get_homepage():
    """Ana sayfa icin kategorize edilmis filmler dondurur. Kategoriler paralel cekilir."""
    with ThreadPoolExecutor(max_workers=4) as pool:
        hero_future = pool.submit(get_movies_by_category, "hero", 1)
        popular_future = pool.submit(get_movies_by_category, "popular_pre", 10)
        newest_future = pool.submit(get_movies_by_category, "newest", 10)
        top_rated_future = pool.submit(get_movies_by_category, "top_rated", 10)

        hero_list = hero_future.result()

    return {
        "status": "success",
        "data": {
            "hero": hero_list[0] if hero_list else None,
            "popular": popular_future.result(),
            "newest": newest_future.result(),
            "top_rated": top_rated_future.result(),
        }
    }


@app.get("/api/stats")
def get_stats():
    """Sistem istatistikleri ve gerçek DB yanıt süresi ölçümü."""
    start = time.time()

    conn = get_db_connection()
    movie_count = 0
    if conn:
        cur = conn.cursor()
        cur.execute("SELECT COUNT(*) FROM movies")
        movie_count = cur.fetchone()[0]
        cur.close()
        return_db_connection(conn)

    db_ms = round((time.time() - start) * 1000, 2)

    return {
        "status": "success",
        "db_query_ms": db_ms,
        "movie_count": movie_count,
    }


# ===== AUTH & TINDER SWIPE =====

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
SECRET_KEY = "pixel_cinema_gizli_anahtari"
ALGORITHM = "HS256"


class UserAuth(BaseModel):
    email: str
    password: str


class SwipeAction(BaseModel):
    user_id: int
    movie_id: int
    interaction_type: str  # "LIKE", "DISLIKE", "WATCHED", "WATCHLIST"


@app.post("/api/auth/register")
def register_user(user: UserAuth):
    conn = get_db_connection()
    cur = conn.cursor()
    cur.execute("SELECT id FROM app_users WHERE email = %s", (user.email,))
    if cur.fetchone():
        cur.close()
        return_db_connection(conn)
        return {"status": "error", "message": "Bu e-posta zaten kayıtlı."}

    hashed_password = pwd_context.hash(user.password)
    cur.execute(
        "INSERT INTO app_users (email, password_hash) VALUES (%s, %s) RETURNING id",
        (user.email, hashed_password)
    )
    conn.commit()
    cur.close()
    return_db_connection(conn)
    return {"status": "success"}


@app.post("/api/auth/login")
def login_user(user: UserAuth):
    conn = get_db_connection()
    cur = conn.cursor(cursor_factory=RealDictCursor)
    cur.execute("SELECT * FROM app_users WHERE email = %s", (user.email,))
    db_user = cur.fetchone()
    cur.close()
    return_db_connection(conn)

    if not db_user or not pwd_context.verify(user.password, db_user['password_hash']):
        return {"status": "error", "message": "Hatalı giriş."}

    token = jwt.encode({"sub": str(db_user['id'])}, SECRET_KEY, algorithm=ALGORITHM)

    return {
        "status": "success",
        "token": token,
        "user_id": db_user['id'],
        "email": db_user['email']
    }


@app.get("/api/tinder/session-movies")
def get_tinder_session_movies(user_id: int = Query(..., description="Kullanıcı ID")):
    """Kullanıcı için 10 filmlik Tinder oturumu oluşturur.
    - Beğenilen film yoksa: rastgele popüler filmler
    - Beğenilen filmler varsa: SVD ile bu filmlere benzeyenlerden seçim
    Daha önce etkileşimde bulunulmayan filmler önceliklidir.
    """
    conn = get_db_connection()
    if not conn:
        return {"status": "error", "message": "Veritabanı bağlantı hatası."}

    cur = conn.cursor()

    # 1. Kullanıcının daha önce etkileşimde bulunduğu filmleri al
    cur.execute("SELECT movie_id FROM user_interactions WHERE user_id = %s", (user_id,))
    interacted_ids = set(row[0] for row in cur.fetchall())

    # 2. Beğenilen filmleri al
    cur.execute("SELECT movie_id FROM user_interactions WHERE user_id = %s AND interaction_type = 'LIKE'", (user_id,))
    liked_ids = [row[0] for row in cur.fetchall()]

    candidate_ids = []

    if liked_ids:
        # 3a. Beğenilen filmler varsa: her biri için SVD önerisi al, topla
        svd_pool = []
        for lid in liked_ids[:10]:  # En fazla 10 beğenilen filmi kullan
            recs = recommender.get_recommendations(lid, top_n=50)
            svd_pool.extend(recs)

        # Benzerlik skorunu hesapla (kaç beğenilen film tarafından önerildi)
        from collections import Counter
        score_map = Counter(svd_pool)
        # Skora göre sırala, en çok önerilenler başa
        sorted_candidates = sorted(score_map.keys(), key=lambda x: score_map[x], reverse=True)
        # Daha önce etkileşimde bulunulmayanları filtrele
        candidate_ids = [mid for mid in sorted_candidates if mid not in interacted_ids]

    if len(candidate_ids) < 10:
        # 3b. SVD havuzu yetersizse veya beğenilen yoksa: popüler filmlerle tamamla
        cur.execute("""
            SELECT m.movie_id FROM movies m
            WHERE m.vote_count > 200 AND m.vote_average > 3.0
            ORDER BY m.vote_count DESC LIMIT 500
        """)
        popular_ids = [row[0] for row in cur.fetchall() if row[0] not in interacted_ids]
        random.shuffle(popular_ids)
        # candidate_ids'e eklenmemiş popülerleri ekle
        existing = set(candidate_ids)
        for pid in popular_ids:
            if pid not in existing:
                candidate_ids.append(pid)
                existing.add(pid)

    cur.close()
    return_db_connection(conn)

    # 4. İlk 10 filmi seç
    session_ids = candidate_ids[:10]
    if not session_ids:
        return {"status": "success", "data": []}

    # 5. Detayları getir
    conn = get_db_connection()
    cur = conn.cursor(cursor_factory=RealDictCursor)
    format_strings = ','.join(['%s'] * len(session_ids))
    cur.execute(f"""
        SELECT m.movie_id, m.title, m.genres, m.year, m.vote_average,
               l.imdb_id, (l.tmdb_id::numeric::integer) as tmdb_id
        FROM movies m
        LEFT JOIN links l ON m.movie_id = l.movie_id
        WHERE m.movie_id IN ({format_strings})
    """, tuple(session_ids))
    movies = cur.fetchall()
    cur.close()
    return_db_connection(conn)

    _fix_imdb_ids(movies)
    _fetch_posters_batch(movies)
    random.shuffle(movies)
    return {"status": "success", "data": movies, "personalized": len(liked_ids) > 0}


@app.get("/api/tinder/recommendation/{user_id}")
def get_tinder_recommendation(user_id: int):
    """Oturum sonunda kullanıcının beğendiği filmlere göre SVD ile
    'BU FİLMİ İZLEMELİSİN' önerisi üretir."""
    conn = get_db_connection()
    if not conn:
        return {"status": "error", "message": "Veritabanı bağlantı hatası."}

    cur = conn.cursor()

    # 1. Beğenilen ve izlenen filmleri al
    cur.execute("""
        SELECT movie_id, interaction_type FROM user_interactions
        WHERE user_id = %s
    """, (user_id,))
    all_interactions = cur.fetchall()
    liked_ids = [row[0] for row in all_interactions if row[1] == "LIKE"]
    interacted_ids = set(row[0] for row in all_interactions)

    cur.close()
    return_db_connection(conn)

    if not liked_ids:
        # Beğeni yoksa en çok oylanan yüksek puanlı bir film döndür
        conn = get_db_connection()
        cur = conn.cursor(cursor_factory=RealDictCursor)
        cur.execute("""
            SELECT m.movie_id, m.title, m.genres, m.year, m.vote_average,
                   l.imdb_id, (l.tmdb_id::numeric::integer) as tmdb_id
            FROM movies m
            LEFT JOIN links l ON m.movie_id = l.movie_id
            WHERE m.vote_count > 5000
            ORDER BY m.vote_average DESC LIMIT 1
        """)
        fallback = cur.fetchone()
        cur.close()
        return_db_connection(conn)
        if fallback:
            _fix_imdb_ids([fallback])
            _fetch_posters_batch([fallback])
        return {"status": "success", "recommendation": fallback, "reason": "popular"}

    # 2. Her beğenilen film için SVD önerisi al ve skorla
    from collections import Counter
    svd_pool = []
    for lid in liked_ids[:15]:
        recs = recommender.get_recommendations(lid, top_n=80)
        svd_pool.extend(recs)

    score_map = Counter(svd_pool)
    # Daha etkileşimde bulunulmamış en yüksek skorluyu bul
    best_id = None
    for mid in sorted(score_map.keys(), key=lambda x: score_map[x], reverse=True):
        if mid not in interacted_ids:
            best_id = mid
            break

    if not best_id:
        # Tüm öneriler zaten etkileşimdeyse, en yüksek skorluyu dön
        best_id = max(score_map, key=score_map.get) if score_map else None

    if not best_id:
        return {"status": "error", "message": "Öneri üretilemedi."}

    # 3. Önerilen filmin detaylarını getir
    conn = get_db_connection()
    cur = conn.cursor(cursor_factory=RealDictCursor)
    cur.execute(f"""
        SELECT m.movie_id, m.title, m.genres, m.year, m.vote_average,
               l.imdb_id, (l.tmdb_id::numeric::integer) as tmdb_id
        FROM movies m
        LEFT JOIN links l ON m.movie_id = l.movie_id
        WHERE m.movie_id = %s
    """, (best_id,))
    movie = cur.fetchone()
    cur.close()
    return_db_connection(conn)

    if movie:
        _fix_imdb_ids([movie])
        _fetch_posters_batch([movie])

    matched_count = score_map.get(best_id, 0) if best_id in score_map else 0
    return {
        "status": "success",
        "recommendation": movie,
        "reason": "svd",
        "matched_by": matched_count,
        "liked_count": len(liked_ids),
    }


@app.get("/api/tinder/history/{user_id}")
def get_tinder_history(user_id: int):
    """Kullanıcının LIKE/DISLIKE/WATCHED geçmişini döner."""
    conn = get_db_connection()
    if not conn:
        return {"status": "error", "message": "Veritabanı bağlantı hatası."}

    cur = conn.cursor(cursor_factory=RealDictCursor)
    try:
        cur.execute("""
            SELECT ui.interaction_type, ui.created_at,
                   m.movie_id, m.title, m.genres, m.year, m.vote_average,
                   l.imdb_id, (l.tmdb_id::numeric::integer) as tmdb_id
            FROM user_interactions ui
            JOIN movies m ON ui.movie_id = m.movie_id
            LEFT JOIN links l ON m.movie_id = l.movie_id
            WHERE ui.user_id = %s
            ORDER BY ui.created_at DESC
        """, (user_id,))
        results = cur.fetchall()

        _fix_imdb_ids(results)
        _fetch_posters_batch(results)
        return {"status": "success", "data": results}
    except Exception as e:
        print("Tinder History Hatası:", e)
        return {"status": "error", "message": "Veritabanı hatası."}
    finally:
        cur.close()
        return_db_connection(conn)


@app.post("/api/tinder/swipe")
def save_swipe(action: SwipeAction):
    """Kullanıcının sağa/sola kaydırdığı veya izlediği filmi kaydeder."""
    conn = get_db_connection()
    if not conn:
        return {"status": "error", "message": "Veritabanı bağlantı hatası."}

    cur = conn.cursor()
    try:
        cur.execute("""
            INSERT INTO user_interactions (user_id, movie_id, interaction_type)
            VALUES (%s, %s, %s)
            ON CONFLICT (user_id, movie_id, interaction_type)
            DO UPDATE SET created_at = CURRENT_TIMESTAMP
        """, (action.user_id, action.movie_id, action.interaction_type))
        conn.commit()
        return {"status": "success", "message": f"{action.interaction_type} kaydedildi."}
    except Exception as e:
        print("Swipe Hatası:", e)
        return {"status": "error", "message": "Veritabanı hatası."}
    finally:
        cur.close()
        return_db_connection(conn)


@app.delete("/api/tinder/swipe")
def remove_swipe(action: SwipeAction):
    """Belirli bir etkileşim türünü siler (listeden çıkarma)."""
    conn = get_db_connection()
    if not conn:
        return {"status": "error", "message": "Veritabanı bağlantı hatası."}

    cur = conn.cursor()
    try:
        cur.execute(
            "DELETE FROM user_interactions WHERE user_id = %s AND movie_id = %s AND interaction_type = %s",
            (action.user_id, action.movie_id, action.interaction_type)
        )
        conn.commit()
        return {"status": "success", "message": f"{action.interaction_type} silindi."}
    except Exception as e:
        print("Silme Hatası:", e)
        return {"status": "error", "message": "Veritabanı hatası."}
    finally:
        cur.close()
        return_db_connection(conn)


@app.delete("/api/auth/delete/{user_id}")
def delete_user(user_id: int):
    """Kullanıcı hesabını ve tüm etkileşim geçmişini siler."""
    conn = get_db_connection()
    if not conn:
        return {"status": "error", "message": "Veritabanı bağlantı hatası."}

    cur = conn.cursor()
    try:
        # Önce etkileşimleri sil
        cur.execute("DELETE FROM user_interactions WHERE user_id = %s", (user_id,))
        # Sonra kullanıcıyı sil
        cur.execute("DELETE FROM app_users WHERE id = %s", (user_id,))
        conn.commit()
        deleted = cur.rowcount
        cur.close()
        return_db_connection(conn)

        if deleted:
            return {"status": "success", "message": "Hesap ve tüm veriler silindi."}
        return {"status": "error", "message": "Kullanıcı bulunamadı."}
    except Exception as e:
        print("Silme Hatası:", e)
        return {"status": "error", "message": "Silme işlemi başarısız."}
    finally:
        try:
            cur.close()
            return_db_connection(conn)
        except Exception:
            pass