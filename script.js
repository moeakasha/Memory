// ==================== //
// GAME STATE
// ==================== //

const gameState = {
    currentScreen: 'lobby',
    roomCode: null,
    playerId: null,
    playerName: null,
    isHost: false,
    players: {},
    cards: [],
    flippedCards: [],
    matchedPairs: 0,
    startTime: null,
    timerInterval: null,
    soundEnabled: true,
    musicEnabled: false,
    gameStarted: false,
    realtimeChannel: null,
    isProcessingMatch: false
};

// Card emojis
const cardEmojis = ['👽', '🤖', '🤡', '🎃', '👹', '👻'];

// ==================== //
// INITIALIZATION
// ==================== //

document.addEventListener('DOMContentLoaded', () => {
    generatePlayerId();
    setupEventListeners();
    showScreen('lobby');
});

function generatePlayerId() {
    gameState.playerId = 'player_' + Math.random().toString(36).substr(2, 9);
    gameState.playerName = 'Player ' + Math.floor(Math.random() * 1000);
}

function setupEventListeners() {
    // Lobby
    document.getElementById('createRoomBtn').addEventListener('click', createRoom);
    document.getElementById('joinRoomBtn').addEventListener('click', joinRoom);
    document.getElementById('roomCodeInput').addEventListener('input', (e) => {
        e.target.value = e.target.value.toUpperCase();
    });

    // Waiting room
    document.getElementById('copyCodeBtn').addEventListener('click', copyRoomCode);
    document.getElementById('startGameBtn').addEventListener('click', startGame);
    document.getElementById('leaveRoomBtn').addEventListener('click', leaveRoom);

    // Game
    document.getElementById('soundBtn').addEventListener('click', toggleSound);
    document.getElementById('musicBtn').addEventListener('click', toggleMusic);
    document.getElementById('exitGameBtn').addEventListener('click', exitGame);
    document.getElementById('playAgainBtn').addEventListener('click', backToLobby);

    // Initialize sound button as active
    document.getElementById('soundBtn').classList.add('active');
}

// ==================== //
// SCREEN MANAGEMENT
// ==================== //

function showScreen(screen) {
    document.getElementById('lobbyScreen').style.display = 'none';
    document.getElementById('waitingRoom').style.display = 'none';
    document.getElementById('gameScreen').style.display = 'none';

    if (screen === 'lobby') {
        document.getElementById('lobbyScreen').style.display = 'flex';
    } else if (screen === 'waiting') {
        document.getElementById('waitingRoom').style.display = 'flex';
    } else if (screen === 'game') {
        document.getElementById('gameScreen').style.display = 'flex';
    }

    gameState.currentScreen = screen;
}

// ==================== //
// ROOM MANAGEMENT
// ==================== //

async function createRoom() {
    const roomCode = generateRoomCode();
    gameState.roomCode = roomCode;
    gameState.isHost = true;

    try {
        // Create room in Supabase
        const { error } = await supabase
            .from('game_rooms')
            .insert({
                room_code: roomCode,
                host_id: gameState.playerId,
                players: { [gameState.playerId]: { name: gameState.playerName, score: 0 } },
                game_state: 'waiting',
                created_at: new Date().toISOString()
            });

        if (error) throw error;

        // Join the room
        await joinRoomChannel(roomCode);
        showScreen('waiting');
        updateWaitingRoom();
        document.getElementById('startGameBtn').style.display = 'block';
    } catch (error) {
        console.error('Error creating room:', error);
        alert('Failed to create room. Please try again.');
    }
}

async function joinRoom() {
    const roomCode = document.getElementById('roomCodeInput').value.trim().toUpperCase();

    if (!roomCode || roomCode.length !== 6) {
        alert('Please enter a valid 6-character room code');
        return;
    }

    try {
        // Check if room exists
        const { data, error } = await supabase
            .from('game_rooms')
            .select('*')
            .eq('room_code', roomCode)
            .single();

        if (error || !data) {
            alert('Room not found. Please check the code and try again.');
            return;
        }

        if (data.game_state === 'playing') {
            alert('Game already in progress. Please wait for the next round.');
            return;
        }

        gameState.roomCode = roomCode;
        gameState.isHost = false;

        // Add player to room
        const updatedPlayers = { ...data.players, [gameState.playerId]: { name: gameState.playerName, score: 0 } };

        await supabase
            .from('game_rooms')
            .update({ players: updatedPlayers })
            .eq('room_code', roomCode);

        // Join the room channel
        await joinRoomChannel(roomCode);
        showScreen('waiting');
        updateWaitingRoom();
    } catch (error) {
        console.error('Error joining room:', error);
        alert('Failed to join room. Please try again.');
    }
}

