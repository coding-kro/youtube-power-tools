# ⚡ YouTube Power Tools

> A powerful Chrome extension that adds advanced playback controls, productivity tools, video customization, bookmarks, queue management, focus features, and more to YouTube.

![Chrome Extension](https://img.shields.io/badge/Chrome-Extension-black?style=for-the-badge&logo=googlechrome)
![Manifest](https://img.shields.io/badge/Manifest-V3-blue?style=for-the-badge)
![JavaScript](https://img.shields.io/badge/JavaScript-ES6%2B-yellow?style=for-the-badge&logo=javascript)
![YouTube](https://img.shields.io/badge/YouTube-Supported-red?style=for-the-badge&logo=youtube)

---

## 🚀 Overview

**YouTube Power Tools** is a Chrome extension designed to give YouTube users more control over their watching experience.

It adds features that are useful for developers, students, power users, and anyone who wants more control over YouTube playback and the interface.

The extension works directly on YouTube and provides a custom control system without replacing the normal YouTube player.

---

## ✨ Features

### 🎛️ Advanced Playback Controls

- Custom YouTube control bar
- Increase/decrease playback speed
- Playback speeds from `0.25x` to `10x`
- Reset playback speed
- Remember playback speed
- Forward/backward seeking
- Configurable seek duration
- Frame-by-frame navigation
- A/B loop playback
- Remember playback position
- Smart resume

---

### ⌨️ Keyboard Shortcuts

Control YouTube without reaching for the mouse.

| Key     | Action                  |
| ------- | ----------------------- |
| `]`     | Increase playback speed |
| `[`     | Decrease playback speed |
| `\`     | Reset playback speed    |
| `Space` | Play / Pause            |
| `←`     | Seek backward           |
| `→`     | Seek forward            |
| `↑`     | Increase volume         |
| `↓`     | Decrease volume         |
| `M`     | Mute / Unmute           |

---

### 🛠️ Video Tools

Customize the appearance of the video with:

- 🔍 Zoom
- ☀️ Brightness
- ◐ Contrast
- 🎨 Saturation
- ⚫ Grayscale
- 🔄 Reset video settings

These settings can be adjusted directly from the custom control interface.

---

### 🔖 Bookmarks

Save specific moments from YouTube videos.

Features include:

- Add video bookmarks
- Save current playback timestamp
- View saved bookmarks
- Jump directly to bookmarked moments
- Delete bookmarks
- Store bookmarks locally

---

### 📋 Queue

Create your own local watch queue.

Features:

- Add videos to queue
- Remove videos
- Reorder videos
- Move videos up/down
- Play videos directly from queue
- Clear queue
- Persistent queue storage

---

### 📸 Screenshots

Capture the current YouTube video frame directly from the extension.

---

### ⏱️ Timestamps

Quickly create and copy timestamps from the current video.

Useful for:

- Sharing specific moments
- Notes
- Tutorials
- Development/testing
- Video discussions

---

### 🎯 Focus Mode

Reduce distractions while watching YouTube.

Focus Mode can help minimize unnecessary interface elements and create a cleaner watching experience.

---

### 🚫 Shorts Cleaner

Reduce unwanted YouTube Shorts content and improve the browsing experience.

---

### 🚫 Recommendation Cleaner

Control recommendation-heavy areas of YouTube to create a cleaner interface.

---

### 🪟 Mini / Floating Player

Keep the video accessible while browsing YouTube.

The extension provides a mini/floating player experience with additional positioning and resizing functionality.

---

### ⚙️ Custom Settings

YouTube Power Tools provides a settings popup where users can control:

#### General

- Enable / disable extension

#### Playback

- Remember speed
- Remember position
- Default speed
- Seek forward duration
- Seek backward duration
- Auto resume

#### Interface

- Custom control bar
- Tooltips
- Compact controls

#### Tools

- Screenshots
- Bookmarks
- Queue
- Video Tools

#### Distraction Control

- Shorts Cleaner
- Recommendation Cleaner
- Hide comments
- Hide live chat
- Focus Mode

Settings are stored using Chrome's local extension storage.

---

## 🖥️ Screenshots

<table>
  <tr>
    <td width="50%">
      <h3>Main YouTube Player</h3>
      <img src="image-3.png" alt="Main YouTube Player" width="100%">
    </td>
    <td width="50%">
      <h3>Extension Settings</h3>
      <img src="image-4.png" alt="Extension Settings" width="100%">
    </td>
  </tr>

  <tr>
    <td width="50%">
      <h3>Custom Control Bar</h3>
      <img src="image.png" alt="Custom Control Bar" width="100%">
    </td>
    <td width="50%">
      <h3>Video Tools</h3>
      <img src="image-1.png" alt="Video Tools" width="100%">
    </td>
  </tr>

  <tr>
    <td width="50%">
      <h3>Bookmarks</h3>
      <img src="image-2.png" alt="Bookmarks" width="100%">
    </td>
    <td width="50%">
      <h3>Queue</h3>
      <img src="image-5.png" alt="Queue" width="100%">
    </td>
  </tr>
</table>

---

## 🧰 Tech Stack

### Core

- JavaScript
- HTML5
- CSS3

### Chrome Extension

- Chrome Extensions API
- Manifest V3
- Content Scripts
- Service Worker
- Chrome Storage API

### Browser APIs

- `chrome.storage`
- `chrome.tabs`
- DOM APIs
- HTML5 Video API
- MutationObserver
- Keyboard Events

---

## 📁 Project Structure

```text
youtube-power-tools/
│
├── background/
│   └── service-worker.js
│
├── content/
│   ├── bookmarks.js
│   ├── content.js
│   ├── controls.css
│   ├── controls.js
│   ├── focus-mode.js
│   ├── logger.js
│   ├── mini-player.js
│   ├── queue.js
│   ├── recommendation-cleaner.js
│   ├── screenshot.js
│   ├── settings.js
│   ├── shorts-cleaner.js
│   ├── smart-resume.js
│   ├── timestamp.js
│   ├── ui-controls.js
│   ├── video-tools.css
│   ├── video-tools-ui.js
│   └── video-tools.js
│
├── icons/
│   ├── icon16.png
│   ├── icon32.png
│   ├── icon48.png
│   └── icon128.png
│
├── popup/
│   ├── popup.css
│   ├── popup.html
│   └── popup.js
│
├── .gitignore
├── manifest.json
└── README.md
```

---

## 📦 Installation

### Install from Source

Currently, YouTube Power Tools can be installed manually using Chrome's Developer Mode.

## 1. Clone the repository

```bash
git clone https://github.com/coding-kro/youtube-power-tools.git
```

## 2. Open Chrome Extensions

### Open:

```code
chrome://extensions
```

## 3. Enable Developer Mode

### Enable Developer mode in the top-right corner.

## 4. Load the Extension

### Click:

```code
Load unpacked
```

### Select the project folder:

```code
youtube-power-tools
```

## 5. Open YouTube

### Visit:

```code
https://www.youtube.com
```

### Open any video and the YouTube Power Tools controls will be available.

---

## 🔐 Permissions

### YouTube Power Tools currently uses the following permissions:

### <mark style="background-color: gray; padding: 4px 8px; border-radius: 4px; color: white;">storage</mark>

### Used to store:

#### • User settings
#### • Playback preferences
#### • Bookmarks
#### • Queue data
#### • Other extension preferences

### <mark style="background-color: gray; padding: 4px 8px; border-radius: 4px; color: white;">tabs</mark>

### Used for browser tab-related functionality required by the extension.

### YouTube Host Permissions

### The extension requires access to:

```code
https://www.youtube.com/_
https://m.youtube.com/_
```

#### This allows the extension to operate on YouTube pages.

---

## 🔒 Privacy

#### YouTube Power Tools is designed to operate locally in the browser.

#### The extension does not require a backend server for its core functionality.

#### User preferences, bookmarks, and queue data are stored using Chrome's local extension storage.

#### The extension does not intentionally collect or transmit personal browsing data to an external server.

---

## 🧪 Development

#### Clone the repository and load it into Chrome as an unpacked extension.

#### After making code changes:

#### 1. Open chrome://extensions
#### 2. Find YouTube Power Tools
#### 3. Click Reload
#### 4. Refresh the YouTube page

---

## 🛣️ Roadmap

### The project has been developed through a structured multi-day development roadmap.

## Completed

* 🗹 Extension foundation
* 🗹 Manifest V3
* 🗹 Custom playback controls
* 🗹 Playback speed control
* 🗹 Keyboard shortcuts
* 🗹 Frame controls
* 🗹 A/B loop
* 🗹 Screenshots
* 🗹 Timestamps
* 🗹 Bookmarks
* 🗹 Queue
* 🗹 Video Tools
* 🗹 Focus Mode
* 🗹 Shorts Cleaner
* 🗹 Recommendation Cleaner
* 🗹 Mini/Floating Player
* 🗹 Smart Resume
* 🗹 Persistent settings
* 🗹 Production cleanup
* 🗹 Extension testing
* 🗹 Custom extension icon
* 🗹 Final release testing

---


## 🤝 Contributing

### Contributions, suggestions, and bug reports are welcome.

## Fork the repository

```bash
git fork
```

## Create a branch

```bash
git checkout -b feature/your-feature
```
## Commit your changes
```bash
git commit -m "Add new feature"
```
## Push the branch
```bash
git push origin feature/your-feature
```
#### Then open a Pull Request.

---

## 🐛 Bug Reports

#### If you find a bug, please provide:

### • Chrome version
### • Operating system
### • YouTube page/video where the issue occurred
### • Steps to reproduce the issue
### • Console errors, if available
### • Screenshots or screen recordings when useful

---

# 👨‍💻 About the Developer

Hi, I'm **Mohit Kumar**, a **MERN Developer** from India who enjoys building modern web applications, browser extensions, and interactive digital experiences.

I built **YouTube Power Tools** as a hands-on project to explore Chrome Extension development, browser APIs, DOM manipulation, persistent storage, and advanced JavaScript.

### 🛠️ My Skills

- JavaScript
- React.js
- Node.js
- Express.js
- MongoDB
- REST APIs
- Chrome Extension Development
- HTML5 & CSS3
- Git & GitHub
- Vite
- Tailwind CSS

## 🚀 More About Me

I'm continuously learning and building projects to improve my development skills and turn ideas into real-world applications.

🌐 **Portfolio:** [\[My Portfolio\]](https://mohit-krportfolio.vercel.app)

💼 **LinkedIn:** [\[Click me to open my Linkedin\]](https://www.linkedin.com/in/mohit-kumar16)

🐙 **GitHub:** [\[Click me to open my Github\]](https://github.com/coding-kro)

📧 **Email:**  [\[Click me to Mail me\]](workwithmohit01@gmail.com)

---

## ⭐ Support

If you found **YouTube Power Tools** useful, consider giving the project a ⭐ on GitHub.

If you have suggestions, feature ideas, or find a bug, feel free to open an issue or contribute to the project.

---

## ⚡ YouTube Power Tools

**More control. Less distraction. Better YouTube.**

Built with ❤️ by **Mohit Kumar**.