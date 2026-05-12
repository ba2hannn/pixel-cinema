import psycopg2

DB_HOST, DB_NAME, DB_USER, DB_PASS, DB_PORT = "localhost", "film_oneri", "admin", "adminpassword"  ,"5435" 

conn = psycopg2.connect(host=DB_HOST, database=DB_NAME, user=DB_USER, password=DB_PASS, port=DB_PORT)
cur = conn.cursor()

# 1. Uygulama Kullanıcıları Tablosu
cur.execute("""
    CREATE TABLE IF NOT EXISTS app_users (
        id SERIAL PRIMARY KEY,
        email VARCHAR(255) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
""")

# 2. Tinder Modu (Kullanıcı Etkileşimleri) Tablosu
# ENUM mantığı: 'LIKE' (Beğendi), 'DISLIKE' (Beğenmedi), 'WATCHED' (İzledi)
cur.execute("""
    CREATE TABLE IF NOT EXISTS user_interactions (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES app_users(id),
        movie_id INTEGER REFERENCES movies(movie_id),
        interaction_type VARCHAR(20) NOT NULL, 
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(user_id, movie_id) -- Kullanıcı bir filme sadece bir kez aksiyon alabilir
    );
""")
conn.commit()
cur.close()
conn.close()
print("Kullanıcı ve Etkileşim (Tinder) tabloları başarıyla oluşturuldu!")