# BAB 3: PERANCANGAN DAN IMPLEMENTASI BACKEND

## 3.1 Arsitektur Backend
Backend untuk aplikasi prediksi sepak bola (FootballWeb) ini dibangun menggunakan framework **Django** yang terintegrasi dengan **Django REST Framework (DRF)**. Arsitektur backend ini dirancang untuk menangani pengumpulan data statistik sepak bola secara real-time, menyajikan API untuk berbagai kebutuhan frontend, serta menjalankan komputasi prediksi menggunakan Machine Learning (ML).

Beberapa komponen utama dalam arsitektur ini meliputi:
1. **API Service (`epl_api`)**: Modul yang bertugas menangani permintaan (request) HTTP dari frontend dan memetakan route ke fungsi-fungsi spesifik (views).
2. **Understat Service (`understat_service.py`)**: Bertanggung jawab untuk melakukan *scraping* atau pengambilan data historis dan statistik secara langsung.
3. **Machine Learning Service (`ml_service.py`)**: Modul khusus yang berisi `predictor_instance` untuk melakukan kalkulasi prediksi skor dan probabilitas kemenangan berbasis model *Machine Learning* dan *Poisson Blended Engine*.
4. **Database (SQLite)**: Digunakan sebagai *storage* ringan untuk manajemen internal aplikasi backend.

## 3.2 Struktur Direktori
Struktur direktori pada backend dirancang secara modular:
```text
backend/
└── backend_project/
    ├── core/                # Konfigurasi utama Django (settings, asgi, wsgi, urls utama)
    ├── db.sqlite3           # Database lokal
    ├── epl_api/             # Aplikasi (App) utama untuk layanan API
    │   ├── data/            # Direktori penyimpanan data CSV/JSON statistik
    │   ├── ml_models/       # Direktori penyimpanan model Machine Learning (.pkl)
    │   ├── ml_service.py    # Logika engine ML (Predictor)
    │   ├── team_logos.py    # Modul pengolah logo tim sepak bola
    │   ├── understat_service.py # Modul integrasi ke Understat
    │   ├── urls.py          # Definisi Rute (Routes) endpoint API
    │   └── views.py         # Controller untuk memproses logika endpoint
    └── manage.py            # Entry point eksekusi CLI Django
```

## 3.3 Daftar Rute (Endpoints) API Secara Lengkap
Seluruh rute pada backend diawali dengan *base path* `/api/v1/`. Berikut adalah dokumentasi lengkap dari *endpoints* yang tersedia:

| HTTP Method | Endpoint / Route URL | Keterangan |
|-------------|----------------------|------------|
| `GET` | `/api/v1/` | Root API, digunakan untuk melihat *discovery* dan status versi API. |
| `GET` | `/api/v1/<league>/fixtures/upcoming/` | Mengambil jadwal pertandingan yang akan datang pada minggu ini. |
| `GET` | `/api/v1/<league>/fixtures/live/` | Mengambil data pertandingan yang sedang berlangsung (*live*). |
| `GET` | `/api/v1/<league>/fixtures/results/` | Mengambil data hasil pertandingan terakhir (default 10 pertandingan). |
| `GET` | `/api/v1/matches/<match_id>/` | Mengambil detail spesifik dari sebuah pertandingan berdasarkan ID. |
| `GET` | `/api/v1/matches/<match_id>/shots/` | Mengambil statistik detail tembakan (shots) dalam sebuah pertandingan. |
| `GET` | `/api/v1/<league>/standings/` | Mengambil klasemen sementara dari suatu liga beserta data logo tim. |
| `GET` | `/api/v1/<league>/teams/<team>/stats/` | Mengambil statistik spesifik sebuah tim beserta histori pertandingan terakhirnya. |
| `GET` | `/api/v1/<league>/teams/<team>/players/` | Mengambil daftar pemain yang bermain pada tim tertentu. |
| `GET` | `/api/v1/<league>/players/` | Mengambil seluruh pemain pada liga yang bisa difilter/diurutkan (misal: berdasarkan xG atau Assists). |
| `GET` | `/api/v1/players/<player_id>/` | Mengambil profil dan statistik detail seorang pemain berdasarkan ID. |
| `GET` | `/api/v1/<league>/h2h/?team_a=...&team_b=...` | Mengambil data histori *Head-to-Head* antara dua tim. |
| `GET` | `/api/v1/<league>/predict/?home=...&away=...` | Memprediksi hasil skor pertandingan menggunakan *Machine Learning Engine*. |

*(Catatan: `<league>` diganti dengan kode liga seperti EPL, LaLiga, SerieA, dll).*

---

## 3.4 Potongan Kode Implementasi

### 3.4.1 Konfigurasi Routing Utama (`core/urls.py`)
File ini mendefinisikan URL dasar yang memetakan *request* `/api/v1/` untuk diteruskan ke dalam *app* `epl_api`.

```python
from django.urls import path, include

urlpatterns = [
    # Meneruskan seluruh route ke modul epl_api.urls
    path("api/v1/", include("epl_api.urls")),
]
```

