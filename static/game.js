// ADV-IT TETRIX - Game Engine
const canvas = document.getElementById('game-board');
const ctx = canvas.getContext('2d');
const nextCanvas = document.getElementById('next-piece');
const nextCtx = nextCanvas.getContext('2d');

const COLS = 10;
const ROWS = 20;
const BLOCK_SIZE = 30;
const NEXT_BLOCK_SIZE = 25;

// Tetromino shapes
const SHAPES = {
    I: { blocks: [[0,0],[1,0],[2,0],[3,0]], color: '#00f5ff' },
    O: { blocks: [[0,0],[1,0],[0,1],[1,1]], color: '#ffff00' },
    T: { blocks: [[0,0],[1,0],[2,0],[1,1]], color: '#a855f7' },
    S: { blocks: [[1,0],[2,0],[0,1],[1,1]], color: '#22c55e' },
    Z: { blocks: [[0,0],[1,0],[1,1],[2,1]], color: '#ef4444' },
    J: { blocks: [[0,0],[0,1],[1,1],[2,1]], color: '#3b82f6' },
    L: { blocks: [[2,0],[0,1],[1,1],[2,1]], color: '#f97316' }
};

const SHAPE_KEYS = Object.keys(SHAPES);

let board = [];
let currentPiece = null;
let nextPiece = null;
let score = 0;
let level = 1;
let lines = 0;
let gameRunning = false;
let gamePaused = false;
let dropInterval = 1000;
let lastDrop = 0;
let animationId = null;

// Initialize board
function initBoard() {
    board = Array.from({length: ROWS}, () => Array(COLS).fill(null));
}

// Random piece
function randomPiece() {
    const key = SHAPE_KEYS[Math.floor(Math.random() * SHAPE_KEYS.length)];
    const shape = SHAPES[key];
    return {
        blocks: shape.blocks.map(b => [...b]),
        color: shape.color,
        x: 3,
        y: 0,
        type: key
    };
}

// Rotate piece
function rotate(piece) {
    const blocks = piece.blocks;
    const cx = blocks.reduce((s, b) => s + b[0], 0) / blocks.length;
    const cy = blocks.reduce((s, b) => s + b[1], 0) / blocks.length;
    return blocks.map(([x, y]) => [
        Math.round(cy - y + cx),
        Math.round(x - cx + cy)
    ]);
}

// Check collision
function collides(piece, offsetX = 0, offsetY = 0, newBlocks = null) {
    const blocks = newBlocks || piece.blocks;
    for (const [bx, by] of blocks) {
        const nx = piece.x + bx + offsetX;
        const ny = piece.y + by + offsetY;
        if (nx < 0 || nx >= COLS || ny >= ROWS) return true;
        if (ny >= 0 && board[ny][nx]) return true;
    }
    return false;
}

// Lock piece
function lockPiece() {
    for (const [bx, by] of currentPiece.blocks) {
        const nx = currentPiece.x + bx;
        const ny = currentPiece.y + by;
        if (ny >= 0 && ny < ROWS && nx >= 0 && nx < COLS) {
            board[ny][nx] = currentPiece.color;
        }
    }
    clearLines();
    currentPiece = nextPiece;
    currentPiece.x = 3;
    currentPiece.y = 0;
    nextPiece = randomPiece();
    drawNext();

    if (collides(currentPiece)) {
        gameOver();
    }
}

// Clear lines
function clearLines() {
    let cleared = 0;
    for (let y = ROWS - 1; y >= 0; y--) {
        if (board[y].every(cell => cell !== null)) {
            board.splice(y, 1);
            board.unshift(Array(COLS).fill(null));
            cleared++;
            y++;
        }
    }
    if (cleared > 0) {
        const points = [0, 100, 300, 500, 800];
        score += (points[cleared] || 800) * level;
        lines += cleared;
        level = Math.floor(lines / 10) + 1;
        dropInterval = Math.max(100, 1000 - (level - 1) * 80);
        updateDisplay();
    }
}

