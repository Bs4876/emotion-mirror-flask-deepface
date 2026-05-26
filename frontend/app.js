const EMOJI_MAP = {
    'ecstatic': '🎉', 'excited': '🤩', 'content': '😊', 'happy': '🙂',
    'serene': '🧘', 'neutral': '😐', 'bored': '😑', 'skeptical': '🤨',
    'furious': '😡', 'frustrated': '😤', 'angry': '😠', 'devastated': '😭',
    'pensive': '🥺', 'sad': '😢', 'shocked': '😲', 'surprise': '😮',
    'terrified': '😱', 'anxious': '😰', 'fear': '😨', 'disgusted': '🤢', 'disgust': '🤮'
};

const TRANSLATION_MAP = {
    'ecstatic': 'Ecstatic!', 'excited': 'Super Excited!', 'content': 'Content & Pleased', 'happy': 'Happy',
    'serene': 'Serene & Calm', 'neutral': 'Neutral', 'bored': 'Bored', 'skeptical': 'Skeptical',
    'furious': 'Furious!', 'frustrated': 'Frustrated', 'angry': 'Angry', 'devastated': 'Devastated',
    'pensive': 'Pensive', 'sad': 'Sad', 'shocked': 'Shocked!', 'surprise': 'Surprised',
    'terrified': 'Terrified!', 'anxious': 'Anxious', 'fear': 'Scared', 'disgusted': 'Disgusted', 'disgust': 'Disgusted'
};

const THEME_MAP = {
    'ecstatic': 'theme-excited', 'excited': 'theme-excited', 'content': 'theme-happy', 'happy': 'theme-happy',
    'serene': 'theme-serene', 'neutral': 'theme-neutral', 'bored': 'theme-neutral', 'skeptical': 'theme-neutral',
    'furious': 'theme-angry', 'frustrated': 'theme-angry', 'angry': 'theme-angry', 'devastated': 'theme-sad',
    'pensive': 'theme-sad', 'sad': 'theme-sad', 'shocked': 'theme-scared', 'surprise': 'theme-scared',
    'terrified': 'theme-scared', 'anxious': 'theme-scared', 'fear': 'theme-scared', 'disgusted': 'theme-sad', 'disgust': 'theme-sad'
};

const CREATIVE_CHALLENGES = [
    { target: 'happy', text: "🎯 Show your joy: Your code runs flawlessly on the first try!" },
    { target: 'excited', text: "🎯 Hype up: You just won a free flight to your dream destination!" },
    { target: 'skeptical', text: "🎯 Doubt it: A developer tells you they wrote 500 lines of CSS with no errors." },
    { target: 'bored', text: "🎯 Stay blank: You are sitting in a 3-hour lecture about database compliance." },
    { target: 'disgusted', text: "🎯 Gross: You opened a plastic food container left in the fridge since last year." },
    { target: 'pensive', text: "🎯 Get deep: You suddenly remember an embarrassing thing you said in 3rd grade." },
    { target: 'serene', text: "🎯 Relax: Saturday morning, a warm cup of coffee, absolute silence outside." },
    { target: 'surprise', text: "🎯 Shock: Someone popped out from behind a corner and screamed 'Boo!'" },
    { target: 'sad', text: "🎯 Sorrow: Your favorite local bakery has closed down forever." }
];

let stream = null;
let intervalId = null;
let gameTimerId = null;
let emotionChart = null;
const BACKEND_URL = 'http://127.0.0.1:5000/analyze';

let rawEmotionsHistory = []; 
const SMOOTHING_WINDOW_SIZE = 3;
let sessionData = {}; 
let gameScore = 0;
let currentChallenge = null;
let timeLeft = 15;
const maxTime = 15;

const webcam = document.getElementById('webcam');
const canvas = document.getElementById('capture-canvas');
const startBtn = document.getElementById('start-btn');
const stopBtn = document.getElementById('stop-btn');
const emojiDisplay = document.getElementById('emoji-display');
const emotionText = document.getElementById('emotion-text');

