// Canvas setup
const railwayCanvas = document.getElementById('railwayCanvas');
const ctx = railwayCanvas.getContext('2d');

// Set canvas sizes
function resizeCanvas() {
    railwayCanvas.width = railwayCanvas.offsetWidth;
    railwayCanvas.height = railwayCanvas.offsetHeight;
}

window.addEventListener('resize', resizeCanvas);
resizeCanvas();



// Track and junction definitions
const tracks = [
    { id: 1, start: { x: 100, y: 100 }, end: { x: 300, y: 100 }, occupied: false },
    { id: 2, start: { x: 300, y: 100 }, end: { x: 500, y: 100 }, occupied: false },
    { id: 3, start: { x: 300, y: 100 }, end: { x: 300, y: 300 }, occupied: false },
    { id: 4, start: { x: 300, y: 300 }, end: { x: 500, y: 300 }, occupied: false },
    { id: 5, start: { x: 100, y: 300 }, end: { x: 300, y: 300 }, occupied: false },
    { id: 6, start: { x: 500, y: 100 }, end: { x: 700, y: 100 }, occupied: false },
    { id: 7, start: { x: 500, y: 300 }, end: { x: 700, y: 300 }, occupied: false },
    { id: 8, start: { x: 500, y: 100 }, end: { x: 500, y: 300 }, occupied: false }
];

const junctions = [
    { x: 300, y: 100, tracks: [1, 2, 3] },
    { x: 300, y: 300, tracks: [3, 4, 5] },
    { x: 500, y: 100, tracks: [2, 6, 8] },
    { x: 500, y: 300, tracks: [4, 7, 8] }
];

// Train definitions
const trains = [
    {
        id: 1,
        name: "Train A",
        x: 100,
        y: 100,
        color: '#e74c3c',
        currentTrack: 1,
        nextTrack: 2,
        speed: 0.5,
        progress: 0,
        waiting: false,
        path: [1, 2, 8, 7]
    },
    {
        id: 2,
        name: "Train B",
        x: 100,
        y: 300,
        color: '#2ecc71',
        currentTrack: 5,
        nextTrack: 3,
        speed: 0.5,
        progress: 0,
        waiting: false,
        path: [5, 3, 2, 6]
    },
    {
        id: 3,
        name: "Train C",
        x: 700,
        y: 100,
        color: '#3498db',
        currentTrack: 6,
        nextTrack: 8,
        speed: 0.4,
        progress: 0,
        waiting: false,
        path: [6, 8, 4, 5]
    },
    {
        id: 4,
        name: "Train D",
        x: 700,
        y: 300,
        color: '#9b59b6',
        currentTrack: 7,
        nextTrack: 8,
        speed: 0.6,
        progress: 0,
        waiting: false,
        path: [7, 8, 2, 1]
    }
];

// Simulation state
let isSimulationRunning = false;
let deadlockDetected = false;
let preventionInProgress = false;

// Get DOM elements
const startButton = document.getElementById('startSimulation');
const pauseButton = document.getElementById('pauseSimulation');
const resetButton = document.getElementById('resetSimulation');
const preventDeadlockBtn = document.getElementById('preventDeadlock');

// Drawing functions
function drawTrack(track) {
    ctx.beginPath();
    ctx.moveTo(track.start.x, track.start.y);
    ctx.lineTo(track.end.x, track.end.y);
    ctx.strokeStyle = track.occupied ? '#e74c3c' : '#95a5a6';
    ctx.lineWidth = 6;
    ctx.stroke();

    // Draw track label
    const midX = (track.start.x + track.end.x) / 2;
    const midY = (track.start.y + track.end.y) / 2;
    ctx.fillStyle = '#333333';
    ctx.font = '12px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`Track ${track.id}`, midX, midY - 15);
}

function drawJunction(junction) {
    ctx.beginPath();
    ctx.arc(junction.x, junction.y, 8, 0, Math.PI * 2);
    ctx.fillStyle = '#f1c40f';
    ctx.fill();
}