// Draw board
function drawBoard() {
    ctx.fillStyle = '#111';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Grid
    ctx.strokeStyle = '#1a1a1a';
    ctx.lineWidth = 0.5;
    for (let x = 0; x <= COLS; x++) {
        ctx.beginPath();
        ctx.moveTo(x * BLOCK_SIZE, 0);
        ctx.lineTo(x * BLOCK_SIZE, canvas.height);
        ctx.stroke();
    }
    for (let y = 0; y <= ROWS; y++) {
        ctx.beginPath();
        ctx.moveTo(0, y * BLOCK_SIZE);
        ctx.lineTo(canvas.width, y * BLOCK_SIZE);
        ctx.stroke();
    }

    // Locked blocks
    for (let y = 0; y < ROWS; y++) {
        for (let x = 0; x < COLS; x++) {
            if (board[y][x]) {
                drawBlock(ctx, x, y, board[y][x], BLOCK_SIZE);
            }
        }
    }

    // Ghost piece
    if (currentPiece) {
        let ghostY = 0;
        while (!collides(currentPiece, 0, ghostY + 1)) ghostY++;
        ctx.globalAlpha = 0.2;
        for (const [bx, by] of currentPiece.blocks) {
            drawBlock(ctx, currentPiece.x + bx, currentPiece.y + by + ghostY, currentPiece.color, BLOCK_SIZE);
        }
        ctx.globalAlpha = 1;

        // Current piece
        for (const [bx, by] of currentPiece.blocks) {
            drawBlock(ctx, currentPiece.x + bx, currentPiece.y + by, currentPiece.color, BLOCK_SIZE);
        }
    }
}

function drawBlock(context, x, y, color, size) {
    const px = x * size;
    const py = y * size;
    context.fillStyle = color;
    context.fillRect(px + 1, py + 1, size - 2, size - 2);
    context.fillStyle = 'rgba(255,255,255,0.2)';
    context.fillRect(px + 1, py + 1, size - 2, 3);
    context.fillRect(px + 1, py + 1, 3, size - 2);
    context.fillStyle = 'rgba(0,0,0,0.2)';
    context.fillRect(px + size - 4, py + 1, 3, size - 2);
    context.fillRect(px + 1, py + size - 4, size - 2, 3);
}

// Draw next piece
function drawNext() {
    nextCtx.fillStyle = 'rgba(0,0,0,0.3)';
    nextCtx.fillRect(0, 0, nextCanvas.width, nextCanvas.height);
    if (!nextPiece) return;

    const offsetX = (nextCanvas.width - 4 * NEXT_BLOCK_SIZE) / 2 + NEXT_BLOCK_SIZE * 0.5;
    const offsetY = (nextCanvas.height - 3 * NEXT_BLOCK_SIZE) / 2 + NEXT_BLOCK_SIZE * 0.5;

    for (const [bx, by] of nextPiece.blocks) {
        const px = offsetX + bx * NEXT_BLOCK_SIZE;
        const py = offsetY + by * NEXT_BLOCK_SIZE;
        nextCtx.fillStyle = nextPiece.color;
        nextCtx.fillRect(px + 1, py + 1, NEXT_BLOCK_SIZE - 2, NEXT_BLOCK_SIZE - 2);
        nextCtx.fillStyle = 'rgba(255,255,255,0.2)';
        nextCtx.fillRect(px + 1, py + 1, NEXT_BLOCK_SIZE - 2, 3);
    }
}

function updateDisplay() {
    document.getElementById('score').textContent = score;
    document.getElementById('level').textContent = level;
    document.getElementById('lines').textContent = lines;
}

// Game loop
function gameLoop(timestamp) {
    if (!gameRunning || gamePaused) {
        animationId = requestAnimationFrame(gameLoop);
        return;
    }

    if (timestamp - lastDrop > dropInterval) {
        if (!collides(currentPiece, 0, 1)) {
            currentPiece.y++;
        } else {
            lockPiece();
        }
        lastDrop = timestamp;
    }

    drawBoard();
    animationId = requestAnimationFrame(gameLoop);
}

// Game over
function gameOver() {
    gameRunning = false;
    const overlay = document.getElementById('game-overlay');
    const overlayText = document.getElementById('overlay-text');
    const startBtn = document.getElementById('start-btn');
    overlayText.textContent = 'GAME OVER';
    startBtn.textContent = 'RESTART';
    overlay.classList.remove('hidden');

    // Check if score qualifies
    fetch('/api/check-score', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({score})
    })
    .then(r => r.json())
    .then(data => {
        if (data.qualifies && score > 0) {
            showNameModal();
        }
    })
    .catch(() => {});
}