function showScreenError(message) {
    let errDiv = document.getElementById('screen-error-banner');
    if (!errDiv) {
        errDiv = document.createElement('div');
        errDiv.id = 'screen-error-banner';
        errDiv.style = "position: fixed; top: 10px; left: 50%; transform: translateX(-50%); background: #ef4444; color: white; padding: 10px 20px; border-radius: 8px; z-index: 9999; font-weight: bold; direction: ltr; box-shadow: 0 4px 6px rgba(0,0,0,0.1);";
        document.body.appendChild(errDiv);
    }
    errDiv.innerText = `⚠️ System Alert: ${message}`;
}

function clearScreenError() {
    const errDiv = document.getElementById('screen-error-banner');
    if (errDiv) errDiv.remove();
}

function playSuccessSound() {
    try {
        const ctx = new (window.AudioContext || window.webkitAudioContext)();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(523.25, ctx.currentTime);
        osc.frequency.setValueAtTime(659.25, ctx.currentTime + 0.1);
        osc.frequency.setValueAtTime(783.99, ctx.currentTime + 0.2);
        gain.gain.setValueAtTime(0.08, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.45);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.45);
    } catch (e) {}
}

function playTimeoutSound() {
    try {
        const ctx = new (window.AudioContext || window.webkitAudioContext)();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(150, ctx.currentTime);
        osc.frequency.linearRampToValueAtTime(90, ctx.currentTime + 0.3);
        gain.gain.setValueAtTime(0.08, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.3);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.3);
    } catch (e) {}
}

function initChart() {
    try {
        const canvasEl = document.getElementById('emotion-chart');
        if (!canvasEl) return;
        const ctx = canvasEl.getContext('2d');
        if (typeof Chart === 'undefined') return;
        
        emotionChart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: [],
                datasets: [{
                    label: 'Mood State',
                    data: [],
                    borderColor: '#1e3a8a',
                    backgroundColor: 'rgba(30, 58, 138, 0.1)',
                    borderWidth: 3,
                    tension: 0.4,
                    fill: true
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: { min: 0, max: 2, ticks: { callback: v => ['Negative', 'Neutral', 'Positive'][v] } }
                }
            }
        });
    } catch (err) {
        console.error("Chart initialization failed:", err);
    }
}

function resetSession() {
    if (intervalId) clearInterval(intervalId);
    if (gameTimerId) clearInterval(gameTimerId);
    
    gameScore = 0;
    currentChallenge = null;
    rawEmotionsHistory = [];
    sessionData = {};
    timeLeft = 15;

    const scoreEl = document.getElementById('game-score');
    if (scoreEl) scoreEl.innerText = `Score: 0`;
    
    const instrEl = document.getElementById('game-instruction');
    if (instrEl) instrEl.innerText = `Click "Start Camera" to begin your challenge!`;
    
    const progEl = document.getElementById('game-progress');
    if (progEl) progEl.style.width = '0%';
    
    if (emojiDisplay) emojiDisplay.innerText = '😐';
    if (emotionText) emotionText.innerText = 'Camera Standby';
    document.body.className = 'theme-neutral';

    if (emotionChart) {
        emotionChart.data.labels = [];
        emotionChart.data.datasets[0].data = [];
        emotionChart.update();
    }

    startBtn.disabled = false;
    stopBtn.disabled = true;
    clearScreenError();
}

function smoothEmotions(newRawEmotions) {
    if (!newRawEmotions || Object.keys(newRawEmotions).length === 0) return {};
    rawEmotionsHistory.push(newRawEmotions);
    if (rawEmotionsHistory.length > SMOOTHING_WINDOW_SIZE) {
        rawEmotionsHistory.shift();
    }
    const averageEmotions = {};
    const keys = Object.keys(newRawEmotions);
    keys.forEach(key => {
        let sum = 0;
        rawEmotionsHistory.forEach(frame => { sum += frame[key] || 0; });
        averageEmotions[key] = sum / rawEmotionsHistory.length;
    });
    return averageEmotions;
}

