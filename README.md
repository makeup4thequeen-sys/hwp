# Highway Pursuit for Android

## Build on GitHub (no installs)
1. Create a GitHub repository and upload everything in this folder.
   If the .github folder does not upload, use Add file > Create new file, name it
   .github/workflows/build-apk.yml and paste in that file's contents.
2. Open the Actions tab, choose "Build APK" and wait for the green check.
3. Open the finished run and download HighwayPursuit-apk. Unzip it to get app-debug.apk.
4. Open the APK on your Android device and allow installing from that source.

## Build in Android Studio
Open this folder, let it sync, then Build > Build APK(s).
This build needs an internet connection while playing.


## Deferred ideas — not in active development

### Highway Pursuit roadside meme billboards
- Status: shelved for now; do not include in active builds or spend time fixing billboard rendering.
- Preserve the existing billboard implementation and artwork references in `index.html` and the `memes/` assets for possible future reuse.
- Original concept: one designated roadside billboard area per loop, showing one randomly selected meme, with matching artwork facing traffic from both sides.
- Requested references included the Ukrainian rabbit, Patrick/cabbage, Didi camel, Mambo Uma Musume, WhatsApp Sans, “he is trying to ignore it,” Jason two apples, and Meimei cat.


### Highway Pursuit 0.7.2 — Salvage Workshop release
- Added the Blackline Salvage Workshop: enemy wrecks award scrap, and scrap purchases permanent armor, weapon damage, and run-payout upgrades.
- Salvage progression is stored in the existing game save.
