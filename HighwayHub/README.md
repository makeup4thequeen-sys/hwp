# Highway Hub — private store preview

Highway Hub is the companion launcher and social home for the Highway game collection. It is separate from the Highway Pursuit game itself.

## What works in this preview

- Responsive store and library screens.
- Highway Pursuit catalog card populated from `games.json`.
- Account modal with sign-in, account creation, and password-reset flows.
- Editable public profiles with unique usernames, bios, avatar photos and cover images.
- Username search, incoming friend requests, accepted friends and friend removal.
- Profile and friend data stored in Supabase with row-level access rules; profile images use a dedicated public image bucket with owner-only uploads.
- Supabase email authentication integration, activated after configuration.
- Supabase-hosted update manifest for Highway Hub and every registered Highway game.
- Android Download Manager downloads game APKs in the background from inside Highway Hub, with progress shown in the update center.
- Installed-game detection and version/build comparison for each game registered in the update manifest.
- Completed APKs are opened from Android Downloads so the user can approve installation in Android’s package installer.

## What still needs configuration

### 1. Connect email accounts

1. Create a project at [Supabase](https://supabase.com/).
2. In the Supabase dashboard, open **Project Settings → API**.
3. Copy the **Project URL** and the **anon / publishable key**.
4. Paste them into `config.js` as `supabaseUrl` and `supabaseAnonKey`.
5. In **Authentication → Providers → Email**, enable email sign-in. Configure email confirmation and your allowed redirect URLs for the site where Highway Hub will be hosted.

Only the public anon/publishable key belongs in this browser app. Never paste a service-role key or database password into `config.js`.

Until this is configured, the storefront works in preview mode and clearly explains that real accounts are not connected.

### 2. Publish Highway games for in-Hub updates

The `apkUrl` in `games.json` is intentionally blank. A downloadable APK must be built, signed, and uploaded to a stable HTTPS location (for example, a GitHub Release asset). Then put that exact APK URL in the catalog. Do not use an expiring Actions artifact link.

The existing Highway Pursuit Android package name is `com.highwaypursuit.game`.

### 3. Android installation behavior

Highway Hub uses Android Download Manager to download signed APKs from the Supabase update service in the background. It does not request `REQUEST_INSTALL_PACKAGES` and does not silently install apps. When a download completes, the user opens it from Android Downloads and confirms installation in the Android package installer. Android or Play Protect may still display warnings based on app reputation or the APK. Keep Play Protect enabled.

## Preview locally

Open `index.html` through a local web server rather than directly from a `file://` URL, because the catalog is loaded with `fetch()`. For example, from this folder:

```bash
python -m http.server 8000
```

Then open `http://localhost:8000`.

### Profile and social data

The `hub_profiles` and `hub_friend_requests` tables are created in Supabase by the `highway_hub_profiles_and_friends` migration. The `hub-profile-images` Storage bucket holds user avatar and cover images. Users can view profiles while signed in, but only the profile owner can edit their profile or upload/replace/delete their own images. Friend requests are visible only to the two users involved.

## Next engineering stage

This folder is currently the web storefront prototype, not a signed Android launcher APK. The next stage is to wrap this UI in its own Android application, add package-launch detection for installed games, and connect a secure cloud-save API. The launcher and game remain separate apps.
