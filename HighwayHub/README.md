# Highway Hub — private store preview

This is the first browser-preview build of Highway Hub. It is designed as a private storefront for games published by one owner. It is separate from the Highway Pursuit game itself.

## What works in this preview

- Responsive store and library screens.
- Highway Pursuit catalog card populated from `games.json`.
- Account modal with sign-in, account creation, and password-reset flows.
- Supabase email authentication integration, activated after configuration.
- APK download action when a real signed APK URL is supplied in the catalog.

## What still needs configuration

### 1. Connect email accounts

1. Create a project at [Supabase](https://supabase.com/).
2. In the Supabase dashboard, open **Project Settings → API**.
3. Copy the **Project URL** and the **anon / publishable key**.
4. Paste them into `config.js` as `supabaseUrl` and `supabaseAnonKey`.
5. In **Authentication → Providers → Email**, enable email sign-in. Configure email confirmation and your allowed redirect URLs for the site where Highway Hub will be hosted.

Only the public anon/publishable key belongs in this browser app. Never paste a service-role key or database password into `config.js`.

Until this is configured, the storefront works in preview mode and clearly explains that real accounts are not connected.

### 2. Publish Highway Pursuit for download

The `apkUrl` in `games.json` is intentionally blank. A downloadable APK must be built, signed, and uploaded to a stable HTTPS location (for example, a GitHub Release asset). Then put that exact APK URL in the catalog. Do not use an expiring Actions artifact link.

The existing Highway Pursuit Android package name is `com.highwaypursuit.game`.

### 3. Android installation behavior

When Highway Hub downloads an APK from outside Google Play, Android's package installer asks the user to approve the installation. The user may need to allow Highway Hub to install unknown apps in Android settings. A normal third-party launcher cannot silently install or update another app.

## Preview locally

Open `index.html` through a local web server rather than directly from a `file://` URL, because the catalog is loaded with `fetch()`. For example, from this folder:

```bash
python -m http.server 8000
```

Then open `http://localhost:8000`.

## Next engineering stage

This folder is currently the web storefront prototype, not a signed Android launcher APK. The next stage is to wrap this UI in its own Android application, add package-launch detection for installed games, and connect a secure cloud-save API. The launcher and game remain separate apps.
