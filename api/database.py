from __future__ import annotations
import random
import psycopg2
import requests
from concurrent.futures import ThreadPoolExecutor
from psycopg2.extras import RealDictCursor
from psycopg2 import pool

DB_CONFIG = {
    "host": "localhost",
    "database": "film_oneri",
    "user": "admin",
    "password": "adminpassword",
    "port": 5435
}

TMDB_BEARER = "eyJhbGciOiJIUzI1NiJ9.eyJhdWQiOiIxMTI4MDRmNjZlOTg1MWJlMjNlOGFjNWM3MjA0YmMzNiIsIm5iZiI6MTc3ODE0MDQ1OC42ODksInN1YiI6IjY5ZmM0NTJhZjU4ZTUxYmNmNGE2NDdiMyIsInNjb3BlcyI6WyJhcGlfcmVhZCJdLCJ2ZXJzaW9uIjoxfQ.b_oxdR9aqGMFFt0gvMQCNTG2z4J-3CkS6ILIq_5znWQ"
TMDB_BASE = "https://api.themoviedb.org/3"
TMDB_HEADERS = {
    "Authorization": f"Bearer {TMDB_BEARER}",
    "accept": "application/json",
}
POSTER_BASE = "https://image.tmdb.org/t/p/w500"

_poster_cache: dict[str, str] = {}
_connection_pool: pool.SimpleConnectionPool | None = None
_poster_table_ready = False


def _get_pool() -> pool.SimpleConnectionPool:
    global _connection_pool
    if _connection_pool is None or _connection_pool.closed:
        _connection_pool = pool.SimpleConnectionPool(
            minconn=2, maxconn=10, **DB_CONFIG
        )
    return _connection_pool


def get_db_connection():
    try:
        return _get_pool().getconn()
    except Exception as e:
        print("Veritabanına bağlanılamadı!", e)
        return None


def return_db_connection(conn):
    try:
        _get_pool().putconn(conn)
    except Exception:
        pass


def _ensure_poster_table():
    global _poster_table_ready
    if _poster_table_ready:
        return
    try:
        conn = get_db_connection()
        if not conn:
            return
        cur = conn.cursor()
        cur.execute("""
            CREATE TABLE IF NOT EXISTS poster_cache (
                imdb_id VARCHAR(20) PRIMARY KEY,
                poster_url TEXT NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        """)
        conn.commit()
        cur.close()
        return_db_connection(conn)
        _poster_table_ready = True
    except Exception as e:
        print(f"poster_cache tablo hatası: {e}")


def _save_poster_to_db(imdb_id: str, poster_url: str):
    if not poster_url:
        return
    try:
        _ensure_poster_table()
        conn = get_db_connection()
        if not conn:
            return
        cur = conn.cursor()
        cur.execute("""
            INSERT INTO poster_cache (imdb_id, poster_url)
            VALUES (%s, %s)
            ON CONFLICT (imdb_id) DO UPDATE SET poster_url = EXCLUDED.poster_url
        """, (imdb_id, poster_url))
        conn.commit()
        cur.close()
        return_db_connection(conn)
    except Exception as e:
        print(f"Poster DB kayıt hatası ({imdb_id}): {e}")


def _load_posters_from_db(imdb_ids: list[str]) -> dict[str, str]:
    if not imdb_ids:
        return {}
    try:
        _ensure_poster_table()
        conn = get_db_connection()
        if not conn:
            return {}
        cur = conn.cursor()
        format_strings = ','.join(['%s'] * len(imdb_ids))
        cur.execute(
            f"SELECT imdb_id, poster_url FROM poster_cache WHERE imdb_id IN ({format_strings})",
            tuple(imdb_ids)
        )
        result = {row[0]: row[1] for row in cur.fetchall()}
        cur.close()
        return_db_connection(conn)
        return result
    except Exception as e:
        print(f"Poster DB okuma hatası: {e}")
        return {}


