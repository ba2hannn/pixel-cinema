# Pixel Cinema - AI-Powered Movie Recommendation & Streaming Platform

Pixel Cinema is a high-performance, full-stack movie recommendation and streaming platform featuring a retro pixel-art aesthetic. Built as a **Data Mining & Big Data** course project, the system is designed to handle massive datasets and solve real-world scalability challenges. 

By utilizing dimensionality reduction and optimized similarity search, the engine processes **30+ million ratings** across **~10,000 movies** in **under 3 seconds** to deliver highly accurate, real-time recommendations.

---

## 🚀 Key Highlights & Optimizations

*   **Big Data Scaling (MovieLens 32M):** Trained on the official **MovieLens ml-32m** dataset consisting of **32,000,000+ ratings** from **200,000+ users** on **87,000+ movies**.
*   **Sub-3-Second Recommendation Engine:** Solved the classic *sparsity* and *Out-Of-Memory (OOM)* computation bottlenecks. By performing **Singular Value Decomposition (SVD)** to reduce the sparse user-movie matrix into **50-dimensional dense latent vectors**, a **K-Nearest Neighbors (KNN)** / Cosine Similarity search runs in real-time, fetching recommendations in **milliseconds** (sub-3 seconds total database roundtrip).
*   **Built-in Movie Streaming:** Integrated a seamless, in-app movie player using external streaming APIs (via IMDb IDs). Users can play and watch movies directly inside the retro interface.
*   **Tinder-Style Swipe Discovery:** Features a gamified Tinder-like swiping page. The system tracks user interactions (`LIKE`, `DISLIKE`, `WATCHED`, `WATCHLIST`) in real-time, dynamically adjusting the recommendation pool.
*   **Modern Retro Aesthetics:** Developed with a premium retro-pixel design using **React 19**, **Tailwind CSS v4**, and **Motion** for smooth micro-animations.

---

## 🛠️ Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, TypeScript 5.8, Vite 6, Tailwind CSS 4, Motion, Lucide Icons |
| **Backend (Local)** | FastAPI (Python 3.10+), Uvicorn |
| **Database** | PostgreSQL 15 (Dockerized), Indexing optimized for big data queries |
| **ML Engine** | SVD Matrix Factorization, KNN (scikit-learn, NumPy, Joblib) |
| **APIs & Caching** | TMDB API (posters/metadata), Three-tier cache (RAM → DB → TMDB) |

---

## 📊 Data Mining & ML Architecture

```mermaid
graph TD
    A[MovieLens 32M Raw Data] -->|Pre-processing & Filtering| B[User-Item Rating Matrix]
    B -->|SVD Matrix Factorization| C[50-D Latent Feature Embeddings]
    C -->|Offline Batch Export| D[movie_embeddings.npy]
    D -->|Real-time Query| E[FastAPI Recommender Engine]
    E -->|KNN / Cosine Similarity| F[Similar Movie IDs]
    F -->|Indexed SQL Join| G[PostgreSQL Docker DB]
    G -->|TMDB + Caching Layer| H[React Frontend - UI Showcase]
```

### Addressing Big Data Challenges:
1.  **Sparsity & Long-Tail Problem:** Movies with fewer than 200 ratings were filtered out, narrowing the focus to ~10,000 highly relevant movies while maintaining 30M+ interactions to guarantee robust recommendations.
2.  **Out-Of-Memory (OOM) Mitigation:** Matrix factorization on 30M+ rows exceeds standard RAM limits. We adopted an **Offline-Batch-to-Online-Inference** architecture: embeddings were trained offline, compressed, and saved as a lightweight NumPy array (`.npy`), allowing zero-overhead online loading.
3.  **Real-Time API Performance:** PostgreSQL indices were created on primary and foreign keys (`movie_id`, `imdb_id`). High-performance connections were managed via a `SimpleConnectionPool` to keep queries below 50ms.

---

## 🎬 Features In Detail

### 1. In-App Video Player
Users can stream films directly in the browser through an embedded iframe player linked to IMDb IDs. The player runs in a secure sandbox with automatic layout resizing for responsive theater-like view.

### 2. Gamified Rating (Tinder Page)
Instead of filling out tedious forms, users swipe cards to rate films. The backend processes swipes using an aggregated SVD score map: movies recommended by multiple liked titles bubble to the top.

### 3. Live Search & Multi-Filters
Query the database instantly with type-ahead search. Refine SVD recommendations on-the-fly by filtering for specific genres, release years, or minimum community ratings.

---

## 📂 Project Structure

This repository hosts the **React Web Application** (Frontend Showcase). The training notebooks and backend API codebase remain local/private:

```
film-oneri/
├── src/                    # React frontend application
│   ├── App.tsx            # Routing and view controller
│   ├── types.ts           # Type definitions
│   ├── constants.ts       # Config, genres, static assets
│   ├── components/        # Reusable UI components
│   │   ├── MovieCard.tsx
│   │   └── PixelUI.tsx
│   └── pages/             # Page views
│       ├── HomePage.tsx      # Main dashboard with categorized shelves
│       ├── RecommendPage.tsx # Dynamic SVD & KNN filter playground
│       ├── TinderPage.tsx    # Tinder swipe UI
│       ├── DetailsPage.tsx   # Detailed info, AI suggestions & Streaming Player
│       ├── AuthPage.tsx      # Register/Login
│       ├── ProfilePage.tsx   # User likes, watch history, stats
│       └── AnalysisPage.tsx  # Project statistics and MLOps breakdown
├── index.html
├── vite.config.ts
├── tsconfig.json
├── package.json
└── README.md
```

---

## 💻 Getting Started (Frontend)

To run the web application interface locally:

1.  **Install dependencies:**
    ```bash
    npm install
    ```

2.  **Start the development server:**
    ```bash
    npm run dev
    ```

3.  **Open the browser:**
    Navigate to `http://localhost:3000` to browse the retro-pixel interface.

---

## ⚖️ License & Acknowledgments

*   This project is licensed under the MIT License.
*   Dataset provided by [GroupLens Research](https://grouplens.org/datasets/movielens/) at the University of Minnesota.
*   Movie metadata and posters sourced via [TMDB API](https://www.themoviedb.org/).