// Name modal
function showNameModal() {
    document.getElementById('final-score').textContent = score;
    document.getElementById('name-modal').classList.remove('hidden');
    document.getElementById('player-name').focus();
}

function hideNameModal() {
    document.getElementById('name-modal').classList.add('hidden');
}

// Submit score
document.getElementById('submit-score').addEventListener('click', () => {
    const name = document.getElementById('player-name').value.trim();
    if (!name) return;

    fetch('/api/leaderboard', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({name, score})
    })
    .then(r => r.json())
    .then(data => {
        if (data.leaderboard) {
            renderLeaderboard(data.leaderboard);
        }
        hideNameModal();
    })
    .catch(() => hideNameModal());
});

document.getElementById('skip-score').addEventListener('click', hideNameModal);

document.getElementById('player-name').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
        document.getElementById('submit-score').click();
    }
});

// Start game
function startGame() {
    initBoard();
    score = 0;
    level = 1;
    lines = 0;
    dropInterval = 1000;
    updateDisplay();
    currentPiece = randomPiece();
    nextPiece = randomPiece();
    drawNext();
    gameRunning = true;
    gamePaused = false;
    document.getElementById('game-overlay').classList.add('hidden');
    lastDrop = performance.now();
}

document.getElementById('start-btn').addEventListener('click', startGame);

// Controls
document.addEventListener('keydown', (e) => {
    if (!gameRunning) return;

    if (e.key === 'p' || e.key === 'P') {
        gamePaused = !gamePaused;
        if (gamePaused) {
            document.getElementById('overlay-text').textContent = 'PAUSED';
            document.getElementById('start-btn').textContent = 'RESUME';
            document.getElementById('game-overlay').classList.remove('hidden');
        } else {
            document.getElementById('game-overlay').classList.add('hidden');
        }
        return;
    }

    if (gamePaused) return;

    switch(e.key) {
        case 'ArrowLeft':
            if (!collides(currentPiece, -1, 0)) currentPiece.x--;
            e.preventDefault();
            break;
        case 'ArrowRight':
            if (!collides(currentPiece, 1, 0)) currentPiece.x++;
            e.preventDefault();
            break;
        case 'ArrowDown':
            if (!collides(currentPiece, 0, 1)) {
                currentPiece.y++;
                score += 1;
                updateDisplay();
            }
            e.preventDefault();
            break;
        case 'ArrowUp':
            const rotated = rotate(currentPiece);
            if (!collides(currentPiece, 0, 0, rotated)) {
                currentPiece.blocks = rotated;
            }
            e.preventDefault();
            break;
        case ' ':
            while (!collides(currentPiece, 0, 1)) {
                currentPiece.y++;
                score += 2;
            }
            lockPiece();
            updateDisplay();
            e.preventDefault();
            break;
    }
    drawBoard();
});

// Leaderboard
function renderLeaderboard(entries) {
    const list = document.getElementById('leaderboard-list');
    if (!entries || entries.length === 0) {
        list.innerHTML = '<div class="lb-empty">No scores yet.<br>Be the first!</div>';
        return;
    }
    list.innerHTML = entries.map((e, i) => `
        <div class="lb-entry">
            <span class="lb-rank">${i + 1}.</span>
            <span class="lb-flag">${e.flag || '\u{1F30D}'}</span>
            <span class="lb-name">${escapeHtml(e.name)}</span>
            <span class="lb-score">${e.score.toLocaleString()}</span>
            <span class="lb-date">${e.date}</span>
        </div>
    `).join('');
}

function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}

function loadLeaderboard() {
    fetch('/api/leaderboard')
        .then(r => r.json())
        .then(renderLeaderboard)
        .catch(() => {
            document.getElementById('leaderboard-list').innerHTML =
                '<div class="lb-loading">Failed to load</div>';
        });
}

// Init
initBoard();
drawBoard();
loadLeaderboard();
animationId = requestAnimationFrame(gameLoop);

// Refresh leaderboard every 30s
setInterval(loadLeaderboard, 30000);
