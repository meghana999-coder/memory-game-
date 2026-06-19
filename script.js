// ====== GAME CONFIGURATION ======
const API_URL = 'http://localhost:5000/api';
const emojis = ['🎮', '🚀', '💻', '🎯', '🎨', '⚡', '🔥', '🌈'];
let cards = [];
let firstCard = null;
let secondCard = null;
let lockBoard = false;
let moves = 0;
let matches = 0;
let timeoutId = null;
let gameId = null;

// ====== DOM ELEMENTS ======
const gameBoard = document.getElementById('gameBoard');
const moveCount = document.getElementById('moveCount');
const matchCount = document.getElementById('matchCount');
const bestScore = document.getElementById('bestScore');
const resetBtn = document.getElementById('resetBtn');

// ====== INITIALIZE GAME ======
async function initGame() {
    // Clear any pending timeout
    if (timeoutId) {
        clearTimeout(timeoutId);
        timeoutId = null;
    }
    
    // Get best score from backend
    await getBestScore();
    
    // Double the emojis and shuffle
    const doubled = [...emojis, ...emojis];
    cards = shuffle(doubled);
    
    firstCard = null;
    secondCard = null;
    lockBoard = false;
    moves = 0;
    matches = 0;
    
    updateStats();
    renderBoard();
    
    // Start new game in backend
    gameId = Date.now().toString();
    await saveGameState();
}

// ====== SHUFFLE FUNCTION ======
function shuffle(array) {
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
}

// ====== RENDER BOARD ======
function renderBoard() {
    gameBoard.innerHTML = '';
    cards.forEach((emoji, index) => {
        const card = document.createElement('div');
        card.className = 'card';
        card.dataset.index = index;
        card.dataset.emoji = emoji;
        card.addEventListener('click', function() {
            handleCardClick(this);
        });
        gameBoard.appendChild(card);
    });
}

// ====== HANDLE CARD CLICK ======
function handleCardClick(card) {
    if (lockBoard) return;
    if (card.classList.contains('flipped')) return;
    if (card.classList.contains('matched')) return;
    
    card.textContent = card.dataset.emoji;
    card.classList.add('flipped');
    
    if (firstCard === null) {
        firstCard = card;
        return;
    }
    
    secondCard = card;
    moves++;
    updateStats();
    
    // Save game state after each move
    saveGameState();
    
    checkMatch();
}

// ====== CHECK MATCH ======
function checkMatch() {
    const emoji1 = firstCard.dataset.emoji;
    const emoji2 = secondCard.dataset.emoji;
    
    if (emoji1 === emoji2) {
        firstCard.classList.add('matched');
        secondCard.classList.add('matched');
        matches++;
        updateStats();
        resetTurn();
        
        // Save after match
        saveGameState();
        
        if (matches === emojis.length) {
            setTimeout(function() {
                alert('🎉 You won in ' + moves + ' moves! 🎉');
                // Save final score
                saveGameState();
                getBestScore();
            }, 300);
        }
    } else {
        lockBoard = true;
        timeoutId = setTimeout(function() {
            firstCard.textContent = '';
            secondCard.textContent = '';
            firstCard.classList.remove('flipped');
            secondCard.classList.remove('flipped');
            resetTurn();
            timeoutId = null;
        }, 800);
    }
}

// ====== RESET TURN ======
function resetTurn() {
    firstCard = null;
    secondCard = null;
    lockBoard = false;
}

// ====== UPDATE STATS ======
function updateStats() {
    moveCount.textContent = moves;
    matchCount.textContent = matches;
}

// ====== API CALLS ======

// Get best score from backend
async function getBestScore() {
    try {
        const response = await fetch(API_URL + '/best-score');
        const data = await response.json();
        bestScore.textContent = data.bestScore || '--';
    } catch (error) {
        console.log('Backend not available, using local storage');
        // Fallback to localStorage
        const saved = localStorage.getItem('bestScore');
        bestScore.textContent = saved || '--';
    }
}

// Save game state to backend
async function saveGameState() {
    try {
        const response = await fetch(API_URL + '/game', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                gameId: gameId,
                moves: moves,
                matches: matches,
                completed: matches === emojis.length
            })
        });
        const data = await response.json();
        if (data.bestScore) {
            bestScore.textContent = data.bestScore;
        }
    } catch (error) {
        console.log('Could not save to backend');
        // Save to localStorage as fallback
        if (matches === emojis.length) {
            const saved = localStorage.getItem('bestScore');
            if (!saved || moves < parseInt(saved)) {
                localStorage.setItem('bestScore', moves.toString());
                bestScore.textContent = moves;
            }
        }
    }
}

// ====== RESET GAME ======
resetBtn.addEventListener('click', initGame);

// ====== START THE GAME ======
initGame();