def _fetch_poster_from_tmdb(tmdb_id: int) -> str:
    """TMDB API'den tmdb_id ile poster URL'sini çeker."""
    try:
        resp = requests.get(
            f"{TMDB_BASE}/movie/{tmdb_id}",
            headers=TMDB_HEADERS,
            timeout=8,
        )
        if resp.status_code == 200:
            poster_path = resp.json().get("poster_path")
            if poster_path:
                return f"{POSTER_BASE}{poster_path}"
    except Exception:
        pass
    return ""


def _fetch_poster_by_imdb(imdb_id: str) -> str:
    """IMDb ID ile TMDB find endpoint'inden poster çeker (tmdb_id yoksa fallback)."""
    try:
        resp = requests.get(
            f"{TMDB_BASE}/find/{imdb_id}",
            headers=TMDB_HEADERS,
            params={"external_source": "imdb_id"},
            timeout=8,
        )
        if resp.status_code == 200:
            results = resp.json().get("movie_results", [])
            if results:
                poster_path = results[0].get("poster_path")
                if poster_path:
                    return f"{POSTER_BASE}{poster_path}"
    except Exception:
        pass
    return ""


def _fetch_poster(imdb_id: str, tmdb_id: int | None = None, title: str = "") -> tuple[str, str]:
    """Poster getirir: bellek cache → DB → TMDB API."""
    if imdb_id in _poster_cache:
        return (imdb_id, _poster_cache[imdb_id])

    poster = ""
    if tmdb_id:
        poster = _fetch_poster_from_tmdb(tmdb_id)
    if not poster and imdb_id:
        poster = _fetch_poster_by_imdb(imdb_id)

    if poster:
        _save_poster_to_db(imdb_id, poster)

    _poster_cache[imdb_id] = poster
    return (imdb_id, poster)


def _normalize_imdb_id(raw_id) -> str | None:
    if not raw_id:
        return None
    s = str(raw_id).strip()
    if s.startswith("tt"):
        s = s[2:]
    return f"tt{int(s):07d}"


def _fix_imdb_ids(movies: list[dict]) -> None:
    for movie in movies:
        iid = _normalize_imdb_id(movie.get("imdb_id"))
        movie["imdb_id"] = iid


def _fetch_posters_batch(movies: list[dict]) -> None:
    """Filmlerin posterlerini getirir: bellek cache → DB → TMDB API."""
    for m in movies:
        if not m.get("imdb_id"):
            m["poster_url"] = ""

    movies_with_id = [m for m in movies if m.get("imdb_id")]

    # Bellek cache'den bul
    uncached = []
    for m in movies_with_id:
        iid = m["imdb_id"]
        if iid in _poster_cache:
            m["poster_url"] = _poster_cache[iid]
        else:
            uncached.append(m)

    if not uncached:
        for m in movies:
            m.setdefault("poster_url", "")
        return

    # DB'den toplu oku
    uncached_ids = [m["imdb_id"] for m in uncached]
    db_posters = _load_posters_from_db(uncached_ids)

    still_uncached = []
    for m in uncached:
        iid = m["imdb_id"]
        if iid in db_posters:
            _poster_cache[iid] = db_posters[iid]
            m["poster_url"] = db_posters[iid]
        else:
            still_uncached.append(m)

    if not still_uncached:
        for m in movies:
            m.setdefault("poster_url", "")
        return

    # TMDB API'den çek
    def _do_fetch(m):
        return _fetch_poster(m["imdb_id"], m.get("tmdb_id"), m.get("title", ""))

    with ThreadPoolExecutor(max_workers=5) as exe:
        results = exe.map(_do_fetch, still_uncached)
        for imdb_id, url in results:
            _poster_cache[imdb_id] = url

    for m in still_uncached:
        iid = m["imdb_id"]
        m["poster_url"] = _poster_cache.get(iid, "")

    for m in movies:
        m.setdefault("poster_url", "")


def get_popular_movies(limit=20):
    conn = get_db_connection()
    if not conn:
        return []

    cur = conn.cursor(cursor_factory=RealDictCursor)
    cur.execute("""
        SELECT m.movie_id, m.title, m.genres, m.year, m.vote_average,
               l.imdb_id, (l.tmdb_id::numeric::integer) as tmdb_id
        FROM movies m
        LEFT JOIN links l ON m.movie_id = l.movie_id
        ORDER BY m.vote_count DESC
        LIMIT %s;
    """, (limit,))
    movies = cur.fetchall()
    cur.close()
    return_db_connection(conn)

    _fix_imdb_ids(movies)
    _fetch_posters_batch(movies)
    return movies