function determineRichEmotion(emotions) {
    if (!emotions || Object.keys(emotions).length === 0) return 'neutral';

    const happy = emotions.happy || 0;
    const sad = emotions.sad || 0;
    const angry = emotions.angry || 0;
    const surprise = emotions.surprise || 0;
    const fear = emotions.fear || 0;
    const neutral = emotions.neutral || 0;
    const disgust = emotions.disgust || 0;

    if (happy > 80.0) return 'ecstatic';
    if (happy > 40.0 && surprise > 15.0) return 'excited';
    if (happy > 25.0 && neutral > 25.0) return 'content';
    if (neutral > 80.0) return 'serene';
    if (neutral > 40.0 && sad > 15.0) return 'bored';
    if (neutral > 40.0 && angry > 15.0) return 'skeptical';
    if (angry > 70.0) return 'furious';
    if (angry > 25.0 && sad > 20.0) return 'frustrated';
    if (sad > 70.0) return 'devastated';
    if (sad > 30.0 && neutral > 20.0) return 'pensive';
    if (surprise > 70.0) return 'shocked';
    if (fear > 60.0) return 'terrified';
    if (fear > 25.0 && neutral > 25.0) return 'anxious';
    if (disgust > 50.0) return 'disgusted';

    try {
        return Object.keys(emotions).reduce((a, b) => (emotions[a] > emotions[b] ? a : b));
    } catch (e) {
        return 'neutral';
    }
}

async function startCamera() {
    try {
        clearScreenError();
        stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 } });
        webcam.srcObject = stream;
        startBtn.disabled = true;
        stopBtn.disabled = false;
        
        sessionData = {};
        rawEmotionsHistory = [];
        gameScore = 0;
        
        generateNextChallenge();
        startGameTimer();
        
        intervalId = setInterval(captureAndAnalyze, 800);
    } catch (err) {
        showScreenError("Failed to access camera. Please confirm device permissions.");
    }
}

function stopCamera() {
    if (stream) {
        stream.getTracks().forEach(track => track.stop());
        webcam.srcObject = null;
    }
    clearInterval(intervalId);
    clearInterval(gameTimerId);
    
    startBtn.disabled = false;
    stopBtn.disabled = true;
    
    showSummaryModal();
}

async function captureAndAnalyze() {
    if (!stream || webcam.readyState !== webcam.HAVE_ENOUGH_DATA) return;

    const ctx = canvas.getContext('2d');
    canvas.width = 320;
    canvas.height = 240;
    ctx.drawImage(webcam, 0, 0, canvas.width, canvas.height);
    const base64Image = canvas.toDataURL('image/jpeg', 0.6);

    try {
        const response = await fetch(BACKEND_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ image: base64Image })
        });

        if (!response.ok) {
            throw new Error(`Server returned code: ${response.status}`);
        }

        const result = await response.json();
        
        if (result && result.status === 'success') {
            clearScreenError();
            const smoothedRaw = smoothEmotions(result.raw_emotions);
            const richEmotion = determineRichEmotion(smoothedRaw);
            updateUI(richEmotion);
            runGameEngine(richEmotion);
        } else {
            throw new Error(result.message || "Invalid payload schema");
        }
    } catch (err) {
        console.error("Frame analysis failed:", err.message);
        showScreenError(`Analysis failure: ${err.message}`);
    }
}

function updateUI(emotion) {
    try {
        const emoji = EMOJI_MAP[emotion] || '😐';
        if (emojiDisplay) {
            emojiDisplay.innerText = emoji;
            emojiDisplay.classList.add('emoji-active');
            setTimeout(() => emojiDisplay.classList.remove('emoji-active'), 250);
        }
        
        if (emotionText) {
            emotionText.innerText = TRANSLATION_MAP[emotion] || emotion;
        }

        const themeClass = THEME_MAP[emotion] || 'theme-neutral';
        document.body.className = themeClass;

        sessionData[emotion] = (sessionData[emotion] || 0) + 1;
        
        updateChart(emotion);
    } catch (err) {
        console.error("UI update fault:", err);
    }
}

function generateNextChallenge() {
    try {
        const randomChallenge = CREATIVE_CHALLENGES[Math.floor(Math.random() * CREATIVE_CHALLENGES.length)];
        currentChallenge = randomChallenge;
        timeLeft = maxTime;
        
        const instEl = document.getElementById('game-instruction');
        if (instEl) instEl.innerText = randomChallenge.text;
        updateTimerUI();
    } catch (err) {
        console.error("Challenge generation error:", err);
    }
}

