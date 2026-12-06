# Highway Hub Website

Responsive public web companion for the Highway Hub Android app. Includes the Highway game store, browser-local download library, Supabase email sign-in, driver profiles, avatar/cover uploads, friend search and requests, and the Supabase game update catalog.

## Netlify

The repository-root `netlify.toml` publishes `HighwayHubWebsite/` as a static site. Android launcher source and release workflows remain in `HighwayHub/` and are not changed by this website.

## Supabase authentication

Add the production Netlify URL and any custom domain to Supabase Authentication → URL Configuration → Redirect URLs. The website uses only the public Supabase publishable key. Never put a service-role key in browser code.

## Local preview

Run `python -m http.server 8000` inside this folder and open `http://localhost:8000`.