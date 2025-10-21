class TetrisGame {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.nextCanvas = document.getElementById('nextCanvas');
        this.nextCtx = this.nextCanvas.getContext('2d');
        
        this.BOARD_WIDTH = 10;
        this.BOARD_HEIGHT = 20;
        this.CELL_SIZE = 30;
        
        this.board = [];
        this.currentPiece = null;
        this.nextPiece = null;
        this.score = 0;
        this.level = 1;
        this.lines = 0;
        this.gameRunning = false;
        this.gamePaused = false;
        this.dropTime = 0;
        this.dropInterval = 1000;
        this.difficulty = 'normal';
        
        this.colors = [
            '#000000', // 空
            '#FF6B6B', // I
            '#4ECDC4', // O
            '#45B7D1', // T
            '#96CEB4', // S
            '#FFEAA7', // Z
            '#DDA0DD', // J
            '#98D8C8'  // L
        ];
        
        this.pieces = [
            [], // 空
            [[1,1,1,1]], // I
            [[1,1],[1,1]], // O
            [[0,1,0],[1,1,1]], // T
            [[0,1,1],[1,1,0]], // S
            [[1,1,0],[0,1,1]], // Z
            [[1,0,0],[1,1,1]], // J
            [[0,0,1],[1,1,1]]  // L
        ];
        
        this.init();
    }
    
    init() {
        this.initBoard();
        this.setupEventListeners();
        this.updateDisplay();
    }
    
    initBoard() {
        this.board = [];
        for (let y = 0; y < this.BOARD_HEIGHT; y++) {
            this.board[y] = [];
            for (let x = 0; x < this.BOARD_WIDTH; x++) {
                this.board[y][x] = 0;
            }
        }
    }
    
    setupEventListeners() {
        document.addEventListener('keydown', (e) => {
            if (!this.gameRunning) return;
            
            // 空格键总是可以处理暂停/继续
            if (e.key === ' ') {
                e.preventDefault(); // 阻止空格键滚动页面
                this.togglePause();
                return;
            }
            
            // 其他按键只在游戏未暂停时处理
            if (this.gamePaused) return;
            
            // 处理游戏控制键，阻止默认行为
            switch(e.key) {
                case 'ArrowLeft':
                case 'ArrowRight':
                case 'ArrowDown':
                case 'ArrowUp':
                    e.preventDefault(); // 阻止方向键滚动页面
                    break;
            }
            
            // 执行游戏操作
            switch(e.key) {
                case 'ArrowLeft':
                    this.movePiece(-1, 0);
                    break;
                case 'ArrowRight':
                    this.movePiece(1, 0);
                    break;
                case 'ArrowDown':
                    this.movePiece(0, 1);
                    break;
                case 'ArrowUp':
                    this.rotatePiece();
                    break;
            }
        });
        
        document.getElementById('startBtn').addEventListener('click', () => {
            this.startGame();
        });
        
        document.getElementById('pauseBtn').addEventListener('click', () => {
            this.togglePause();
        });
        
        document.getElementById('restartBtn').addEventListener('click', () => {
            this.startGame();
        });
        
        // 难度选择事件监听
        document.getElementById('difficultySelect').addEventListener('change', (e) => {
            this.difficulty = e.target.value;
            this.updateDifficultySettings();
        });
        
        // 精确的键盘事件处理，只阻止游戏控制键的默认行为
        document.addEventListener('keydown', (e) => {
            // 当游戏运行时，只阻止游戏控制键的默认行为
            if (this.gameRunning) {
                const gameKeys = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '];
                if (gameKeys.includes(e.key)) {
                    e.preventDefault();
                }
            }
        }, { passive: false });
    }
    
    startGame() {
        this.initBoard();
        this.score = 0;
        this.level = 1;
        this.lines = 0;
        this.gameRunning = true;
        this.gamePaused = false;
        this.updateDifficultySettings();
        this.dropTime = 0;
        
        this.spawnPiece();
        this.spawnNextPiece();
        
        document.getElementById('gameOver').style.display = 'none';
        document.getElementById('startBtn').disabled = true;
        document.getElementById('pauseBtn').disabled = false;
        
        // 不阻止页面滚动，只阻止键盘滚动
        
        this.updateDisplay();
        this.gameLoop();
    }
    
    spawnPiece() {
        if (this.nextPiece) {
            this.currentPiece = {
                shape: this.nextPiece.shape,
                x: Math.floor(this.BOARD_WIDTH / 2) - Math.floor(this.nextPiece.shape[0].length / 2),
                y: 0,
                color: this.nextPiece.color
            };
        } else {
            const pieceType = Math.floor(Math.random() * 7) + 1;
            this.currentPiece = {
                shape: this.pieces[pieceType],
                x: Math.floor(this.BOARD_WIDTH / 2) - Math.floor(this.pieces[pieceType][0].length / 2),
                y: 0,
                color: pieceType
            };
        }
        
        if (this.checkCollision()) {
            this.gameOver();
        }
    }
    
    spawnNextPiece() {
        const pieceType = Math.floor(Math.random() * 7) + 1;
        this.nextPiece = {
            shape: this.pieces[pieceType],
            color: pieceType
        };
        this.drawNextPiece();
    }
    
    movePiece(dx, dy) {
        if (!this.currentPiece) return;
        
        const newX = this.currentPiece.x + dx;
        const newY = this.currentPiece.y + dy;
        
        if (this.isValidPosition(newX, newY, this.currentPiece.shape)) {
            this.currentPiece.x = newX;
            this.currentPiece.y = newY;
            return true;
        }
        
        if (dy > 0) {
            this.placePiece();
        }
        
        return false;
    }
    
    rotatePiece() {
        if (!this.currentPiece) return;
        
        const rotated = this.rotateMatrix(this.currentPiece.shape);
        if (this.isValidPosition(this.currentPiece.x, this.currentPiece.y, rotated)) {
            this.currentPiece.shape = rotated;
        }
    }
    
    rotateMatrix(matrix) {
        const rows = matrix.length;
        const cols = matrix[0].length;
        const rotated = [];
        
        for (let i = 0; i < cols; i++) {
            rotated[i] = [];
            for (let j = 0; j < rows; j++) {
                rotated[i][j] = matrix[rows - 1 - j][i];
            }
        }
        
        return rotated;
    }
    
    isValidPosition(x, y, shape) {
        for (let py = 0; py < shape.length; py++) {
            for (let px = 0; px < shape[py].length; px++) {
                if (shape[py][px]) {
                    const newX = x + px;
                    const newY = y + py;
                    
                    if (newX < 0 || newX >= this.BOARD_WIDTH || 
                        newY >= this.BOARD_HEIGHT || 
                        (newY >= 0 && this.board[newY][newX])) {
                        return false;
                    }
                }
            }
        }
        return true;
    }
    
    checkCollision() {
        return !this.isValidPosition(this.currentPiece.x, this.currentPiece.y, this.currentPiece.shape);
    }
    
    placePiece() {
        if (!this.currentPiece) return;
        
        for (let py = 0; py < this.currentPiece.shape.length; py++) {
            for (let px = 0; px < this.currentPiece.shape[py].length; px++) {
                if (this.currentPiece.shape[py][px]) {
                    const x = this.currentPiece.x + px;
                    const y = this.currentPiece.y + py;
                    if (y >= 0) {
                        this.board[y][x] = this.currentPiece.color;
                    }
                }
            }
        }
        
        this.clearLines();
        this.spawnPiece();
        this.spawnNextPiece();
    }
    
    clearLines() {
        let linesCleared = 0;
        
        for (let y = this.BOARD_HEIGHT - 1; y >= 0; y--) {
            if (this.board[y].every(cell => cell !== 0)) {
                this.board.splice(y, 1);
                this.board.unshift(new Array(this.BOARD_WIDTH).fill(0));
                linesCleared++;
                y++; // 重新检查这一行
            }
        }
        
        if (linesCleared > 0) {
            this.lines += linesCleared;
            this.score += linesCleared * 100 * this.level;
            this.level = Math.floor(this.lines / 10) + 1;
            this.updateDifficultySettings();
            this.updateDisplay();
        }
    }
    
    gameOver() {
        this.gameRunning = false;
        document.getElementById('gameOver').style.display = 'block';
        document.getElementById('finalScore').textContent = this.score;
        document.getElementById('startBtn').disabled = false;
        document.getElementById('pauseBtn').disabled = true;
        
        // 游戏结束，键盘事件处理仍然有效
    }
    
    togglePause() {
        if (!this.gameRunning) return;
        
        this.gamePaused = !this.gamePaused;
        document.getElementById('pauseBtn').textContent = this.gamePaused ? '继续' : '暂停';
    }
    
    updateDifficultySettings() {
        const baseSpeed = this.getBaseSpeed();
        const levelMultiplier = this.getLevelMultiplier();
        this.dropInterval = Math.max(50, baseSpeed - (this.level - 1) * levelMultiplier);
    }
    
    getBaseSpeed() {
        switch(this.difficulty) {
            case 'easy': return 1200;
            case 'normal': return 800;
            case 'hard': return 500;
            case 'expert': return 300;
            default: return 800;
        }
    }
    
    getLevelMultiplier() {
        switch(this.difficulty) {
            case 'easy': return 50;
            case 'normal': return 80;
            case 'hard': return 100;
            case 'expert': return 120;
            default: return 80;
        }
    }
    
    updateDisplay() {
        document.getElementById('score').textContent = this.score;
        document.getElementById('level').textContent = this.level;
        document.getElementById('lines').textContent = this.lines;
    }
    
    drawNextPiece() {
        this.nextCtx.clearRect(0, 0, this.nextCanvas.width, this.nextCanvas.height);
        
        if (!this.nextPiece) return;
        
        const cellSize = 20;
        const offsetX = (this.nextCanvas.width - this.nextPiece.shape[0].length * cellSize) / 2;
        const offsetY = (this.nextCanvas.height - this.nextPiece.shape.length * cellSize) / 2;
        
        for (let y = 0; y < this.nextPiece.shape.length; y++) {
            for (let x = 0; x < this.nextPiece.shape[y].length; x++) {
                if (this.nextPiece.shape[y][x]) {
                    this.nextCtx.fillStyle = this.colors[this.nextPiece.color];
                    this.nextCtx.fillRect(
                        offsetX + x * cellSize,
                        offsetY + y * cellSize,
                        cellSize - 1,
                        cellSize - 1
                    );
                }
            }
        }
    }
    
    draw() {
        // 清空画布
        this.ctx.fillStyle = '#1a202c';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        // 绘制游戏板
        for (let y = 0; y < this.BOARD_HEIGHT; y++) {
            for (let x = 0; x < this.BOARD_WIDTH; x++) {
                if (this.board[y][x]) {
                    this.ctx.fillStyle = this.colors[this.board[y][x]];
                    this.ctx.fillRect(
                        x * this.CELL_SIZE,
                        y * this.CELL_SIZE,
                        this.CELL_SIZE - 1,
                        this.CELL_SIZE - 1
                    );
                }
            }
        }
        
        // 绘制当前方块
        if (this.currentPiece) {
            this.ctx.fillStyle = this.colors[this.currentPiece.color];
            for (let py = 0; py < this.currentPiece.shape.length; py++) {
                for (let px = 0; px < this.currentPiece.shape[py].length; px++) {
                    if (this.currentPiece.shape[py][px]) {
                        const x = (this.currentPiece.x + px) * this.CELL_SIZE;
                        const y = (this.currentPiece.y + py) * this.CELL_SIZE;
                        this.ctx.fillRect(x, y, this.CELL_SIZE - 1, this.CELL_SIZE - 1);
                    }
                }
            }
        }
    }
    
    gameLoop() {
        if (!this.gameRunning) return;
        
        const currentTime = Date.now();
        
        if (!this.gamePaused) {
            if (currentTime - this.dropTime > this.dropInterval) {
                this.movePiece(0, 1);
                this.dropTime = currentTime;
            }
            
            this.draw();
        }
        
        requestAnimationFrame(() => this.gameLoop());
    }
}

// 初始化游戏
document.addEventListener('DOMContentLoaded', () => {
    new TetrisGame();
});
