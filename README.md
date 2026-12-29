# NEXO GAMES

The NEXO GAMES GitHub Pages site hosts browser-playable games. Android APKs are built and published automatically whenever a game page or the catalog changes on `main`.

## Android downloads

Use each game card's **Download Android APK** link to get the latest official APK from the GitHub Releases page. Android may ask you to allow installs from your browser; only install APKs published by this repository. The packages include the selected game page, the shared local assets, and a lightweight WebView shell.

To add a game to the automatic APK builds, add its root-level HTML file and register it in `games.js` with a unique lowercase `id`, `title`, and `href`. Local shared files in `assets/`, root-level JavaScript, and CSS are bundled with each game. Builds use the standard Android debug signing key for sideloading; these APKs are not published to Google Play.

Only official builds of the games in this repository are published. No modified APKs are generated.
