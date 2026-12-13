Chess Coach GM — installable web app (PWA)

Deploy:
1. Extract the ZIP.
2. Open https://app.netlify.com/drop on your computer.
3. Drag the ChessCoachGM_Web folder onto the page.
4. Netlify will provide an HTTPS URL.
5. Open that URL in Chrome on your Galaxy A73, tap the three-dot menu, then Install app / Add to Home screen.

Engine:
- Uses Stockfish 17.1 Lite single-threaded build from a CDN.
- Internet is required initially to download the engine and chess.js library.
- The engine runs locally in the browser; no chess server is used.
- Full offline engine operation is not guaranteed in this starter release.

Includes touch chessboard, legal moves, side selection and orientation, automatic analysis on the player's turn, Stockfish UCI strength/depth, up to three PV lines, best move/evaluation, FEN, undo, new game, bilingual UI and PWA shell caching.

Not yet tested on a physical Galaxy A73. Promotion defaults to queen. Elo values below 1320 are approximated via Skill Level where supported.