async function joinRoomChannel(roomCode) {
    // Subscribe to room updates
    gameState.realtimeChannel = supabase
        .channel(`room:${roomCode}`)
        .on('postgres_changes',
            { event: '*', schema: 'public', table: 'game_rooms', filter: `room_code=eq.${roomCode}` },
            handleRoomUpdate
        )
        .subscribe();
}

async function handleRoomUpdate(payload) {
    const roomData = payload.new;

    if (!roomData) return;

    gameState.players = roomData.players || {};

    if (gameState.currentScreen === 'waiting') {
        updateWaitingRoom();
    }

    if (roomData.game_state === 'playing' && !gameState.gameStarted) {
        gameState.gameStarted = true;
        gameState.cards = roomData.card_order || [];
        showScreen('game');
        initializeGame();
    }

    if (roomData.game_state === 'playing' && gameState.currentScreen === 'game') {
        updateGameState(roomData);
    }

    if (roomData.game_state === 'finished') {
        showVictoryModal(roomData.players);
    }
}

function generateRoomCode() {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let code = '';
    for (let i = 0; i < 6; i++) {
        code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
}

async function copyRoomCode() {
    try {
        await navigator.clipboard.writeText(gameState.roomCode);
        const btn = document.getElementById('copyCodeBtn');
        btn.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"></polyline></svg>';
        setTimeout(() => {
            btn.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>';
        }, 2000);
    } catch (error) {
        console.error('Failed to copy:', error);
    }
}

function updateWaitingRoom() {
    document.getElementById('codeText').textContent = gameState.roomCode;
    document.getElementById('roomCodeSmall').textContent = `Room: ${gameState.roomCode}`;

    const playersList = document.getElementById('playersList');
    playersList.innerHTML = '';

    Object.entries(gameState.players).forEach(([id, player]) => {
        const playerDiv = document.createElement('div');
        playerDiv.className = 'player-item';
        playerDiv.innerHTML = `
            <span class="player-name">${player.name}</span>
            ${id === gameState.playerId ? '<span class="player-badge">You</span>' : ''}
        `;
        playersList.appendChild(playerDiv);
    });
}

async function leaveRoom() {
    if (gameState.realtimeChannel) {
        await gameState.realtimeChannel.unsubscribe();
    }

    if (gameState.isHost) {
        // Delete room if host leaves
        await supabase
            .from('game_rooms')
            .delete()
            .eq('room_code', gameState.roomCode);
    } else {
        // Remove player from room
        const { data } = await supabase
            .from('game_rooms')
            .select('players')
            .eq('room_code', gameState.roomCode)
            .single();

        if (data) {
            const updatedPlayers = { ...data.players };
            delete updatedPlayers[gameState.playerId];

            await supabase
                .from('game_rooms')
                .update({ players: updatedPlayers })
                .eq('room_code', gameState.roomCode);
        }
    }

    resetGameState();
    showScreen('lobby');
}

// ==================== //
// GAME LOGIC
// ==================== //

async function startGame() {
    if (!gameState.isHost) return;

    // Generate card order
    const cardPairs = [...cardEmojis, ...cardEmojis];
    const shuffledCards = shuffleArray(cardPairs);

    // Update room to start game
    await supabase
        .from('game_rooms')
        .update({
            game_state: 'playing',
            card_order: shuffledCards,
            matched_cards: [],
            flipped_cards: {}
        })
        .eq('room_code', gameState.roomCode);
}

function initializeGame() {
    gameState.matchedPairs = 0;
    gameState.flippedCards = [];
    gameState.startTime = Date.now();

    startTimer();
    renderCards();
    updatePlayersScore();
    updateTurnIndicator();
}

function renderCards() {
    const gameBoard = document.getElementById('gameBoard');
    gameBoard.innerHTML = '';

    gameState.cards.forEach((emoji, index) => {
        const card = createCardElement(emoji, index);
        gameBoard.appendChild(card);
    });
}

function createCardElement(emoji, index) {
    const card = document.createElement('div');
    card.className = 'card';
    card.dataset.index = index;
    card.dataset.emoji = emoji;

    card.innerHTML = `
        <div class="card-face card-back"></div>
        <div class="card-face card-front">${emoji}</div>
    `;

    card.addEventListener('click', () => handleCardClick(card, index));

    return card;
}

async function handleCardClick(card, index) {
    // Ignore if card already flipped or matched
    if (card.classList.contains('flipped') || card.classList.contains('matched')) {
        return;
    }

    // Ignore if this player already has two cards flipped
    if (gameState.flippedCards.length >= 2) {
        return;
    }

    // Ignore if currently processing a match
    if (gameState.isProcessingMatch) {
        return;
    }

    // Flip the card locally
    card.classList.add('flipped');
    gameState.flippedCards.push({ card, index, emoji: card.dataset.emoji });

    playSound('flip');

    // Update flipped cards in database
    await updateFlippedCards();

    // Check for match if two cards are flipped
    if (gameState.flippedCards.length === 2) {
        await checkForMatch();
    }
}

async function updateFlippedCards() {
    // Get current flipped cards from database
    const { data } = await supabase
        .from('game_rooms')
        .select('flipped_cards')
        .eq('room_code', gameState.roomCode)
        .single();

    const allFlipped = data?.flipped_cards || {};
    const myFlipped = gameState.flippedCards.map(f => f.index);

    // Update with this player's flipped cards
    allFlipped[gameState.playerId] = myFlipped;

    await supabase
        .from('game_rooms')
        .update({ flipped_cards: allFlipped })
        .eq('room_code', gameState.roomCode);
}

async function checkForMatch() {
    gameState.isProcessingMatch = true;
    const [first, second] = gameState.flippedCards;

    if (first.emoji === second.emoji) {
        // Match found!
        setTimeout(async () => {
            first.card.classList.add('matched');
            second.card.classList.add('matched');
            gameState.matchedPairs++;

            playSound('match');

            // Update matched cards and score in database atomically
            const { data } = await supabase
                .from('game_rooms')
                .select('matched_cards, players, flipped_cards')
                .eq('room_code', gameState.roomCode)
                .single();

            // Check if these cards are already matched (race condition)
            const alreadyMatched = data.matched_cards?.includes(first.index);
            if (!alreadyMatched) {
                const matchedCards = [...(data.matched_cards || []), first.index, second.index];
                const updatedPlayers = { ...data.players };
                updatedPlayers[gameState.playerId].score = (updatedPlayers[gameState.playerId].score || 0) + 1;

                // Clear this player's flipped cards
                const updatedFlipped = { ...data.flipped_cards };
                delete updatedFlipped[gameState.playerId];

                await supabase
                    .from('game_rooms')
                    .update({
                        matched_cards: matchedCards,
                        players: updatedPlayers,
                        flipped_cards: updatedFlipped
                    })
                    .eq('room_code', gameState.roomCode);

                // Update local player score
                gameState.players[gameState.playerId].score = updatedPlayers[gameState.playerId].score;

                // Check if game is won (all pairs matched)
                if (matchedCards.length === cardEmojis.length * 2) {
                    setTimeout(async () => {
                        await supabase
                            .from('game_rooms')
                            .update({ game_state: 'finished' })
                            .eq('room_code', gameState.roomCode);
                    }, 500);
                }
            }

            gameState.flippedCards = [];
            gameState.isProcessingMatch = false;
        }, 300);
    } else {
        // No match - flip cards back
        setTimeout(async () => {
            first.card.classList.remove('flipped');
            second.card.classList.remove('flipped');

            playSound('wrong');

            // Clear this player's flipped cards from database
            const { data } = await supabase
                .from('game_rooms')
                .select('flipped_cards')
                .eq('room_code', gameState.roomCode)
                .single();

            const updatedFlipped = { ...data.flipped_cards };
            delete updatedFlipped[gameState.playerId];

            await supabase
                .from('game_rooms')
                .update({ flipped_cards: updatedFlipped })
                .eq('room_code', gameState.roomCode);

            gameState.flippedCards = [];
            gameState.isProcessingMatch = false;
        }, 800);
    }
}

function updateGameState(roomData) {
    gameState.players = roomData.players;

    // Update matched cards
    const matchedCards = roomData.matched_cards || [];
    document.querySelectorAll('.card').forEach((card, index) => {
        if (matchedCards.includes(index)) {
            card.classList.add('matched');
        }
    });

    // Update flipped cards from all players
    const flippedCards = roomData.flipped_cards || {};
    const allFlippedIndices = Object.values(flippedCards).flat();

    document.querySelectorAll('.card').forEach((card, index) => {
        const isFlippedByAnyone = allFlippedIndices.includes(index);
        const isMatched = matchedCards.includes(index);

        if (isFlippedByAnyone && !isMatched) {
            card.classList.add('flipped');
        } else if (!isMatched) {
            card.classList.remove('flipped');
        }
    });

    updatePlayersScore();
    updateTurnIndicator();
}

function updatePlayersScore() {
    const scoresContainer = document.getElementById('playersScore');
    scoresContainer.innerHTML = '';

    Object.entries(gameState.players).forEach(([id, player]) => {
        const scoreDiv = document.createElement('div');
        scoreDiv.className = 'player-score' + (id === gameState.playerId ? ' current-player' : '');
        scoreDiv.innerHTML = `
            <span class="score-name">${player.name}</span>
            <span class="score-value">${player.score || 0}</span>
        `;
        scoresContainer.appendChild(scoreDiv);
    });
}

function updateTurnIndicator() {
    const indicator = document.getElementById('turnIndicator');
    indicator.textContent = '⚡ Race to Match! ⚡';
    indicator.className = 'turn-indicator active';
}

// ==================== //
// TIMER
// ==================== //

function startTimer() {
    gameState.timerInterval = setInterval(() => {
        const elapsed = Date.now() - gameState.startTime;
        updateTimerDisplay(elapsed);
    }, 10);
}

function updateTimerDisplay(milliseconds) {
    const totalSeconds = Math.floor(milliseconds / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    const ms = Math.floor((milliseconds % 1000) / 10);

    const timeString = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
    const msString = `.${String(ms).padStart(2, '0')}`;

    const currentTimeEl = document.getElementById('currentTime');
    currentTimeEl.innerHTML = `${timeString}<span class="milliseconds">${msString}</span>`;
}

// ==================== //
// VICTORY
// ==================== //

function showVictoryModal(players) {
    if (gameState.timerInterval) {
        clearInterval(gameState.timerInterval);
    }

    const modal = document.getElementById('victoryModal');
    const scoresContainer = document.getElementById('finalScores');

    // Sort players by score
    const sortedPlayers = Object.entries(players).sort((a, b) => (b[1].score || 0) - (a[1].score || 0));

    scoresContainer.innerHTML = '';
    sortedPlayers.forEach(([id, player], index) => {
        const scoreDiv = document.createElement('div');
        scoreDiv.className = 'final-score-item';
        scoreDiv.innerHTML = `
            <span class="rank">${index + 1}.</span>
            <span class="name">${player.name}</span>
            <span class="score">${player.score || 0} matches</span>
        `;
        scoresContainer.appendChild(scoreDiv);
    });

    const winner = sortedPlayers[0][1];
    document.getElementById('victoryMessage').textContent = `${winner.name} Wins!`;

    modal.classList.add('show');
}

// ==================== //
// UTILITIES
// ==================== //

function shuffleArray(array) {
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
}

function toggleSound() {
    gameState.soundEnabled = !gameState.soundEnabled;
    document.getElementById('soundBtn').classList.toggle('active', gameState.soundEnabled);
    playSound('flip');
}

function toggleMusic() {
    gameState.musicEnabled = !gameState.musicEnabled;
    document.getElementById('musicBtn').classList.toggle('active', gameState.musicEnabled);
    playSound('flip');
}

async function exitGame() {
    await leaveRoom();
}

async function backToLobby() {
    document.getElementById('victoryModal').classList.remove('show');
    await leaveRoom();
}

function resetGameState() {
    gameState.roomCode = null;
    gameState.isHost = false;
    gameState.players = {};
    gameState.gameStarted = false;
    gameState.matchedPairs = 0;
    gameState.flippedCards = [];

    if (gameState.timerInterval) {
        clearInterval(gameState.timerInterval);
    }
}

function playSound(type) {
    if (!gameState.soundEnabled) return;

    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);

    switch (type) {
        case 'flip':
            oscillator.frequency.value = 400;
            gainNode.gain.value = 0.1;
            oscillator.start();
            oscillator.stop(audioContext.currentTime + 0.1);
            break;
        case 'match':
            oscillator.frequency.value = 600;
            gainNode.gain.value = 0.15;
            oscillator.start();
            oscillator.stop(audioContext.currentTime + 0.2);
            break;
        case 'wrong':
            oscillator.frequency.value = 200;
            gainNode.gain.value = 0.1;
            oscillator.start();
            oscillator.stop(audioContext.currentTime + 0.15);
            break;
    }
}
