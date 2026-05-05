"""ADV-IT TETRIX - Backend API"""
import json
import os
import time
from datetime import datetime, timezone
from pathlib import Path

from flask import Flask, jsonify, request, render_template, send_from_directory
import requests

app = Flask(__name__, static_folder='static', template_folder='templates')

LEADERBOARD_FILE = Path('/opt/tetrix/leaderboard.json')
LEADERBOARD_FILE.parent.mkdir(parents=True, exist_ok=True)


def load_leaderboard():
    if LEADERBOARD_FILE.exists():
        try:
            return json.loads(LEADERBOARD_FILE.read_text())
        except (json.JSONDecodeError, IOError):
            return []
    return []


def save_leaderboard(data):
    LEADERBOARD_FILE.write_text(json.dumps(data, ensure_ascii=False, indent=2))


def get_country_flag(ip):
    """Get country flag emoji from IP using free geolocation API."""
    try:
        if ip in ('127.0.0.1', '::1', 'localhost'):
            return '🌍'
        resp = requests.get(f'http://ip-api.com/json/{ip}?fields=countryCode', timeout=3)
        if resp.status_code == 200:
            code = resp.json().get('countryCode', '')
            if code and len(code) == 2:
                # Convert country code to flag emoji
                return chr(0x1F1E6 + ord(code[0]) - ord('A')) + chr(0x1F1E6 + ord(code[1]) - ord('A'))
    except Exception:
        pass
    return '🌍'


@app.route('/')
def index():
    return render_template('index.html')


@app.route('/api/leaderboard', methods=['GET'])
def get_leaderboard():
    lb = load_leaderboard()
    return jsonify(lb[:10])


@app.route('/api/leaderboard', methods=['POST'])
def add_score():
    data = request.get_json()
    if not data or 'name' not in data or 'score' not in data:
        return jsonify({'error': 'name and score required'}), 400

    name = str(data['name']).strip()[:20]
    score = int(data['score'])

    if not name:
        return jsonify({'error': 'name required'}), 400

    # Get player IP for geolocation
    ip = request.headers.get('X-Forwarded-For', request.remote_addr)
    if ',' in ip:
        ip = ip.split(',')[0].strip()

    flag = get_country_flag(ip)

    entry = {
        'name': name,
        'score': score,
        'date': datetime.now(timezone.utc).strftime('%Y-%m-%d'),
        'flag': flag
    }

    lb = load_leaderboard()
    lb.append(entry)
    lb.sort(key=lambda x: x['score'], reverse=True)
    lb = lb[:10]
    save_leaderboard(lb)

    return jsonify({'success': True, 'leaderboard': lb})


@app.route('/api/check-score', methods=['POST'])
def check_score():
    """Check if a score qualifies for the leaderboard."""
    data = request.get_json()
    if not data or 'score' not in data:
        return jsonify({'qualifies': False})

    score = int(data['score'])
    lb = load_leaderboard()

    if len(lb) < 10:
        qualifies = True
    else:
        min_score = lb[-1]['score'] if lb else 0
        qualifies = score > min_score

    return jsonify({'qualifies': qualifies})


if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=False)
