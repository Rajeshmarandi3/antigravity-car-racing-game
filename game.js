const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const startScreen = document.getElementById('start-screen');
const gameOverScreen = document.getElementById('game-over-screen');
const startBtn = document.getElementById('start-btn');
const restartBtn = document.getElementById('restart-btn');
const scoreDisplay = document.getElementById('score-display');
const finalScoreDisplay = document.getElementById('final-score');

// Game State
let gameState = 'START'; // START, PLAYING, GAMEOVER
let score = 0;
let speed = 5;
let animationId;
let gameSpeedMultiplier = 1;

// Controls
const keys = {
    ArrowLeft: false,
    ArrowRight: false,
    ArrowUp: false,
    ArrowDown: false,
    a: false,
    d: false,
    w: false,
    s: false
};

document.addEventListener('keydown', (e) => {
    if (keys.hasOwnProperty(e.key)) {
        keys[e.key] = true;
    }
});

document.addEventListener('keyup', (e) => {
    if (keys.hasOwnProperty(e.key)) {
        keys[e.key] = false;
    }
});

// Entities
class Car {
    constructor(x, y, width, height, color) {
        this.x = x;
        this.y = y;
        this.width = width;
        this.height = height;
        this.color = color;
    }

    draw() {
        // Draw tires (black rects behind)
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(this.x - 4, this.y + 10, 8, 16); // Top-left tire
        ctx.fillRect(this.x + this.width - 4, this.y + 10, 8, 16); // Top-right tire
        ctx.fillRect(this.x - 4, this.y + this.height - 26, 8, 16); // Bottom-left tire
        ctx.fillRect(this.x + this.width - 4, this.y + this.height - 26, 8, 16); // Bottom-right tire

        // Body
        ctx.fillStyle = this.color;
        // Shadow offset
        ctx.shadowColor = 'rgba(0, 0, 0, 0.4)';
        ctx.shadowBlur = 10;
        ctx.shadowOffsetX = 3;
        ctx.shadowOffsetY = 3;
        
        ctx.fillRect(this.x, this.y, this.width, this.height);
        
        // Reset Shadow for details
        ctx.shadowColor = 'transparent';
        ctx.shadowBlur = 0;
        ctx.shadowOffsetX = 0;
        ctx.shadowOffsetY = 0;

        // Windows/Details
        ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
        ctx.fillRect(this.x + 5, this.y + 12, this.width - 10, this.height * 0.25); // Windshield
        ctx.fillRect(this.x + 5, this.y + this.height - 25, this.width - 10, this.height * 0.2); // Rear window

        // Roof Detail
        ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
        ctx.fillRect(this.x + 8, this.y + 35, this.width - 16, this.height - 65);

        // Lights
        if(this.color !== '#ef4444') { // Player car has headlights
            ctx.fillStyle = '#fef08a'; // yellow
            ctx.fillRect(this.x + 4, this.y - 2, 8, 4);
            ctx.fillRect(this.x + this.width - 12, this.y - 2, 8, 4);
            
            // Subtle glow
            ctx.fillStyle = 'rgba(254, 240, 138, 0.3)';
            ctx.beginPath();
            ctx.arc(this.x + 8, this.y - 5, 12, 0, Math.PI * 2);
            ctx.arc(this.x + this.width - 8, this.y - 5, 12, 0, Math.PI * 2);
            ctx.fill();
            
        } else { // Enemy car has tail lights
            ctx.fillStyle = '#f87171'; // red
            ctx.fillRect(this.x + 4, this.y + this.height - 2, 8, 4);
            ctx.fillRect(this.x + this.width - 12, this.y + this.height - 2, 8, 4);
        }
    }
}

let player;
let enemies = [];
let roadLines = [];

function init() {
    player = new Car(canvas.width / 2 - 20, canvas.height - 120, 40, 75, '#3b82f6'); // Blue player
    enemies = [];
    roadLines = [];
    score = 0;
    speed = 5;
    gameSpeedMultiplier = 1;

    // Initial Road Lines
    for (let i = 0; i < canvas.height / 60; i++) {
        roadLines.push({
            x: canvas.width / 2 - 5, // middle lane 
            y: i * 60,
            width: 10,
            height: 35
        });
    }
}

function spawnEnemy() {
    // Basic 3 Lane Logic
    const laneWidth = canvas.width / 3;
    const lane = Math.floor(Math.random() * 3);
    const x = (lane * laneWidth) + (laneWidth / 2) - 20; // Center car in lane
    
    // Safety check - space needs to be free
    let canSpawn = true;
    for(let enemy of enemies) {
        if(enemy.y < 200 && Math.abs(enemy.x - x) < 50) {
            canSpawn = false;
            break;
        }
    }

    if(canSpawn) {
        enemies.push(new Car(x, -100, 40, 75, '#ef4444')); // Red enemies
    }
}

