# Frontend Football Web

Dokumentasi ini menjelaskan tampilan (views) utama yang ada pada aplikasi frontend Football Web (Next.js), tujuannya, serta potongan kode penting yang digunakan untuk memproses dan menampilkan data.

## 1. Halaman Utama (Home Page)
**Lokasi file:** `src/app/page.tsx`

**Tujuan:** 
Halaman ini berfungsi sebagai *landing page* utama yang bertujuan untuk menampilkan daftar pertandingan (live & upcoming) berdasarkan liga sepak bola yang dipilih oleh pengguna. 

**Apa yang ditampilkan:**
- Header dan Navigasi untuk memilih liga (misal: EPL, Serie A).
- Hero section untuk menyoroti konten/pertandingan unggulan.
- Daftar pertandingan (`LiveMatches`) dari liga yang sedang aktif.

**Potongan Kode Penting & Penjelasan Import:**
Halaman ini menggunakan React State untuk menyimpan status liga yang aktif, kemudian memanggil fungsi `loadLeagueUpcoming` dari Context API (`FootballDataContext`) untuk mengambil data list pertandingan dari backend.

```tsx
// src/app/page.tsx
'use client';

// React hooks: useState untuk mengelola state liga yang dipilih, useEffect untuk memicu pemuatan data saat komponen pertama kali dimuat atau liga diubah.
import React, { useState, useEffect } from 'react';

// Context API: FootballDataProvider untuk membungkus komponen agar dapat mengakses data global, useFootballData untuk mengambil fungsi fetch data bola.
import { FootballDataProvider, useFootballData } from '@/contexts/FootballDataContext';

// Komponen Layout: Header (navigasi atas) dan BottomNav (navigasi bawah) untuk struktur halaman.
import Header from '@/components/layout/Header';
import BottomNav from '@/components/layout/BottomNav';

// Komponen Utama: HeroSection untuk banner highlight dan LiveMatches untuk menampilkan daftar pertandingan.
import HeroSection from '@/components/match/HeroSection';
import LiveMatches from '@/components/match/LiveMatches';

function HomeContent() {
  // State untuk menyimpan pilihan liga (Default: EPL)
  const [activeLeague, setActiveLeague] = useState('EPL');
  const { loadLeagueUpcoming } = useFootballData();

  // Memuat/mengambil data pertandingan setiap kali liga yang aktif diubah
  useEffect(() => {
    loadLeagueUpcoming(activeLeague);
  }, [activeLeague, loadLeagueUpcoming]);

  return (
    <div className="min-h-screen bg-[#0F0F11] text-white">
      {/* Komponen Header untuk mengganti liga (mengubah state activeLeague) */}
      <Header activeLeague={activeLeague} onLeagueChange={setActiveLeague} />
      
      <main className="px-8 relative z-10">
        {/* Komponen untuk merender hasil data pertandingan dari liga yang aktif */}
        <LiveMatches activeLeague={activeLeague} />
      </main>
    </div>
  );
}
```

## 2. Halaman Prediksi Pertandingan (Prediction Page)
**Lokasi file:** `src/app/predict/[league]/[home]/[away]/page.tsx`

**Tujuan:**
Menampilkan hasil analisis data dan prediksi hasil pertandingan secara detail antara dua tim (Home vs Away) untuk liga tertentu menggunakan output dari engine machine learning di backend.

**Apa yang ditampilkan:**
- Identitas pertandingan (Logo dan nama tim Home vs Away).
- **Match Prediction:** Probabilitas peluang kemenangan tuan rumah (Home Win), hasil seri (Draw), dan tim tamu (Away Win) yang divisualisasikan dengan progress bar.
- **Team Analytics:** Komparasi metrik khusus antara kedua tim, seperti *Expected Goals* (xG) yang sudah disesuaikan dan nilai ELO Rating tim.
- **Likely Scores:** Prediksi skor akhir yang paling mungkin terjadi (berdasarkan simulasi Monte Carlo) beserta persentase kemungkinannya dalam bentuk grafik diagram batang (bar chart).

**Potongan Kode Penting:**
Halaman ini membaca route params dari URL Next.js (`league`, `home`, `away`), kemudian melakukan *fetching* secara langsung ke endpoint backend Python untuk memuat hasil prediksi. Setelah data di-load, UI akan merender statistik penting.

```tsx
// src/app/predict/[league]/[home]/[away]/page.tsx
'use client';

import React, { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';

export default function PredictionPage() {
  const params = useParams();
  const [prediction, setPrediction] = useState<PredictionResponse | null>(null);

  // Mengambil informasi nama liga, dan tim yang bertanding dari URL
  const rawLeague = params.league as string;
  const homeTeam = decodeURIComponent(params.home as string);
  const awayTeam = decodeURIComponent(params.away as string);

  useEffect(() => {
    const fetchPrediction = async () => {
      try {
        // Melakukan Fetching data prediksi dari backend menggunakan parameter URL
        const url = `http://localhost:8000/api/v1/${league}/predict/?home=${encodeURIComponent(homeTeam)}&away=${encodeURIComponent(awayTeam)}`;
        const response = await fetch(url);
        const data = await response.json();
        
        setPrediction(data);
      } catch (err) {
        console.error("Gagal memuat prediksi:", err);
      }
    };

    fetchPrediction();
  }, [league, homeTeam, awayTeam]);

  // Proses render view dari data prediksi 
  const { probabilities, metrics, most_likely_scores } = prediction.data;

  return (
    <div>
       {/* 1. Menampilkan probabilitas Home Win, Draw, dan Away Win */}
       <div>{Math.round(probabilities.home_win)}% Home Win</div>
       <div>{Math.round(probabilities.draw)}% Draw</div>
       <div>{Math.round(probabilities.away_win)}% Away Win</div>

       {/* 2. Menampilkan nilai analitik lanjutan (xG & ELO) */}
       <div>Home xG: {metrics.adjusted_home_xg} vs Away xG: {metrics.adjusted_away_xg}</div>
       <div>Home ELO: {metrics.home_elo} vs Away ELO: {metrics.away_elo}</div>
       
       {/* 3. Render list prediksi skor yang paling memungkinkan */}
       {most_likely_scores.map((score, idx) => (
         <div key={idx}>
            <span>{score.probability.toFixed(1)}%</span>
            <span>Skor: {score.score}</span>
         </div>
       ))}
    </div>
  );
}
```
