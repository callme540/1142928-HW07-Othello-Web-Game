# 1142928-HW07 — Othello Web Game

A responsive Othello/Reversi game built with HTML, CSS and vanilla JavaScript.

## Features
- 8×8 Othello board with legal move validation and automatic multi-direction flips
- Human (Black) vs. computer (White)
- Computer AI using positional weights, mobility evaluation, Minimax and Alpha-Beta pruning
- Automatic pass-turn and game-over detection
- Animated disc placement/flips, legal move hints and last-move marker
- Live score and turn status
- Synthesized background music and sound effects using Web Audio API (no external audio files)
- Responsive desktop/mobile layout
- Restart and rules dialog

## Run locally
Open `index.html` in a modern browser. No build tools or dependencies are required.

Audio note: modern browsers require a user interaction before audio can start. Click anywhere in the game to enable background music. Use the music and sound buttons to toggle them.

## Publish with GitHub Pages
1. Create a GitHub repository named `1142928-HW07` (or use your existing homework repository).
2. Extract this project and upload `index.html`, `style.css`, `game.js`, and `README.md` to the repository root.
3. In the repository, open **Settings → Pages**.
4. Under **Build and deployment**, select **Deploy from a branch**.
5. Select branch `main` and folder `/ (root)`, then Save.
6. Wait for deployment. The site URL will appear in the Pages section.

## Controls
- Click a glowing cell to place a black disc.
- The computer responds automatically with a white disc.
- Click **重新開始** to reset the match.
- Click **遊戲規則** to review the rules.
