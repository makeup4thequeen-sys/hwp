# Highway Hub — private store preview

Highway Hub is the companion launcher and social home for the Highway game collection. It is separate from the Highway Pursuit game itself.

## What works in this preview

- Responsive store and library screens.
- Highway Pursuit catalog card populated from the bundled `games.js` catalog.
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

For each game, publish its signed APK to the stable Highway Hub Supabase Storage bucket and register its `id`, `title`, `packageName`, `version`, `versionCode`, `apkUrl`, and optional `sha256` and `releaseNotes` in `updates.json`. Add its store card to `games.js`. Use a stable HTTPS object URL, not an expiring Actions artifact link. Keep the package name and permanent signing certificate stable so Android can install updates over the existing app.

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

## Registering another Highway game

The `games` array in `updates.json` is the update registry. To make another Highway game updatable from the Hub, add its package name, version/build, and stable Supabase APK URL there. Android package visibility is limited to apps with launcher activities, allowing the Hub to detect registered games without requesting broad `QUERY_ALL_PACKAGES` access. Keep each game package name and permanent signing certificate unchanged for in-place updates. The launcher and games remain separate Android apps; Highway Hub coordinates their downloads and update checks.