_MOVIE_COLUMNS = """
    m.movie_id, m.title, m.genres, m.year, m.vote_average,
    l.imdb_id, (l.tmdb_id::numeric::integer) as tmdb_id
"""


def _genre_conditions(genre_str: str | None) -> tuple[str, list[str]]:
    if not genre_str:
        return ("", [])
    parts = []
    params = []
    for g in genre_str.split(","):
        g = g.strip()
        if g:
            parts.append("m.genres ILIKE %s")
            params.append(f"%{g}%")
    if not parts:
        return ("", [])
    return (" AND " + " AND ".join(parts), params)


def _random_movies_query(where_clauses: list[str], params: list, limit: int) -> list[dict]:
    conn = get_db_connection()
    if not conn:
        return []

    cur = conn.cursor(cursor_factory=RealDictCursor)
    where_sql = " AND ".join(where_clauses) if where_clauses else "1=1"

    cur.execute(f"SELECT m.movie_id FROM movies m WHERE {where_sql}", params)
    all_ids = [row["movie_id"] for row in cur.fetchall()]

    if not all_ids:
        cur.close()
        return_db_connection(conn)
        return []

    selected_ids = random.sample(all_ids, min(limit, len(all_ids)))
    format_strings = ','.join(['%s'] * len(selected_ids))
    cur.execute(
        f"SELECT {_MOVIE_COLUMNS} "
        f"FROM movies m LEFT JOIN links l ON m.movie_id = l.movie_id "
        f"WHERE m.movie_id IN ({format_strings})",
        selected_ids
    )
    movies = cur.fetchall()
    cur.close()
    return_db_connection(conn)

    _fix_imdb_ids(movies)
    _fetch_posters_batch(movies)
    return movies


def _candidate_random_query(
    where_clauses: list[str],
    params: list,
    order_by: str,
    candidate_pool: int,
    pick: int,
    ensure_posters: bool = False,
) -> list[dict]:
    conn = get_db_connection()
    if not conn:
        return []

    cur = conn.cursor(cursor_factory=RealDictCursor)
    where_sql = " AND ".join(where_clauses) if where_clauses else "1=1"

    cur.execute(
        f"SELECT m.movie_id FROM movies m WHERE {where_sql} ORDER BY {order_by} LIMIT %s",
        params + [candidate_pool]
    )
    candidate_ids = [row["movie_id"] for row in cur.fetchall()]

    if not candidate_ids:
        cur.close()
        return_db_connection(conn)
        return []

    if not ensure_posters:
        selected_ids = random.sample(candidate_ids, min(pick, len(candidate_ids)))
        format_strings = ','.join(['%s'] * len(selected_ids))
        cur.execute(
            f"SELECT {_MOVIE_COLUMNS} "
            f"FROM movies m LEFT JOIN links l ON m.movie_id = l.movie_id "
            f"WHERE m.movie_id IN ({format_strings})",
            selected_ids
        )
        movies = cur.fetchall()
        cur.close()
        return_db_connection(conn)
        _fix_imdb_ids(movies)
        _fetch_posters_batch(movies)
        return movies

    format_strings = ','.join(['%s'] * len(candidate_ids))
    cur.execute(
        f"SELECT {_MOVIE_COLUMNS} "
        f"FROM movies m LEFT JOIN links l ON m.movie_id = l.movie_id "
        f"WHERE m.movie_id IN ({format_strings})",
        candidate_ids
    )
    all_movies = cur.fetchall()
    cur.close()
    return_db_connection(conn)

    _fix_imdb_ids(all_movies)
    _fetch_posters_batch(all_movies)

    with_poster = [m for m in all_movies if m.get("poster_url")]
    random.shuffle(with_poster)
    return with_poster[:pick]


