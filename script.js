class SnakeGameTurbo {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.gridSize = 20;
        this.tileCount = 20;
        
        // État du jeu optimisé
        this.resetGameState();
        
        // Contrôles
        this.keys = {};
        this.touchStart = null;
        this.lastDirection = null;
        
        // Performance
        this.lastTime = 0;
        this.frameInterval = 150;
        
        this.init();
    }
    
    resetGameState() {
        this.snake = [{x: 10, y: 10}];
        this.dx = 1;
        this.dy = 0;
        this.food = {};
        this.score = 0;
        this.highScore = parseInt(localStorage.getItem('snakeHighScore') || '0');
        this.speedLevel = 1;
        this.gameRunning = false;
        this.gamePaused = false;
        this.soundEnabled = true;
        this.frameInterval = 150;
    }
    
    init() {
        this.updateDisplay();
        this.placeFood();
        this.setupControls();
        this.resizeCanvas();
        this.gameLoop(0);
        this.updateTouchControls();
    }
    
    setupControls() {
        // Boutons
        document.getElementById('startBtn').onclick = () => this.startGame();
        document.getElementById('pauseBtn').onclick = () => this.togglePause();
        document.getElementById('soundBtn').onclick = () => this.toggleSound();
        
        // Clavier
        document.addEventListener('keydown', (e) => {
            this.keys[e.key] = true;
            if (this.gameRunning && !this.gamePaused) {
                this.changeDirection(e.key);
            }
        });
        document.addEventListener('keyup', (e) => {
            delete this.keys[e.key];
        });
        
        // Canvas focus pour clavier virtuel mobile
        this.canvas.focus();
        
        // Touch controls
        document.querySelectorAll('.touch-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                if (this.gameRunning && !this.gamePaused) {
                    const dir = btn.dataset.dir;
                    if (dir !== 'center') {
                        this.changeDirection(dir);
                        this.playSound('move');
                    }
                }
            });
        });
        
        // Swipe et touch canvas ultra-optimisé
        let touchStartX, touchStartY;
        this.canvas.addEventListener('touchstart', (e) => {
            e.preventDefault();
            const touch = e.touches[0];
            touchStartX = touch.clientX;
            touchStartY = touch.clientY;
        }, { passive: false });
        
        this.canvas.addEventListener('touchend', (e) => {
            e.preventDefault();
            if (!touchStartX || !this.gameRunning || this.gamePaused) return;
            
            const touch = e.changedTouches[0];
            const deltaX = touch.clientX - touchStartX;
            const deltaY = touch.clientY - touchStartY;
            
            if (Math.abs(deltaX) > Math.abs(deltaY)) {
                // Horizontal
                if (Math.abs(deltaX) > 30 && this.lastDirection !== (deltaX > 0 ? 'left' : 'right')) {
                    this.changeDirection(deltaX > 0 ? 'right' : 'left');
                }
            } else {
                // Vertical
                if (Math.abs(deltaY) > 30 && this.lastDirection !== (deltaY > 0 ? 'up' : 'down')) {
                    this.changeDirection(deltaY > 0 ? 'down' : 'up');
                }
            }
            this.playSound('move');
        }, { passive: false });
    }
    
    changeDirection(dir) {
        const directions = {
            'ArrowUp': 'up', 'ArrowDown': 'down', 'ArrowLeft': 'left', 'ArrowRight': 'right',
            'up': 'up', 'down': 'down', 'left': 'left', 'right': 'right'
        };
        
        const newDir = directions[dir];
        if (!newDir) return;
        
        // Empêche inversion directe
        switch(newDir) {
            case 'up': if (this.dy !== 1) { this.dx = 0; this.dy = -1; this.lastDirection = 'up'; } break;
            case 'down': if (this.dy !== -1) { this.dx = 0; this.dy = 1; this.lastDirection = 'down'; } break;
            case 'left': if (this.dx !== 1) { this.dx = -1; this.dy = 0; this.lastDirection = 'left'; } break;
            case 'right': if (this.dx !== -1) { this.dx = 1; this.dy = 0; this.lastDirection = 'right'; } break;
        }
    }
    
    startGame() {
        this.resetGameState();
        this.gameRunning = true;
        this.gamePaused = false;
        this.updateDisplay();
        this.placeFood();
        document.getElementById('startBtn').textContent = '🔄 Recommencer';
    }
    
    togglePause() {
        if (!this.gameRunning) return;
        this.gamePaused = !this.gamePaused;
        document.getElementById('pauseBtn').textContent = this.gamePaused ? '▶️ Reprendre' : '⏸️ Pause';
    }
    
    toggleSound() {
        this.soundEnabled = !this.soundEnabled;
        const btn = document.getElementById('soundBtn');
        btn.textContent = this.soundEnabled ? '🔊 Son' : '🔇 Muet';
        btn.classList.toggle('active', !this.soundEnabled);
    }
    
    playSound(type) {
        if (!this.soundEnabled || !('AudioContext' in window)) return;
        try {
            const audioContext = new (window.AudioContext || window.webkitAudioContext)();
            const oscillator = audioContext.createOscillator();
            const gainNode = audioContext.createGain();
            
            oscillator.connect(gainNode);
            gainNode.connect(audioContext.destination);
            
            if (type === 'eat') {
                oscillator.frequency.setValueAtTime(800, audioContext.currentTime);
                oscillator.frequency.exponentialRampToValueAtTime(600, audioContext.currentTime + 0.1);
            } else if (type === 'move') {
                oscillator.frequency.setValueAtTime(400, audioContext.currentTime);
                oscillator.frequency.exponentialRampToValueAtTime(300, audioContext.currentTime + 0.05);
            } else {
                oscillator.frequency.setValueAtTime(200, audioContext.currentTime);
                oscillator.frequency.exponentialRampToValueAtTime(100, audioContext.currentTime + 0.3);
            }
            
            gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.2);
            
            oscillator.start(audioContext.currentTime);
            oscillator.stop(audioContext.currentTime + 0.2);
        } catch(e) {}
    }
    
    placeFood() {
        do {
            this.food = {
                x: Math.floor(Math.random() * this.tileCount),
                y: Math.floor(Math.random() * this.tileCount)
            };
        } while (this.snake.some(segment => segment.x === this.food.x && segment.y === this.food.y));
    }
    
    updateDisplay() {
        document.getElementById('score').textContent = this.score;
        document.getElementById('highScore').textContent = this.highScore;
        document.getElementById('speedLevel').textContent = this.speedLevel;
    }
    
    update() {
        if (!this.gameRunning || this.gamePaused) return;
        
        const head = {x: this.snake[0].x + this.dx, y: this.snake[0].y + this.dy};
        
        // Collision murs
        if (head.x < 0 || head.x >= this.tileCount || head.y < 0 || head.y >= this.tileCount) {
            this.gameOver();
            return;
        }
        
        // Collision soi-même
        if (this.snake.some(segment => segment.x === head.x && segment.y === head.y)) {
            this.gameOver();
            return;
        }
        
        this.snake.unshift(head);
        
        // Nourriture
        if (head.x === this.food.x && head.y === this.food.y) {
            this.score += 10;
            this.updateDisplay();
            this.playSound('eat');
            this.increaseSpeed();
            this.placeFood();
        } else {
            this.snake.pop();
            this.playSound('move');
        }
    }
    
    increaseSpeed() {
        if (this.speedLevel < 12) {
            this.speedLevel++;
            this.frameInterval = Math.max(60, 150 - (this.speedLevel - 1) * 10);
            this.updateDisplay();
        }
    }
    
    gameOver() {
        this.gameRunning = false;
        this.playSound('gameOver');
        
        if (this.score > this.highScore) {
            this.highScore = this.score;
            localStorage.setItem('snakeHighScore', this.highScore);
            setTimeout(() => {
                alert(`🏆 NOUVEAU RECORD !\n${this.score} pts\nVitesse max: ${this.speedLevel}`);
            }, 100);
        } else {
            setTimeout(() => {
                alert(`💀 Game Over !\n${this.score} pts\nVitesse: ${this.speedLevel}`);
            }, 100);
        }
        document.getElementById('startBtn').textContent = '🎮 Démarrer';
        document.getElementById('pauseBtn').textContent = '⏸️ Pause';
    }
    
    resizeCanvas() {
        const size = Math.min(window.innerWidth * 0.9, window.innerHeight * 0.5, 400);
        this.canvas.style.width = size + 'px';
        this.canvas.style.height = size + 'px';
        this.gridSize = size / 20;
        this.tileCount = 20;
    }
    
    updateTouchControls() {
        const touchControls = document.getElementById('touchControls');
        if (window.innerWidth < 768 || 'ontouchstart' in window) {
            touchControls.classList.add('show');
        } else {
            touchControls.classList.remove('show');
        }
    }
    
    draw() {
        // Fond
        this.ctx.fillStyle = '#0a0a0a';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Grille dynamique
        this.ctx.strokeStyle = `rgba(60, ${80 + this.speedLevel * 8}, 120, 0.15)`;
        this.ctx.lineWidth = 1;
        for (let i = 0; i <= this.tileCount; i++) {
            this.ctx.beginPath();
            this.ctx.moveTo(i * this.gridSize, 0);
            this.ctx.lineTo(i * this.gridSize, this.canvas.height);
            this.ctx.stroke();
            
            this.ctx.beginPath();
            this.ctx.moveTo(0, i * this.gridSize);
            this.ctx.lineTo(this.canvas.width, i * this.gridSize);
            this.ctx.stroke();
        }
        
        // Serpent avec effets optimisés
        for (let i = 0; i < this.snake.length; i++) {
            const segment = this.snake[i];
            const size = this.gridSize - 2;
            const x = segment.x * this.gridSize + 1;
            const y = segment.y * this.gridSize + 1;
            
            // Gradient tête/corps
            const gradient = this.ctx.createRadialGradient(
                x + size/2, y + size/2, 0,
                x + size/2, y + size/2, size/2
            );
            
            if (i === 0) {
                // Tête avec glow vitesse
                gradient.addColorStop(0, `#${(240-this.speedLevel*15).toString(16).padStart(2,'0')}FF${(100+this.speedLevel*10).toString(16).padStart(2,'0')}`);
                gradient.addColorStop(1, '#2E7D32');
                this.ctx.shadowColor = `rgba(0, 255, ${150 + this.speedLevel * 10}, 0.6)`;
                this.ctx.shadowBlur = 15 + this.speedLevel * 2;
            } else {
                gradient.addColorStop(0, '#4CAF50');
                gradient.addColorStop(1, '#2E7D32');
            }
            
            this.ctx.fillStyle = gradient;
            this.ctx.fillRect(x, y, size, size);
        }
        this.ctx.shadowBlur = 0;
        
        // Nourriture animée
        const pulse = Math.sin(Date.now() * 0.015 * this.speedLevel) * 0.15 + 0.85;
        const fx = this.food.x * this.gridSize + this.gridSize / 2;
        const fy = this.food.y * this.gridSize + this.gridSize / 2;
        
        const foodGradient = this.ctx.createRadialGradient(fx, fy, 0, fx, fy, this.gridSize/2);
        foodGradient.addColorStop(0, '#FF5722');
        foodGradient.addColorStop(0.6, '#FF9800');
        foodGradient.addColorStop(1, '#D84315');
        
        this.ctx.save();
        this.ctx.translate(fx, fy);
        this.ctx.scale(pulse, pulse);
        this.ctx.shadowColor = '#FF5722';
        this.ctx.shadowBlur = 25 + this.speedLevel * 2;
        this.ctx.fillStyle = foodGradient;
        this.ctx.beginPath();
        this.ctx.arc(0, 0, this.gridSize / 2.4, 0, Math.PI * 2);
        this.ctx.fill();
        this.ctx.restore();
    }
    
    gameLoop(currentTime) {
        if (currentTime - this.lastTime >= this.frameInterval) {
            this.update();
            this.draw();
            this.lastTime = currentTime;
        }
        requestAnimationFrame((time) => this.gameLoop(time));
    }
}

// Initialisation globale
const game = new SnakeGameTurbo();

// Responsive
window.addEventListener('resize', () => {
    game.resizeCanvas();
    game.updateTouchControls();
});
window.addEventListener('orientationchange', () => {
    setTimeout(() => {
        game.resizeCanvas();
        game.updateTouchControls();
    }, 100);
});
