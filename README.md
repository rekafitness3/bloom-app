# BLOOM

A personal lifestyle tracker starter with a blush, cream and chocolate-brown design.

## Before using
1. Create the Supabase tables and policies in your private Supabase project.
2. In `app.js`, replace `SUPABASE_URL` and `SUPABASE_ANON_KEY` with your project's Project URL and **publishable/anon key**.
3. Never put a Supabase service-role key, database password, or other secret in this repository.
4. Enable GitHub Pages in repository Settings → Pages → Deploy from branch → `main` → `/ (root)`.

This starter currently includes email sign-in/sign-up, habits, workout logs, meal diary with manually entered nutrition values, and journal entries. It is a starting version, not the complete BLOOM feature set. Food database/barcode lookup, image upload UI, calendar, customisable layouts, reports, and full testing are still to be built.

## Privacy
The repository contains frontend code and will be public if using free GitHub Pages. Personal data should only be stored in Supabase under authenticated user accounts with Row Level Security. Test account isolation before entering real personal information. The Supabase publishable/anon key is designed for browser use when RLS is correctly configured; secret/service-role keys must never be exposed.