### 3.4.2 Rute API Lengkap (`epl_api/urls.py`)
Potongan kode di bawah ini memperlihatkan bagaimana setiap parameter pada URL diterjemahkan dan dipetakan langsung ke fungsi (controller) di `views.py`.

```python
"""
URL patterns for EPL Predictor API v1
All routes live under /api/v1/
"""
from django.urls import path
from . import views

app_name = "epl_api"

urlpatterns = [
    # ── Root / discovery ────────────────────────────────────────
    path("", views.api_root, name="api_root"),

    # ── Fixtures ────────────────────────────────────────────────
    path("<str:league>/fixtures/upcoming/", views.upcoming_fixtures, name="upcoming_fixtures"),
    path("<str:league>/fixtures/live/",     views.live_matches,      name="live_matches"),
    path("<str:league>/fixtures/results/",  views.recent_results,    name="recent_results"),

    # ── Matches ─────────────────────────────────────────────────
    path("matches/<str:match_id>/",        views.match_detail, name="match_detail"),
    path("matches/<str:match_id>/shots/",  views.match_shots,  name="match_shots"),

    # ── Standings ────────────────────────────────────────────────
    path("<str:league>/standings/", views.standings, name="standings"),

    # ── Teams ────────────────────────────────────────────────────
    path("<str:league>/teams/<str:team>/stats/",   views.team_stats,   name="team_stats"),
    path("<str:league>/teams/<str:team>/players/", views.team_players, name="team_players"),

    # ── Players ─────────────────────────────────────────────────
    path("<str:league>/players/",   views.all_players,   name="all_players"),
    path("players/<str:player_id>/", views.player_detail, name="player_detail"),

    # ── Head-to-head ─────────────────────────────────────────────
    path("<str:league>/h2h/", views.h2h, name="h2h"),

    # ── Prediction Engine ─────────────────────────────────────────
    path("<str:league>/predict/", views.predict_match_api, name="predict_match_api"),
]
```

### 3.4.3 Logika Implementasi Prediksi (`epl_api/views.py`)
Dalam `views.py`, terdapat logika yang menghubungkan request dari route dengan data yang berasal dari Model ML atau *Understat Service*. Berikut ini adalah potongan kode utama untuk penanganan prediksi pertandingan:

```python
import logging
from django.conf import settings
from rest_framework.decorators import api_view
from rest_framework.response import Response
from rest_framework import status

from . import understat_service as svc
from .team_logos import get_logo, get_logos_for_league
from .ml_service import predictor_instance

logger   = logging.getLogger(__name__)
SUPPORTED = settings.SUPPORTED_LEAGUES

def ok(data, **meta):
    payload = {"success": True, "data": data}
    payload.update(meta)
    return Response(payload)

def err(msg: str, code=status.HTTP_400_BAD_REQUEST):
    return Response({"success": False, "data": None, "error": msg}, status=code)

def _validate_league(league: str):
    for lg in SUPPORTED:
        if lg.upper() == league.upper():
            return lg
    return None

# API ENDPOINT: Prediksi Pertandingan
@api_view(["GET"])
def predict_match_api(request, league: str):
    norm = _validate_league(league)
    if not norm:
        return err(f"Unsupported league '{league}'. Choices: {SUPPORTED}")
    
    # Menangkap query parameter tim kandang dan tandang
    home = request.query_params.get("home")
    away = request.query_params.get("away")
    
    if not home or not away:
         return err("Parameter 'home' dan 'away' wajib diisi.")
         
    try:
        # Menjalankan fungsi prediksi dari modul ML Service
        prediction_data = predictor_instance.predict(norm, home, away)
        
        # Menyuntikkan (enrich) URL Logo agar visualisasi frontend rapi
        prediction_data["home_logo"] = get_logo(home, norm)
        prediction_data["away_logo"] = get_logo(away, norm)
        
        return ok(prediction_data, source="ML+Poisson Blended Engine v4")
        
    except ValueError as e:
        return err(str(e), status.HTTP_404_NOT_FOUND)
    except Exception as e:
        logger.exception("Prediction engine error")
        return err(f"Terjadi kesalahan pada sistem prediksi: {str(e)}", status.HTTP_500_INTERNAL_SERVER_ERROR)
```

Pada kode di atas:
1. `predict_match_api` menerima request berbasis HTTP GET dengan membaca URL parameter (*league*, *home*, *away*).
2. Sistem akan memvalidasi apakah liga didukung oleh sistem (mengacu ke pengaturan variabel `SUPPORTED`).
3. Dilanjutkan dengan melakukan eksekusi fungsi komputasi prediksi menggunakan `predictor_instance.predict`.
4. Menyisipkan aset logo klub menggunakan fungsi `get_logo` untuk disajikan ke *response JSON* API.
5. Apabila berhasil, JSON *Response* akan dibungkus menggunakan fungsi *wrapper* `ok()`, namun bila terjadi anomali (seperti tim tidak valid atau error sistem), *exception* akan ditangkap dan dibungkus oleh fungsi *wrapper* `err()` mengembalikan kode HTTP Error.
