# SealTify 🦭

Spotify, but a seal. A very dark Spicetify theme with a completely new UI, synced lyrics, a lot of animations, and seals you can spawn.

![Home](screenshots/home.png)
![Lyrics](screenshots/lyrics.png)
![Settings](screenshots/settings.png)

*Screenshots are rendered with placeholder playlists and songs.*

> [!WARNING]
> We can't promise the lyrics stuff works. This is made by 1 person and an AI, because the human can't code. He's a dumb seal. 🦭

## Features
- 🦭 **Seal button:** click to spawn a seal, Shift+click for 8, `Z` on your keyboard, click a seal to make it bark, right-click the button to send them home. They bob to the music.
- Floating icon dock and player
- Blurred album art background with floating particles
- Full-screen synced lyrics with a smooth word-by-word fill (word timing is estimated)
- Right-click the Lyrics button to open Spicy Lyrics, if installed (experimental)
- Volume percentage popup
- Settings panel (gear in the dock): accent colour picker, rainbow mode, performance mode, toggles for particles/animations, lyrics size
- Keyboard shortcuts: Space, arrows, M mute, L lyrics, H like, S shuffle, R repeat, N/P next/back, ? for settings
- Like and mute buttons, scroll the volume slider, click the time to show time left

## Install (Windows)
1. Install [Spicetify](https://spicetify.app).
2. Click **Code > Download ZIP** and extract it.
3. Double-click `Install.bat`.

## Manual install
Copy `user.css`, `color.ini` and `theme.js` into a `SealTify` folder inside your Spicetify `Themes` folder, then run:

```
spicetify config current_theme SealTify color_scheme SealTify inject_css 1 replace_colors 1 inject_theme_js 1
spicetify apply
```

## Controls
- `Ctrl+Shift+U` turns the new layout off/on
- `Esc` closes lyrics or the library drawer
- `spicetify restore` returns to stock Spotify

## Notes
SealTify used to be called Void. If you had Void installed, just run `Install.bat` again.

Spotify updates can break themes. Lyrics come from Spotify, with [LRCLIB](https://lrclib.net) as a fallback (the song title and artist are sent to LRCLIB when the fallback is used).

## License
[MIT](LICENSE)