function startGameTimer() {
    if (gameTimerId) clearInterval(gameTimerId);
    
    gameTimerId = setInterval(() => {
        timeLeft -= 0.1;
        
        if (timeLeft <= 0) {
            timeLeft = 0;
            updateTimerUI();
            
            playTimeoutSound();
            const instEl = document.getElementById('game-instruction');
            if (instEl) instEl.innerText = "⏱️ Time's up! Initializing new task...";
            
            clearInterval(gameTimerId);
            setTimeout(() => {
                generateNextChallenge();
                startGameTimer();
            }, 1500);
        } else {
            updateTimerUI();
        }
    }, 100);
}

function updateTimerUI() {
    const progressBar = document.getElementById('game-progress');
    if (!progressBar) return;
    
    const percentage = (timeLeft / maxTime) * 100;
    progressBar.style.width = `${percentage}%`;

    if (percentage > 50) {
        progressBar.style.backgroundColor = '#10b981';
    } else if (percentage > 20) {
        progressBar.style.backgroundColor = '#f59e0b';
    } else {
        progressBar.style.backgroundColor = '#ef4444';
    }
}

function runGameEngine(currentEmotion) {
    if (!currentChallenge) return;

    const target = currentChallenge.target;
    const isMatch = (currentEmotion === target) ||
        (target === 'happy' && ['ecstatic', 'excited', 'content'].includes(currentEmotion)) ||
        (target === 'sad' && ['devastated', 'pensive'].includes(currentEmotion)) ||
        (target === 'disgusted' && ['disgust'].includes(currentEmotion)) ||
        (target === 'surprise' && ['shocked'].includes(currentEmotion));

    if (isMatch) {
        clearInterval(gameTimerId);
        gameScore += 10;
        
        const scoreEl = document.getElementById('game-score');
        if (scoreEl) scoreEl.innerText = `Score: ${gameScore}`;
        
        const instEl = document.getElementById('game-instruction');
        if (instEl) instEl.innerText = "🎉 Match! Well done! +10 Points";
        
        playSuccessSound();
        currentChallenge = null;
        
        setTimeout(() => {
            generateNextChallenge();
            startGameTimer();
        }, 1500);
    }
}

function updateChart(emotion) {
    if (!emotionChart) return;
    try {
        const now = new Date();
        const timeLabel = `${now.getHours()}:${now.getMinutes()}:${now.getSeconds()}`;
        let val = 1;
        if (['ecstatic', 'excited', 'content', 'happy', 'serene'].includes(emotion)) val = 2;
        if (['furious', 'frustrated', 'angry', 'devastated', 'sad', 'terrified', 'fear', 'disgusted'].includes(emotion)) val = 0;

        if (emotionChart.data.labels.length > 8) {
            emotionChart.data.labels.shift();
            emotionChart.data.datasets[0].data.shift();
        }
        emotionChart.data.labels.push(timeLabel);
        emotionChart.data.datasets[0].data.push(val);
        emotionChart.update();
    } catch (err) {
        console.error("Chart updating error:", err);
    }
}