function checkCollision(rect1, rect2) {
    const hitboxOffset = 2; // slightly smaller hitbox for forgiveness
    return (
        rect1.x + hitboxOffset < rect2.x + rect2.width - hitboxOffset &&
        rect1.x + rect1.width - hitboxOffset > rect2.x + hitboxOffset &&
        rect1.y + hitboxOffset < rect2.y + rect2.height - hitboxOffset &&
        rect1.y + rect1.height - hitboxOffset > rect2.y + hitboxOffset
    );
}

function update() {
    if (gameState !== 'PLAYING') return;

    // Player Movement Settings
    const playerSpeed = 7;
    
    // Lateral mapping
    if (keys.ArrowLeft || keys.a) player.x -= playerSpeed;
    if (keys.ArrowRight || keys.d) player.x += playerSpeed;
    
    // Optional forward/backward fine tuning
    if (keys.ArrowUp || keys.w) player.y -= playerSpeed * 0.8; 
    if (keys.ArrowDown || keys.s) player.y += playerSpeed * 0.8;

    // Canvas Boundaries clamp
    if (player.x < 15) player.x = 15;
    if (player.x + player.width > canvas.width - 15) player.x = canvas.width - 15 - player.width;
    if (player.y < 50) player.y = 50; 
    if (player.y + player.height > canvas.height - 20) player.y = canvas.height - 20 - player.height;

    // Movement Simulation - Road Lines
    for (let i = 0; i < roadLines.length; i++) {
        roadLines[i].y += speed * gameSpeedMultiplier;
        if (roadLines[i].y > canvas.height) {
            roadLines[i].y = -50; // Wrap around to top
        }
    }

    // Spawn mechanism logic
    if (Math.random() < 0.02 * (gameSpeedMultiplier * 0.9)) { 
        spawnEnemy();
    }

    // Update and Trim Enemies
    for (let i = enemies.length - 1; i >= 0; i--) {
        let enemy = enemies[i];
        
        // Enemy speed slightly lower to simulate player overtaking
        enemy.y += (speed * 0.6) * gameSpeedMultiplier; 

        // Detect Crash
        if (checkCollision(player, enemy)) {
            gameOver();
            return;
        }

        // Passed Enemy
        if (enemy.y > canvas.height) {
            enemies.splice(i, 1);
            score += 10;
            scoreDisplay.innerText = score;
        }
    }

    // Difficulty curve
    gameSpeedMultiplier += 0.0004; 
}

function draw() {
    // Fill road background
    ctx.fillStyle = '#334155';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw dark side kerbs / borders
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 0, 15, canvas.height); // left wall
    ctx.fillRect(canvas.width - 15, 0, 15, canvas.height); // right wall

    // Inner kerb highlights
    ctx.fillStyle = '#ef4444'; // Red and white kerb simulation
    for(let i=0; i < canvas.height; i+=40) {
        ctx.fillStyle = (Math.floor(i/40) + Math.floor(roadLines[0].y/20)) % 2 === 0 ? '#ef4444' : '#ffffff';
        ctx.fillRect(5, i, 10, 40);
        ctx.fillRect(canvas.width - 15, i, 10, 40);
    }

    // Draw Lane Striping
    ctx.fillStyle = '#e2e8f0';
    for (let line of roadLines) {
        ctx.fillRect(canvas.width / 3 - 5, line.y, line.width, line.height); // Left divider
        ctx.fillRect(canvas.width * 2 / 3 - 5, line.y, line.width, line.height); // Right divider
    }

    // Draw Elements
    for (let enemy of enemies) {
        enemy.draw();
    }
    player.draw();
}

function loop() {
    if (gameState !== 'PLAYING') return;
    
    update();
    draw();
    
    animationId = requestAnimationFrame(loop);
}

function startGame() {
    gameState = 'PLAYING';
    startScreen.classList.add('hidden');
    gameOverScreen.classList.add('hidden');
    init();
    scoreDisplay.innerText = score;
    loop();
}

function gameOver() {
    gameState = 'GAMEOVER';
    cancelAnimationFrame(animationId);
    finalScoreDisplay.innerText = score;
    gameOverScreen.classList.remove('hidden');
}

// Bind clicks
startBtn.addEventListener('click', startGame);
restartBtn.addEventListener('click', startGame);

// Draw static initial scene for background of start menu
init();
draw();
