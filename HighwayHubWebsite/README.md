# Highway Hub Website

Responsive public web companion for the Highway Hub Android app. Includes the Highway game store, browser-local download library, Supabase email sign-in, driver profiles, avatar/cover uploads, friend search and requests, private real-time direct messages between accepted friends, unread message indicators, and the Supabase game update catalog.

## Netlify

The repository-root `netlify.toml` publishes `HighwayHubWebsite/` as a static site. Android launcher source and release workflows remain in `HighwayHub/` and are not changed by this website.

## Supabase authentication

Add the production Netlify URL and any custom domain to Supabase Authentication → URL Configuration → Redirect URLs. The website uses only the public Supabase publishable key. Never put a service-role key in browser code.

## Local preview

Run `python -m http.server 8000` inside this folder and open `http://localhost:8000`.
## Social chat

The website uses `hub_messages` in Supabase. The table is enabled for Realtime, protected by row-level security, and only permits direct messages between accepted friends. Message bodies are limited to 2,000 characters. The applied schema and policies are documented in `hub-messages.sql`.
