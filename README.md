# VNOI Arena (CP + Kaggle-style AI Competition Platform)

Unified platform combining:
- **CP (Competitive Programming):** VNOJ-style Online Judge with ICPC/IOI scoring, C++ & Python support, and pluggable `BASIC` / `ISOLATE` sandbox.
- **AI Arena:** Kaggle-style CSV submission evaluation with R2 Presigned Upload, simultaneous Public/Private scoring, dynamic Score Normalization (`BASELINE_TO_BEST` / `MIN_MAX`), submission selection, and Private Reveal with Shake-up delta.

## Architecture (100% Free Tier)
- **Frontend:** Next.js App Router (`frontend/`) -> Vercel Free (`arena.lmslab.site`)
- **Backend Core:** FastAPI (`backend/`) -> Render Free #1 (`api-arena.lmslab.site`)
- **AI Eval Worker:** FastAPI + Polars + Scikit-learn (`workers/ai-worker/`) -> Render Free #2
- **CP Judge Worker:** FastAPI + g++/Python (`workers/cp-worker/`) -> Render Free #3
- **Database:** PostgreSQL -> Neon Free
- **Cache & Queue:** Upstash Redis + Upstash QStash Free
- **Object Storage:** Cloudflare R2 (`vnoi` bucket)
