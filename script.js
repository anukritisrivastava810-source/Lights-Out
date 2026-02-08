// ===== BEEP PITCH LEVELS =====
const beepPitch = {
    red: 0.8,
    orange: 1.0,
    yellow: 1.2
};

// ============================
// GAME STATE MANAGEMENT
// ============================
const beepSound = new Audio('mixkit-censorship-beep-1082.wav');
const goSound = new Audio('dragon-studio-racecar-rushing-by-386164.mp3');

const gameState = {
    currentRound: 0,
    totalRounds: 3,
    score: 0,
    roundResults: [],
    isPlaying: false,
    canTap: false,
    greenStartTime: 0,
    hasResponded: false,
    difficulties: [
        { name: 'EASY', greenDuration: 600 },
        { name: 'MEDIUM', greenDuration: 400 },
        { name: 'HARD', greenDuration: 250 }
    ]
};

// ============================
// DOM ELEMENTS
// ============================

const frontPage = document.getElementById('frontPage');
const gameScreen = document.getElementById('gameScreen');
const resultsScreen = document.getElementById('resultsScreen');

const startRaceBtn = document.getElementById('startRaceBtn');
const playAgainBtn = document.getElementById('playAgainBtn');

const redLight = document.getElementById('redLight');
const yellowLight = document.getElementById('yellowLight');
const orangeLight = document.getElementById('orangeLight');
const greenLight = document.getElementById('greenLight');

const currentRoundDisplay = document.getElementById('currentRound');
const difficultyDisplay = document.getElementById('difficulty');
const statusMessage = document.getElementById('statusMessage');
const tapZone = document.getElementById('tapZone');

const finalScoreDisplay = document.getElementById('finalScore');
const motivationalMessage = document.getElementById('motivationalMessage');
const roundResultsList = document.getElementById('roundResultsList');

// ============================
// EVENT LISTENERS
// ============================

startRaceBtn.addEventListener('click', startGame);
playAgainBtn.addEventListener('click', resetGame);
tapZone.addEventListener('click', handleTap);

// Also allow tapping anywhere on the game screen
gameScreen.addEventListener('click', handleTap);

// ============================
// GAME FLOW FUNCTIONS
// ============================

/**
 * Starts the game and initiates the first round
 */
function startGame() {
    // Unlock audio on first user interaction
beepSound.playbackRate = 1.0;
beepSound.currentTime = 0;
beepSound.play().then(() => {
    beepSound.pause();
    beepSound.currentTime = 0;
}).catch(() => {});

goSound.currentTime = 0;
goSound.play().then(() => {
    goSound.pause();
    goSound.currentTime = 0;
}).catch(() => {});

    frontPage.classList.remove('active');
    gameScreen.classList.add('active');
    
    // Reset game state
    gameState.currentRound = 0;
    gameState.score = 0;
    gameState.roundResults = [];
    
    // Start first round
    startRound();
}

/**
 * Starts a new round with light sequence
 */
function startRound() {
    gameState.currentRound++;
    gameState.isPlaying = true;
    gameState.canTap = false;
    gameState.hasResponded = false;
    
    // Update UI
    const difficulty = gameState.difficulties[gameState.currentRound - 1];
    currentRoundDisplay.textContent = `Round ${gameState.currentRound}`;
    difficultyDisplay.textContent = difficulty.name;
    statusMessage.textContent = 'Get Ready...';
    statusMessage.className = 'status-message';
    
    // Reset all lights
    resetLights();
    
    // Enable tap zone
    tapZone.classList.remove('disabled');
    
    // Start the light sequence after a short delay
    setTimeout(() => {
        startLightSequence(difficulty.greenDuration);
    }, 1000);
}

/**
 * Executes the light sequence: Red -> Yellow -> Orange -> Green
 * @param {number} greenDuration - How long the green light stays on (ms)
 */
function startLightSequence(greenDuration) {
    // Allow tapping from the start (to detect false starts)
    gameState.canTap = true;
    
    // Red light
    setTimeout(() => {
        if (!gameState.hasResponded) {
            activateLight(redLight);
        }
    }, getRandomDelay(800, 1500));
    
    // Yellow light
    setTimeout(() => {
        if (!gameState.hasResponded) {
            deactivateLight(redLight);
            activateLight(yellowLight);
        }
    }, getRandomDelay(2000, 3000));
    
    // Orange light
    setTimeout(() => {
        if (!gameState.hasResponded) {
            deactivateLight(yellowLight);
            activateLight(orangeLight);
        }
    }, getRandomDelay(3500, 4500));
    
    // Green light (GO!)
    const greenDelay = getRandomDelay(5000, 6500);
    setTimeout(() => {
        if (!gameState.hasResponded) {
            deactivateLight(orangeLight);
            activateLight(greenLight);
            gameState.greenStartTime = Date.now();
            
            // Turn off green light after specified duration
            setTimeout(() => {
                if (!gameState.hasResponded) {
                    deactivateLight(greenLight);
                    handleTooSlow();
                }
            }, greenDuration);
        }
    }, greenDelay);
}

/**
 * Handles player tap/click
 */
function handleTap() {
    if (!gameState.isPlaying || gameState.hasResponded || !gameState.canTap) {
        return;
    }
    
    gameState.hasResponded = true;
    
    // Check if green light is active
    if (greenLight.classList.contains('active')) {
        handlePerfectStart();
    } else {
        handleFalseStart();
    }
}

/**
 * Handles a perfect start (tapped during green light)
 */