function drawTrain(train) {
    ctx.beginPath();
    ctx.arc(train.x, train.y, 12, 0, Math.PI * 2);
    ctx.fillStyle = train.waiting ? '#e74c3c' : train.color;
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Draw train name
    ctx.fillStyle = '#333333';
    ctx.font = 'bold 12px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(train.name, train.x, train.y + 25);

    if (train.waiting) {
        ctx.fillStyle = '#e74c3c';
        ctx.font = '10px Arial';
        ctx.fillText('WAITING', train.x, train.y + 40);
    }
}

function drawRailwayNetwork() {
    ctx.clearRect(0, 0, railwayCanvas.width, railwayCanvas.height);
    tracks.forEach(drawTrack);
    junctions.forEach(drawJunction);
    trains.forEach(drawTrain);

    if (deadlockDetected) {
        ctx.fillStyle = '#e74c3c';
        ctx.font = 'bold 24px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('⚠️ DEADLOCK DETECTED', railwayCanvas.width / 2, 30);
    }
}

// Train movement and deadlock detection
function updateTrainPosition(train, currentTrack, progress) {
    const startX = currentTrack.start.x;
    const startY = currentTrack.start.y;
    const endX = currentTrack.end.x;
    const endY = currentTrack.end.y;

    train.x = startX + (endX - startX) * (progress / 100);
    train.y = startY + (endY - startY) * (progress / 100);
}


function updateTrains() {
    if (preventionInProgress) return;

    trains.forEach(train => {
        if (!train.waiting && train.currentTrack) {
            const currentTrack = tracks.find(t => t.id === train.currentTrack);
            train.progress += train.speed;

            if (train.progress >= 100) {
                // Reached end of current track
                train.progress = 0;

                if (train.nextTrack) {
                    const nextTrack = tracks.find(t => t.id === train.nextTrack);
                    if (!nextTrack.occupied) {
                        // Move to next track
                        currentTrack.occupied = false;
                        nextTrack.occupied = true;
                        train.currentTrack = train.nextTrack;

                        // Update next track from path
                        const currentPathIndex = train.path.indexOf(train.currentTrack);
                        train.nextTrack = train.path[currentPathIndex + 1] || null;
                    } else {
                        train.waiting = true;
                    }
                } else {
                    currentTrack.occupied = false;
                    train.currentTrack = null;
                }
            }

            if (currentTrack) {
                updateTrainPosition(train, currentTrack, train.progress);
            }
        }
    });

    checkForDeadlock();
}

function checkForDeadlock() {
    deadlockDetected = !isSafeState();
    preventDeadlockBtn.disabled = !deadlockDetected;

    if (deadlockDetected) {
        updatePreventionStatus("⚠️ Deadlock detected! Click 'Prevent Deadlock' to resolve.");
    } else {
        updatePreventionStatus("No deadlock detected");
        clearPreventionSteps();
    }
}

// Prevention panel updates
function updatePreventionStatus(message) {
    const statusElement = document.getElementById('preventionStatus');
    if (statusElement) {
        statusElement.textContent = message;
    }
}

function clearPreventionSteps() {
    const stepsElement = document.getElementById('preventionSteps');
    if (stepsElement) {
        stepsElement.innerHTML = '';
    }
    document.getElementById('preventionActions').classList.add('hidden');
}

function addPreventionStep(step) {
    const stepsElement = document.getElementById('preventionSteps');
    const li = document.createElement('li');
    li.textContent = step;
    stepsElement.appendChild(li);
    return li;
}

// Banker's Algorithm
function isSafeState() {
    const available = new Array(tracks.length).fill(true);
    const allocated = trains.map(train => train.currentTrack);
    const needed = trains.map(train => train.nextTrack);

    allocated.forEach(trackId => {
        if (trackId) available[trackId - 1] = false;
    });

    const finish = new Array(trains.length).fill(false);
    const safeSequence = [];

    let found;
    do {
        found = false;
        for (let i = 0; i < trains.length; i++) {
            if (!finish[i] && (needed[i] === null || available[needed[i] - 1])) {
                finish[i] = true;
                safeSequence.push(i);
                if (allocated[i]) available[allocated[i] - 1] = true;
                found = true;
            }
        }
    } while (found && safeSequence.length < trains.length);

    return safeSequence.length === trains.length;
}

