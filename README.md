# ADV-IT TETRIX

Classic Tetris game with a global leaderboard.

## Features
- Full Tetris gameplay (rotation, drop, line clearing, levels)
- Real-time scoring with level progression
- Global Leader Board (top 10) with country flag detection
- HTTPS with automatic HTTP redirect
- Python/Flask backend + vanilla JS frontend

## Controls
- ← → : Move piece
- ↑ : Rotate
- ↓ : Soft drop
- Space : Hard drop
- P : Pause

## Tech Stack
- **Backend:** Python 3.11, Flask, Gunicorn
- **Frontend:** Vanilla HTML5 Canvas, CSS, JavaScript
- **Deployment:** AWS EC2, Nginx, Let's Encrypt SSL
- **Domain:** tetrix.ai.astahov.net

## Running Locally
```bash
pip install -r requirements.txt
python app.py
```

## License
MIT