function handlePerfectStart() {
    const reactionTime = Date.now() - gameState.greenStartTime;
    
    statusMessage.textContent = `PERFECT START – ROUND WON`;
    statusMessage.className = 'status-message perfect';
    
    gameState.score++;
    gameState.roundResults.push({
        round: gameState.currentRound,
        won: true,
        reactionTime: reactionTime,
        message: 'Perfect Start'
    });
    
    proceedToNextRound();
}

/**
 * Handles a false start (tapped before green light)
 */
function handleFalseStart() {
    statusMessage.textContent = 'FALSE START – ROUND LOST';
    statusMessage.className = 'status-message false-start';
    
    gameState.roundResults.push({
        round: gameState.currentRound,
        won: false,
        reactionTime: null,
        message: 'False Start'
    });
    
    // Turn off all lights
    resetLights();
    
    proceedToNextRound();
}

/**
 * Handles when player doesn't tap during green light
 */
function handleTooSlow() {
    statusMessage.textContent = 'TOO SLOW – ROUND LOST';
    statusMessage.className = 'status-message too-slow';
    
    gameState.roundResults.push({
        round: gameState.currentRound,
        won: false,
        reactionTime: null,
        message: 'Too Slow'
    });
    
    proceedToNextRound();
}

/**
 * Proceeds to the next round or shows final results
 */
function proceedToNextRound() {
    gameState.isPlaying = false;
    gameState.canTap = false;
    tapZone.classList.add('disabled');
    
    // Wait 2 seconds before proceeding
    setTimeout(() => {
        if (gameState.currentRound < gameState.totalRounds) {
            startRound();
        } else {
            showResults();
        }
    }, 2000);
}

/**
 * Displays the final results screen
 */
function showResults() {
    gameScreen.classList.remove('active');
    resultsScreen.classList.add('active');
    
    // Display final score
    finalScoreDisplay.textContent = gameState.score;
    
    // Display motivational message
    motivationalMessage.textContent = getMotivationalMessage(gameState.score);
    
    // Display individual round results
    displayRoundResults();
}

/**
 * Gets a motivational message based on the final score
 * @param {number} score - Final score out of 3
 * @returns {string} Motivational message
 */
function getMotivationalMessage(score) {
    const messages = {
        3: '🏆 F1 LEGEND! Lightning-fast reflexes.',
        2: '🔥 Solid performance! Almost podium level.',
        1: '⚡ Keep practicing. Speed comes with focus.',
        0: '🛑 Too many false starts. Try again!'
    };
    
    return messages[score] || messages[0];
}

/**
 * Displays the round-by-round results
 */
function displayRoundResults() {
    roundResultsList.innerHTML = '';
    
    gameState.roundResults.forEach((result) => {
        const resultItem = document.createElement('div');
        resultItem.className = `round-result-item ${result.won ? 'won' : 'lost'}`;
        
        const roundLabel = document.createElement('div');
        roundLabel.className = 'round-label';
        
        const difficulty = gameState.difficulties[result.round - 1];
        roundLabel.textContent = `Round ${result.round} (${difficulty.name})`;
        
        const roundStatus = document.createElement('div');
        
        if (result.won) {
            roundStatus.innerHTML = `
                <div class="round-status">WON ✓</div>
                <div class="reaction-time">${result.reactionTime}ms reaction time</div>
            `;
        } else {
            roundStatus.innerHTML = `
                <div class="round-status">${result.message.toUpperCase()} ✗</div>
            `;
        }
        
        resultItem.appendChild(roundLabel);
        resultItem.appendChild(roundStatus);
        roundResultsList.appendChild(resultItem);
    });
}

/**
 * Resets the game and returns to the front page
 */
function resetGame() {
    resultsScreen.classList.remove('active');
    frontPage.classList.add('active');
    
    // Reset all game state
    gameState.currentRound = 0;
    gameState.score = 0;
    gameState.roundResults = [];
    gameState.isPlaying = false;
    gameState.canTap = false;
    gameState.hasResponded = false;
    
    // Reset UI
    resetLights();
    statusMessage.textContent = '';
    statusMessage.className = 'status-message';
}

// ============================
// UTILITY FUNCTIONS
// ============================

/**
 * Activates a light by adding the 'active' class
 * @param {HTMLElement} light - The light element to activate
 */
function activateLight(light) {
    light.classList.add('active');

    // 🔊 SOUND LOGIC WITH PITCH SHIFT
    if (light === greenLight) {
        goSound.currentTime = 0;
        goSound.play();
    } else if (light === redLight) {
        beepSound.playbackRate = beepPitch.red;
        beepSound.currentTime = 0;
        beepSound.play();
    } else if (light === orangeLight) {
        beepSound.playbackRate = beepPitch.orange;
        beepSound.currentTime = 0;
        beepSound.play();
    } else if (light === yellowLight) {
        beepSound.playbackRate = beepPitch.yellow;
        beepSound.currentTime = 0;
        beepSound.play();
    }
}


/**
 * Deactivates a light by removing the 'active' class
 * @param {HTMLElement} light - The light element to deactivate
 */
function deactivateLight(light) {
    light.classList.remove('active');
}

/**
 * Resets all lights to their inactive state
 */
function resetLights() {
    deactivateLight(redLight);
    deactivateLight(yellowLight);
    deactivateLight(orangeLight);
    deactivateLight(greenLight);
}

/**
 * Generates a random delay between min and max milliseconds
 * @param {number} min - Minimum delay in milliseconds
 * @param {number} max - Maximum delay in milliseconds
 * @returns {number} Random delay value
 */
function getRandomDelay(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

// ============================
// INITIALIZATION
// ============================

// Ensure the front page is shown on load
window.addEventListener('load', () => {
    frontPage.classList.add('active');
    gameScreen.classList.remove('active');
    resultsScreen.classList.remove('active');
});
