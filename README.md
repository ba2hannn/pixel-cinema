<div align="center">

# PIXEL CINEMA

### AI-Powered Movie Recommendation System

*A web-based movie recommendation platform powered by SVD (Singular Value Decomposition) and cosine similarity, built with a retro pixel-art aesthetic.*

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Python](https://img.shields.io/badge/Python-3.10+-3776AB?logo=python&logoColor=white)](https://python.org)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.100+-009688?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-15-4169E1?logo=postgresql&logoColor=white)](https://postgresql.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?logo=typescript&logoColor=white)](https://typescriptlang.org)

[Features](#-features) • [Tech Stack](#-tech-stack) • [Getting Started](#-getting-started) • [API Endpoints](#-api-endpoints) • [Screenshots](#-screenshots) • [Contributing](CONTRIBUTING.md)

</div>

---

## About

Pixel Cinema is a full-stack movie recommendation system that uses machine learning to provide personalized movie suggestions. It leverages the **MovieLens ml-32m** dataset (32+ million ratings from 200,000+ users on 87,000+ movies) and computes real-time recommendations using **SVD-based embeddings** and **cosine similarity**.

The platform features a unique **Tinder-style swipe interface** where users can like/dislike movies, and the system progressively learns their preferences to deliver increasingly accurate recommendations.

## Features

- **AI-Powered Recommendations** — Select any movie and get instant AI-driven suggestions based on learned patterns from 32M+ ratings
- **Tinder-Style Discovery** — Swipe through movies; the system learns your taste and recommends your next favorite film
- **Smart Filtering** — Filter recommendations by genre, year, and minimum rating
- **Personalized Profiles** — Register/login to save your likes, watchlist, and interaction history
- **Movie Discovery** — Browse popular, newest, and top-rated movies with real-time poster fetching from TMDB
- **Real-Time Performance** — Sub-100ms recommendation queries with pre-computed embeddings
- **Responsive Design** — Works seamlessly on desktop and mobile with a retro pixel-art UI
- **Poster Caching** — Three-tier caching (memory → database → TMDB API) for fast poster loading

## Tech Stack

| Layer | Technology |
|-------|-----------|
| **Frontend** | React 19, TypeScript 5.8, Vite 6, Tailwind CSS 4 |
| **Backend** | FastAPI (Python), Uvicorn |
| **Database** | PostgreSQL 15 (Docker) |
| **ML Engine** | SVD embeddings, cosine similarity (scikit-learn, NumPy) |
| **Dataset** | MovieLens ml-32m |
| **External API** | TMDB (The Movie Database) for posters |
| **Auth** | JWT tokens, bcrypt password hashing |

## Architecture

```
┌─────────────────────────────────────────────┐
│              React Frontend                  │
│         (Vite + Tailwind CSS)               │
└──────────────────┬──────────────────────────┘
                   │ HTTP/REST
┌──────────────────▼──────────────────────────┐
│           FastAPI Backend                    │
│  ┌─────────────┐  ┌──────────────────────┐  │
│  │   Routes     │  │  Recommendation     │  │
│  │  (Auth,      │  │  Engine (SVD +      │  │
│  │   Movies,    │  │  Cosine Similarity) │  │
│  │   Tinder)    │  │                     │  │
│  └──────┬──────┘  └──────────┬───────────┘  │
└─────────┼────────────────────┼──────────────┘
          │                    │
┌─────────▼────────┐  ┌───────▼───────────────┐
│  PostgreSQL 15   │  │  Pre-computed SVD     │
│  (Docker)        │  │  Embeddings (.npy)    │
│                  │  │  + Index maps (.pkl)  │
└──────────────────┘  └───────────────────────┘
```

## Getting Started

### Prerequisites

- **Node.js** 18+ and npm
- **Python** 3.10+
- **Docker** (for PostgreSQL)

### 1. Clone the Repository

```bash
git clone https://github.com/ba2hannn/film-oneri.git
cd film-oneri
```

### 2. Start the Database

```bash
cd python
docker compose up -d
```

This starts a PostgreSQL 15 instance on port `5435`.

### 3. Set Up the Backend

```bash
# Install Python dependencies
pip install -r requirements.txt

# Copy and configure environment variables
cp .env.example .env
# Edit .env with your TMDB bearer token and other settings
```

> **Note:** The pre-trained model files (`movie_embeddings.npy`, `movie_id_to_index.pkl`, `index_to_movie_id.pkl`) and the database dump are required to run the system. These are generated from the MovieLens ml-32m dataset using the Jupyter notebooks in the `python/` directory.

Start the API server:
```bash
cd api
uvicorn main:app --reload --port 8000
```

### 4. Set Up the Frontend

```bash
npm install
npm run dev
```

The app will be available at `http://localhost:3000`.

## API Endpoints

### Movies
| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/popular` | Get popular movies |
| `GET` | `/api/search?q={query}` | Search movies by title |
| `GET` | `/api/recommend/{movie_id}` | Get AI recommendations for a movie |
| `GET` | `/api/discover` | Discover movies with filters |
| `GET` | `/api/homepage` | Get categorized homepage data |

### Auth
| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/auth/register` | Register a new user |
| `POST` | `/api/auth/login` | Login and get JWT token |
| `DELETE` | `/api/auth/delete/{user_id}` | Delete user account |

### Tinder (Swipe & Discover)
| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/tinder/session-movies` | Get swipe session movies |
| `POST` | `/api/tinder/swipe` | Save a swipe action |
| `DELETE` | `/api/tinder/swipe` | Remove a swipe action |
| `GET` | `/api/tinder/recommendation/{user_id}` | Get personalized final recommendation |
| `GET` | `/api/tinder/history/{user_id}` | Get user's interaction history |

### Query Parameters for Recommendations

```
GET /api/recommend/{movie_id}?min_year=2000&genre=Action,Sci-Fi
```

| Parameter | Type | Description |
|-----------|------|-------------|
| `min_year` | int | Minimum release year |
| `genre` | string | Comma-separated genre filter |

## Project Structure

```
film-oneri/
├── api/                    # FastAPI backend
│   ├── main.py            # API routes and app config
│   ├── database.py        # DB queries, poster caching, TMDB integration
│   └── recommender.py     # SVD recommendation engine
├── src/                    # React frontend
│   ├── App.tsx            # Main app with routing
│   ├── types.ts           # TypeScript type definitions
│   ├── constants.ts       # Static data and configuration
│   ├── components/        # Reusable UI components
│   │   ├── MovieCard.tsx
│   │   └── PixelUI.tsx
│   └── pages/             # Page components
│       ├── HomePage.tsx
│       ├── RecommendPage.tsx
│       ├── TinderPage.tsx
│       ├── DetailsPage.tsx
│       ├── AuthPage.tsx
│       ├── ProfilePage.tsx
│       └── AnalysisPage.tsx
├── python/                 # Data science & ML notebooks
│   ├── docker-compose.yml # PostgreSQL Docker config
│   ├── veri_cek.ipynb     # Data collection
│   ├── veri_yukleyici.ipynb # Data loading to DB
│   ├── veri_analizi.ipynb # Data analysis
│   └── egitici.py         # Model training script
├── package.json
├── vite.config.ts
├── tsconfig.json
├── requirements.txt
├── .env.example
└── docker-compose.yml
```

## How the Recommendation Engine Works

1. **Data**: MovieLens ml-32m dataset with 32M+ ratings
2. **Training**: SVD (Singular Value Decomposition) is applied to the user-movie rating matrix, producing 50-dimensional movie embeddings
3. **Inference**: For a given movie, cosine similarity is computed against all movie embeddings in real-time
4. **Personalization**: In Tinder mode, liked movies' recommendations are aggregated and scored — movies recommended by multiple liked titles rank higher

## Screenshots

> *Add screenshots here after deployment*

## Dataset

This project uses the [MovieLens ml-32m](https://grouplens.org/datasets/movielens/32m/) dataset:

- **87,585** movies
- **200,948** users
- **32,000,000+** ratings
- **Tags**, **links** (IMDb/TMDB IDs)

Provided by GroupLens Research at the University of Minnesota.

## License

This project is licensed under the MIT License — see the [LICENSE](LICENSE) file for details.

## Acknowledgments

- [MovieLens](https://grouplens.org/datasets/movielens/) by GroupLens Research
- [TMDB](https://www.themoviedb.org/) for movie posters and metadata
- [FastAPI](https://fastapi.tiangolo.com/) for the backend framework
- [React](https://react.dev/) and [Tailwind CSS](https://tailwindcss.com/) for the frontend

---

<div align="center">

Built with passion by [ba2hannn](https://github.com/ba2hannn)

</div>