def get_movies_by_category(category: str, limit: int = 10) -> list[dict]:
    if category == "hero":
        return _candidate_random_query(
            ["m.vote_count > 1000"], [], "m.vote_count DESC", 50, 1, ensure_posters=True
        )
    elif category == "popular_pre":
        return _candidate_random_query(
            ["m.vote_count > 100"], [], "m.vote_count DESC", 200, limit, ensure_posters=True
        )
    elif category == "newest":
        return _candidate_random_query(
            ["m.vote_count > 100"], [], "m.year DESC", 200, limit, ensure_posters=True
        )
    elif category == "top_rated":
        return _candidate_random_query(
            ["m.vote_count > 500"], [], "m.vote_average DESC", 200, limit, ensure_posters=True
        )
    elif category == "tinder_pool":
        return _candidate_random_query(
            ["m.vote_count > 200"], [], "m.vote_count DESC", 500, limit, ensure_posters=True
        )
    return []


def discover_movies(
    genre: str | None = None,
    min_rating: float | None = None,
    min_year: int | None = None,
    max_year: int | None = None,
    limit: int = 20,
) -> list[dict]:
    clauses = []
    params = []

    if genre:
        for g in genre.split(","):
            g = g.strip()
            if g:
                clauses.append("m.genres ILIKE %s")
                params.append(f"%{g}%")

    if min_rating is not None:
        clauses.append("m.vote_average >= %s")
        params.append(min_rating)

    if min_year is not None:
        clauses.append("m.year >= %s")
        params.append(min_year)

    if max_year is not None:
        clauses.append("m.year <= %s")
        params.append(max_year)

    return _random_movies_query(clauses, params, limit)


def prewarm_poster_cache():
    """Sunucu başlangıcında eksik posterleri arka planda çeker.
    TMDB API'nin günlük limiti yoktur, tüm eksik posterler çekilir."""
    import time as _time
    try:
        _ensure_poster_table()
        conn = get_db_connection()
        if not conn:
            return

        cur = conn.cursor()

        # 1. DB'deki tüm posterleri belleğe yükle
        cur.execute("SELECT imdb_id, poster_url FROM poster_cache")
        for row in cur.fetchall():
            _poster_cache[row[0]] = row[1]
        db_filled = len(_poster_cache)
        print(f"Poster ön-ısınma: DB'den {db_filled} poster yüklendi.")

        # 2. Posteri olmayan en popüler 500 filmi bul
        cur.execute("""
            SELECT l.imdb_id, (l.tmdb_id::numeric::integer) as tid, m.title
            FROM movies m
            JOIN links l ON m.movie_id = l.movie_id
            WHERE l.imdb_id IS NOT NULL AND l.imdb_id != ''
              AND NOT EXISTS (
                SELECT 1 FROM poster_cache pc
                WHERE pc.imdb_id = 'tt' || LPAD(l.imdb_id, 7, '0')
              )
            ORDER BY m.vote_count DESC
            LIMIT 500
        """)
        rows = cur.fetchall()
        cur.close()
        return_db_connection(conn)

        if not rows:
            print("Poster ön-ısınma: Tüm posterler zaten DB'de mevcut!")
            return

        fetch_args = []
        for row in rows:
            iid = _normalize_imdb_id(row[0])
            tid = row[1]
            if iid:
                fetch_args.append({"imdb_id": iid, "tmdb_id": tid, "title": row[2]})

        if not fetch_args:
            return

        print(f"Poster ön-ısınma: TMDB'den {len(fetch_args)} yeni poster çekilecek...")

        def _fetch_with_delay(movie_info):
            _time.sleep(0.05)
            return _fetch_poster(movie_info["imdb_id"], movie_info["tmdb_id"], movie_info["title"])

        with ThreadPoolExecutor(max_workers=5) as exe:
            list(exe.map(_fetch_with_delay, fetch_args))

        # Sonuç raporu
        conn2 = get_db_connection()
        if conn2:
            cur2 = conn2.cursor()
            cur2.execute("SELECT COUNT(*) FROM poster_cache")
            total_cached = cur2.fetchone()[0]
            cur2.close()
            return_db_connection(conn2)
            print(f"Poster ön-ısınma tamamlandı. DB toplam: {total_cached} poster.")
    except Exception as e:
        print(f"Poster ön-ısınma hatası: {e}")