function showSummaryModal() {
    try {
        const modal = document.getElementById('summary-modal');
        if (!modal) return;
        
        const statsList = document.getElementById('summary-stats-list');
        if (!statsList) return;
        
        statsList.innerHTML = '';

        const totalFrames = Object.values(sessionData).reduce((a, b) => a + b, 0);
        if (totalFrames === 0) {
            alert("No sufficient analytics data collected yet.");
            resetSession();
            return;
        }

        const dominantEmotion = Object.keys(sessionData).reduce((a, b) => sessionData[a] > sessionData[b] ? a : b);

        let archTitle = "The Balanced Mind";
        let archDesc = "You maintained a consistent, logical, and serene demeanor across the entire session.";
        let archEmoji = "😐";

        if (['happy', 'content', 'ecstatic', 'excited'].includes(dominantEmotion)) {
            archTitle = "The Eternal Optimist";
            archDesc = "Your positive energy shines bright! You maintained an optimistic attitude throughout.";
            archEmoji = "🌟";
        } else if (['serene'].includes(dominantEmotion)) {
            archTitle = "The Zen Master";
            archDesc = "Inner peace is your superpower. Excellent composure and stress resistance.";
            archEmoji = "🧘";
        } else if (['skeptical', 'bored'].includes(dominantEmotion)) {
            archTitle = "The Analytical Thinker";
            archDesc = "You don't buy arguments easily. A sharp, questioning gaze.";
            archEmoji = "🤨";
        } else if (['sad', 'pensive', 'devastated'].includes(dominantEmotion)) {
            archTitle = "The Sensitive Soul";
            archDesc = "Highly in touch with deeper emotions. Great empathy levels.";
            archEmoji = "🥺";
        }

        const titleEl = document.getElementById('summary-title');
        if (titleEl) titleEl.innerText = archTitle;
        
        const descEl = document.getElementById('summary-description');
        if (descEl) descEl.innerText = archDesc;
        
        const emojiEl = document.getElementById('summary-archetype-emoji');
        if (emojiEl) emojiEl.innerText = archEmoji;

        Object.keys(sessionData).forEach(emotion => {
            const percent = Math.round((sessionData[emotion] / totalFrames) * 100);
            const row = document.createElement('div');
            row.className = 'stat-row';
            row.innerHTML = `<span>${EMOJI_MAP[emotion]} ${TRANSLATION_MAP[emotion]}</span> <strong>${percent}%</strong>`;
            statsList.appendChild(row);
        });

        modal.style.display = 'flex';
    } catch (err) {
        console.error("Summary execution failed:", err);
    }
}

async function exportSessionToPDF() {
    try {
        const { jsPDF } = window.jspdf;
        const doc = new jsPDF({
            orientation: 'p',
            unit: 'mm',
            format: 'a4'
        });

        doc.setFont("Helvetica", "bold");
        doc.setFontSize(22);
        doc.setTextColor(30, 58, 138); 
        doc.text("AI Emotion Mirror - Performance Report", 20, 25);
        
        doc.setLineWidth(0.5);
        doc.setDrawColor(30, 58, 138);
        doc.line(20, 29, 190, 29);

        doc.setFont("Helvetica", "normal");
        doc.setFontSize(12);
        doc.setTextColor(75, 85, 99);
        doc.text(`Date Generated: ${new Date().toLocaleDateString()}`, 20, 38);
        doc.text(`Session Score: ${gameScore} points`, 20, 45);

        doc.setFont("Helvetica", "bold");
        doc.setFontSize(16);
        doc.setTextColor(30, 58, 138);
        doc.text("Emotion Breakdown Table", 20, 60);

        let yPosition = 70;
        const totalFrames = Object.values(sessionData).reduce((a, b) => a + b, 0);

        if (totalFrames > 0) {
            doc.setFont("Helvetica", "bold");
            doc.setFontSize(12);
            doc.setTextColor(31, 41, 55);
            doc.text("Emotion", 25, yPosition);
            doc.text("Percentage Share", 100, yPosition);
            
            doc.line(20, yPosition + 2, 190, yPosition + 2);
            yPosition += 10;

            doc.setFont("Helvetica", "normal");
            Object.keys(sessionData).forEach(emotion => {
                const percent = Math.round((sessionData[emotion] / totalFrames) * 100);
                doc.text(emotion.toUpperCase(), 25, yPosition);
                doc.text(`${percent}%`, 100, yPosition);
                yPosition += 8;
            });
        } else {
            doc.text("No session statistics collected.", 25, yPosition);
        }

        doc.save("Emotion_Mirror_Report.pdf");
    } catch (e) {
        alert("An error occurred during PDF compiling.");
    }
}

const downloadBtn = document.getElementById('download-pdf-btn');
if (downloadBtn) {
    downloadBtn.addEventListener('click', exportSessionToPDF);
}

const closeBtn = document.getElementById('close-modal-btn');
if (closeBtn) {
    closeBtn.addEventListener('click', () => {
        const modal = document.getElementById('summary-modal');
        if (modal) modal.style.display = 'none';
        resetSession();
    });
}

if (startBtn) startBtn.addEventListener('click', startCamera);
if (stopBtn) stopBtn.addEventListener('click', stopCamera);
window.addEventListener('DOMContentLoaded', initChart);