// Schedule updates
function updateSchedule() {
    const tbody = document.querySelector('#trainSchedule tbody');
    tbody.innerHTML = '';

    trains.forEach(train => {
        const row = document.createElement('tr');
        const status = train.waiting ? 
            '<span class="status-waiting">⚠️ Waiting</span>' : 
            '<span class="status-moving">🚂 Moving</span>';

        row.innerHTML = `
            <td>${train.name}</td>
            <td>Track ${train.currentTrack || 'None'}</td>
            <td>Track ${train.nextTrack || 'None'}</td>
            <td>${status}</td>
        `;
        tbody.appendChild(row);
    });
}

// Animation loop
let animationFrameId;

function animate() {
    if (isSimulationRunning) {
        updateTrains();
        drawRailwayNetwork();
        updateSchedule();
        animationFrameId = requestAnimationFrame(animate);
    }
}

// Event listeners for controls
startButton.addEventListener('click', () => {
    isSimulationRunning = true;
    startButton.disabled = true;
    pauseButton.disabled = false;
    animate();
});

pauseButton.addEventListener('click', () => {
    isSimulationRunning = false;
    startButton.disabled = false;
    pauseButton.disabled = true;
    if (animationFrameId) {
        cancelAnimationFrame(animationFrameId);
    }
});

resetButton.addEventListener('click', () => {
    isSimulationRunning = false;
    startButton.disabled = false;
    pauseButton.disabled = true;
    if (animationFrameId) {
        cancelAnimationFrame(animationFrameId);
    }

    // Reset trains to initial positions
    trains.forEach(train => {
        const startTrack = tracks.find(t => t.id === train.path[0]);
        train.x = startTrack.start.x;
        train.y = startTrack.start.y;
        train.currentTrack = train.path[0];
        train.nextTrack = train.path[1];
        train.progress = 0;
        train.waiting = false;
    });

    // Reset tracks
    tracks.forEach(track => {
        track.occupied = false;
    });

    // Reset deadlock status
    deadlockDetected = false;
    preventDeadlockBtn.disabled = true;
    updatePreventionStatus("Simulation reset");
    clearPreventionSteps();

    // Update display
    drawRailwayNetwork();
    updateSchedule();
});

preventDeadlockBtn.addEventListener('click', async () => {
    if (!deadlockDetected || preventionInProgress) return;
    
    preventionInProgress = true;
    preventDeadlockBtn.disabled = true;
    document.getElementById('preventionActions').classList.remove('hidden');
    clearPreventionSteps();
    
    const deadlockedTrains = trains.filter(train => train.waiting);
    if (deadlockedTrains.length === 0) {
        updatePreventionStatus("No deadlocked trains found.");
        preventionInProgress = false;
        preventDeadlockBtn.disabled = false;
        return;
    }

    // Sort by priority (lower ID = higher priority)
    const prioritizedTrains = [...deadlockedTrains].sort((a, b) => a.id - b.id);
    
    // Handle each deadlocked train
    for (const train of prioritizedTrains) {
        const step = addPreventionStep(`Resolving deadlock for ${train.name}`);
        step.classList.add('in-progress');
        
        // Force move the train
        train.waiting = false;
        const currentTrack = tracks.find(t => t.id === train.currentTrack);
        if (currentTrack) {
            currentTrack.occupied = false;
        }
        
        step.classList.remove('in-progress');
        step.classList.add('completed');
        await new Promise(resolve => setTimeout(resolve, 500));
    }
    
    updatePreventionStatus("Deadlock resolved!");
    preventionInProgress = false;
    preventDeadlockBtn.disabled = false;
});

// Tab switching
document.querySelectorAll('.tab-btn').forEach(button => {
    button.addEventListener('click', () => {
        document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
        document.querySelectorAll('.tab-pane').forEach(pane => pane.classList.remove('active'));
        
        button.classList.add('active');
        document.getElementById(button.dataset.tab).classList.add('active');
    });
});

// Initialize simulation
drawRailwayNetwork();
updateSchedule();

// Set initial button states
pauseButton.disabled = true;
preventDeadlockBtn.disabled = true;
startButton.disabled = false;


requestAnimationFrame(animate); 