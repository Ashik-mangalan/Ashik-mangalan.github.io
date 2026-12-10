# NEXORA backend setup (not connected yet)

The live site works without any server. These files prepare the parts that need one:
accounts and roles, leaderboards, live multiplayer quizzes, teacher/admin dashboards and a real AI teacher.

1. Create a free project at supabase.com.
2. SQL Editor: run `schema.sql`.
3. Authentication: enable Email sign-in. Keep sign-ups limited and ask a parent or teacher for under-13 users.
4. Realtime: use Supabase Realtime channels for live quiz rooms (one channel per room, server checks answers).
5. AI teacher: create an Edge Function that calls an AI API with the key stored as a Supabase secret
   (`supabase secrets set AI_API_KEY=...`). The key must never be placed in the website code.
6. Give the project URL and the public "anon" key to the site (they are safe to expose only because of row-level security).

Status: schema written but not tested; no front-end code is connected to it yet.


Update: the front end (Account & Leaderboard in NEXORA) is now connected through nexora-config.js. It was tested only against a fake local server, not the real Supabase project.
XP is reported by the browser, so a determined user can fake it. Treat the leaderboard as for fun, not for prizes, until XP is written by a server function.
