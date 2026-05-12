/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Genre, ProjectInfo } from "./types";

export const MOVIES = [
  {
    id: "1",
    title: "NEON GEZGINI: 2084",
    year: 2084,
    genre: [Genre.SCIFI, Genre.CYBERPUNK, Genre.ACTION],
    rating: 8.8,
    duration: "135 DK",
    description: "Pikselleşmiş bir gelecekte geçen, insanlığın son kalesini savunan bir siber-dedektifin hikayesi. Görsel bir şölen ve nostaljik bir macera sizi bekliyor.",
    poster: "https://lh3.googleusercontent.com/aida-public/AB6AXuAljkEpBWcKz7ALmBS-dKdRswsz9Z8ijJ1G2yTzk_Z8C7xd_D-ds6eQPVUHxXpxisaYwaDcHQYPbZSAgxA4meHcmJmNLsDLJJr7BXgvj7lyj__F7pUj6ZG2uxct5pci6e8GvnoyvMnZBIFB0pjHWl8PMZ8k3zBojULGwHbjBJis5uUCwXwxCpHUOS8zzq7535dKNLuyrZxzxL6e-FkPl892OCuDlprHrucN8gviIbWEdov9TEX1chH-I7y6KQj1DhZqmo00DJ-KK-M",
    matchRate: 98,
    cast: ["Caner 'Pixel' Demir", "Elif 'Cyber' Yıldız", "Murat 'Glitch' Kaya"]
  },
  {
    id: "2",
    title: "KARANLIK LABİRENT",
    year: 1988,
    genre: [Genre.HORROR, Genre.MYSTERY],
    rating: 8.4,
    duration: "95 DK",
    description: "Eski bir PC macera oyunu tarzında, tepedeki bir malikanede geçen klostrofobik bir gerilim.",
    poster: "https://lh3.googleusercontent.com/aida-public/AB6AXuAsQVSnf-bo4wd0RvjqEZ66W4tyZDb8mrSuqnzKFSWmkF9bdRFRuVXG_S5ECH45KL1XT3iMaXq8BsupdSxg2WngJhYNnkXmhJ16Wrd_jf5QqpdKZyUJ6Bv2yGIVoR8pmQZ1A5JWaML8Eo05KOXQn8UX-g3DF7-UvIYP-_I6EcDPJEWsOKC8kqMhRp8gKOKW4aLxfNsrhessiH9N8EcG3zR32gLPYgu00PweE-V6X4FZ1kmACMyWezVIczy6nwHC7P1qYO84mpQQCkI",
    matchRate: 85
  },
  {
    id: "3",
    title: "SIFIRINCI BÖLGE",
    year: 1991,
    genre: [Genre.SCIFI, Genre.ACTION],
    rating: 9.1,
    duration: "120 DK",
    description: "Devasa bir uzay istasyonunda geçen yüksek kontrastlı, sinematik bir bilim kurgu macerası.",
    poster: "https://lh3.googleusercontent.com/aida-public/AB6AXuBWOcSNNetZTTGq4x9T8VKLKAayhZRa0yXh-uiTWyASSouT0G6KqqGAxJuM5QBkY_CNqaSFRJ69jWLnL0eN5YpMXhT_7JI8D-enMG2B21FG9_muU0W2F2takj9BvxE0n8fNrhHLTaGN7GHQ3KKVSEQks8iXi2VBeWM8cIKAKQJyGDMeDzvOF2AdGcTaCUngtuhTXp0-CkGrxMsMObnu3ovdNoOY7YGdYlwp5JU9CodqlCIKIFeIYdGkYgGV_NmnuLmsZeIgOwb6oh8",
    matchRate: 92
  },
  {
    id: "4",
    title: "EJDERHA YEMİNİ",
    year: 1989,
    genre: [Genre.ADVENTURE],
    rating: 7.8,
    duration: "110 DK",
    description: "16-bit RPG estetiğinde, dev bir ejderha ile karşılaşan yalnız bir savaşçının hikayesi.",
    poster: "https://lh3.googleusercontent.com/aida-public/AB6AXuCV3s-GvnGRwx6qqy9KGZ3yGE8aNYiZKhnzcISCRrf6fwkAOotu1CooyL9GZTbYWy-CFysfBUv1u4GJ6hCP1Kkd2V4KTdBF41f6og91NjLJIhP1enp1312Lg6nFuO0690xRngNGgDN3skQu80XiapZ1ooIPWdkL4WqePMz3HC-OYhayr1JS367HVnfeb9eN7xMbnEn_hfEPEj3WC-7XZgRD5jy99jwu69uddViV5eh3YiOx6NznrSbyIfNJxyEoNVIhT_r_WQo-a-g",
    matchRate: 75
  },
  {
    id: "5",
    title: "NEON AKIŞI: 2049",
    year: 1982,
    genre: [Genre.SCIFI, Genre.CYBERPUNK],
    rating: 8.4,
    duration: "117 DK",
    description: "Neon ışıkları altında hayatta kalma mücadelesi veren bir kuryenin siberpunk hikayesi.",
    poster: "https://lh3.googleusercontent.com/aida-public/AB6AXuBmrla9zxpNDEUt7bU2XHitNbVnVxZk8DyN4UNiRGsQ2YhRWb03DDIidHyAOdX3Atr8L7LWxK003NvGukRHdgmGgR4p0_IsZWiIIDaEsWbXIMIr1Eple_IRKPhLKdHJwY1OU2Mj3chpLeusyM53xMTxrvghSzyEopPSKVM-i3OsrCEygRPMT3YGgYqFmUJatow1OJiw1AEK5oAyg_GP5sqzoV3LIM6-hDt2SpcMScN22pMvIW7r1IQ1LRtfUlyZ1PlPQfLNMyO1eO0",
    matchRate: 88
  }
];

export const PROJECT_INFO: ProjectInfo = {
  title: "PIXEL CINEMA - Web Tabanlı Film Öneri Sistemi",
  description: "MovieLens ml-32m veri seti üzerinde, KNN (K-Nearest Neighbors) algoritması ile kullanıcı tercihlerine göre film önerileri sunan web tabanlı bir sistem.",
  dataset: "MovieLens ml-32m | 87.585 Film | 200.948 Kullanıcı | 32M+ Puanlama",
  algorithm: "KNN — K-Nearest Neighbors algoritması ile benzer kullanıcı profillerine göre öneri üretimi",
  goal: "Kullanıcıların geçmiş puanlama davranışlarını ve belirlenen tercih kriterlerini analiz ederek kişiselleştirilmiş film önerileri sunmak",
  system: "Sistem; veri temizleme, özellik mühendisliği ve düşük gecikmeli öneri mekanizması ile optimize edilmiştir."
};

export const GENRES_LIST = [
  "Action", "Adventure", "Animation", "Children's", "Comedy", "Crime", "Documentary", 
  "Drama", "Fantasy", "Film-Noir", "Horror", "Musical", "Mystery", "Romance", 
  "Sci-Fi", "Thriller", "War", "Western"
];
