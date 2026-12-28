<p align="center">
<img src="screenshots/logo128px.png" width="100px" height="100px">
</p>

<div align="center">
  <h1>Yo Music</h1>
</div>
<p align="center">Turn YouTube Videos into Your Personal Music Player</p>

<p align="center">
<img src="https://img.shields.io/badge/version-v3.0.1-blue">
<img src="https://img.shields.io/badge/Platform-Android%208.0%2B%20(API%2026%2B)-brightgreen">
<a href="https://opensource.org/licenses/"><img src="https://img.shields.io/badge/License-GPL%20v3-green.svg" alt="license" /></a>
</p>

<p align="center">
<img src="https://img.shields.io/badge/Language-TypeScript-blue?logo=typescript">
<img src="https://img.shields.io/badge/Framework-React%20Native%20Expo-000020?logo=expo">
<img src="https://img.shields.io/badge/UI-Material%203%20%2F%20%40expo%2Fui-blue">
</p>

<br />

**Yo Music (React Native Expo)** is a premium, high-quality, and clean Android client for YouTube Music. 

> [NOTE]  
> Looking for older versions:
> version 2 : [iamvkr047/yomusic](https://github.com/iamvkr047/yomusic/tree/v2).
> version 1: [iamvkr047/yomusic](https://github.com/iamvkr047/yomusic/tree/v1).

---

## Features

### 🎵 Explore Latest Music
- Browse trending and popular music dynamically scraped from YouTube Music.
- Search with autocomplete suggestions and view paginated video/playlist results.
- Import YouTube playlists or organize local custom playlists.

### 🎧 Background Playback
- Continuous audio streaming even with the screen off or the app in the background.

### 🌷 Material 3 Design
- Sleek and minimal mobile-first user interface implementing Material 3 widgets.
- Persistent Light and Dark theme toggling.

### 🌐 Region Based Feeds
- Select from 108 regions/countries to instantly personalize your local home feed.

---

## 🔽 Download

Get the compiled application packages on GitHub releases.


| Download latest Releases v3 |
| -------------------------------------------------------------------------------------------------- |
| [![Download APK](screenshots/get-it-on-github.png)](https://github.com/iamvkr047/yomusic/releases) |


---

## 📸 Screenshots

<table>
  <tr>
    <td align="center" width="50%">
      <img src="screenshots/home.jpg" alt="Home Screen" width="250"/>
      <br/>
      <b>Home Feed</b>
      <br/>
      <sub>Trending content and suggestions</sub>
    </td>
    <td align="center" width="50%">
      <img src="screenshots/player.jpg" alt="Full Player" width="250"/>
      <br/>
      <b>Full Player</b>
      <br/>
      <sub>Immersive playback experience</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="screenshots/playlist.jpg" alt="Playlists Screen" width="250"/>
      <br/>
      <b>Playlists</b>
      <br/>
      <sub>Custom and YouTube playlists</sub>
    </td>
    <td align="center" width="50%">
      <img src="screenshots/favorite.jpg" alt="Favorites Screen" width="250"/>
      <br/>
      <b>Favorites</b>
      <br/>
      <sub>Your Liked Songs in one place</sub>
    </td>
  </tr>
</table>

---

## 🛠️ Built With

- **Framework**: React Native & Expo (SDK 58, Expo Router)
- **Language**: TypeScript
- **UI & Animations**: `@expo/ui`, Material 3, React Native Reanimated
- **State & Storage**: Zustand, MMKV (`react-native-mmkv-storage`)
- **Validation**: Zod

---

## 🚀 Getting Started

### Prerequisites

| Requirement | Version | Download |
| ----------- | ------- | -------- |
| **Node.js** | 22+ (LTS) | [Node.js](https://nodejs.org/) |
| **pnpm** | Latest | [pnpm](https://pnpm.io/) |
| **Android Studio / SDK** | API 26+ (for local Android builds) | [Android Studio](https://developer.android.com/studio) |

### Setup & Run

1. **Clone the repository:**
   ```bash
   git clone https://github.com/iamvkr047/yomusic.git
   cd yomusic
   ```

2. **Install dependencies:**
   ```bash
   pnpm install
   ```

3. **Start the development server:**
   ```bash
   pnpm start
   ```
   Or run directly on a platform:
   ```bash
   pnpm android
   ```

4. **Build (Development / Release):**
   - Local Android development build:
     ```bash
     npx expo run:android
     ```
   - Cloud build via EAS:
     ```bash
     npx eas-cli@latest build --platform android
     ```

---

## 🤝 Contribution

Feel free to fork this project, submit issues, or create pull requests. Suggestions and code optimizations are always welcome!

---

## 📃 Credits

- [youtube-search-api](https://github.com/damonwonghv/youtube-search-api)
- Converted from original hybrid source: [iamvkr047/yomusic](https://github.com/iamvkr047/yomusic/tree/v1)
- Refactored with the help of AI assistants (Gemini & Claude)

---

## ℹ Disclaimer

- This project is not affiliated with, endorsed, or sponsored by YouTube or Google.
- All trademarks and brand names are the property of their respective owners and are used solely for informational purposes.
- This application does not host or redistribute any copyrighted media content; all streams are loaded from public YouTube video components.

This project is intended for **educational and personal use only**.

## 📜 License

This project is licensed under the GNU General Public License v3.0.

More at [LICENSE](/LICENSE)

---

Made with ❤️ using React Native Expo Android