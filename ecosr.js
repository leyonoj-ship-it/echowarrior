// Initialize Lucide Icons
lucide.createIcons();

// Initial Data Structure
const APP_STATE = {
    totalPoints: parseInt(localStorage.getItem('greenify_points') || '250'),
    dailyPoints: parseInt(localStorage.getItem('greenify_daily_points') || '0'),
    lastActiveDate: localStorage.getItem('greenify_last_date') || new Date().toDateString(),
    history: JSON.parse(localStorage.getItem('greenify_history') || '[]'),
};

const DAILY_LIMIT = 100;

const TASKS = [
    { id: 't1', title: 'Plant a Tree', description: 'Plant a sapling in your local area to help combat deforestation.', points: 50, image: 'assets/tree.png' },
    { id: 't2', title: 'Beach/Park Cleanup', description: 'Collect at least a full bag of recyclable trash from a natural space.', points: 40, image: 'assets/cleanup.png' },
    { id: 't3', title: 'Vegan Meal Day', description: 'Eat plant-based meals for an entire day to reduce carbon footprint.', points: 30, image: null }, // Fallback to icons/UI if no img
    { id: 't4', title: 'Bike to Work/School', description: 'Skip the car and commute via bicycle or foot today.', points: 20, image: null },
];

const REWARDS = [
    { id: 'r1', title: 'Eco-Hero Badge Profile', cost: 100 },
    { id: 'r2', title: 'Reusable Water Bottle (Coupon)', cost: 500 },
    { id: 'r3', title: 'Tree Planting Certificate', cost: 1000 },
    { id: 'r4', title: '$10 Donation to WWF', cost: 2000 }
];

const QUIZ_QUESTIONS = [
    { q: "What percentage of the Earth's surface is covered by water?", options: ["50%", "65%", "71%", "85%"], ans: 2 },
    { q: "Which of the following is an inexhaustible energy resource?", options: ["Coal", "Sunlight", "Natural Gas", "Uranium"], ans: 1 },
    { q: "The ozone layer protects us from?", options: ["Infrared rays", "Ultraviolet rays", "Radio waves", "Microwaves"], ans: 1 },
];

let currentQuizIndex = 0;

// On Load Initialization
document.addEventListener('DOMContentLoaded', () => {
    checkDailyReset();
    updateUIStats();
    renderTasks();
    renderRewards();
    renderHistory();
    renderCalendar();
    renderLeaderboard();
    renderBadges();

    // Navigation
    document.querySelectorAll('.nav-links li').forEach(link => {
        link.addEventListener('click', (e) => {
            document.querySelectorAll('.nav-links li').forEach(l => l.classList.remove('active'));
            e.currentTarget.classList.add('active');
            const target = e.currentTarget.getAttribute('data-target');

            document.querySelectorAll('.page').forEach(page => {
                page.classList.remove('active');
            });
            document.getElementById(target).classList.add('active');
            document.querySelector('.topbar h2').innerText = e.currentTarget.innerText.trim();
        });
    });

    // Modal handlers
    document.getElementById('close-modal').onclick = closeModal;
    document.getElementById('cancel-proof').onclick = closeModal;
    document.getElementById('upload-area').onclick = () => document.getElementById('proof-file').click();
    document.getElementById('proof-file').onchange = handleFileUpload;
    document.getElementById('submit-proof-btn').onclick = submitProof;

    // Quiz Handlers
    document.getElementById('start-quiz-btn').onclick = startQuiz;

    // Form Handlers
    document.getElementById('task-request-form').onsubmit = handleRequestSubmit;
});

// Logic Methods
function checkDailyReset() {
    const today = new Date().toDateString();
    if (APP_STATE.lastActiveDate !== today) {
        APP_STATE.dailyPoints = 0;
        APP_STATE.lastActiveDate = today;
        saveState();
    }
}

function saveState() {
    localStorage.setItem('greenify_points', APP_STATE.totalPoints);
    localStorage.setItem('greenify_daily_points', APP_STATE.dailyPoints);
    localStorage.setItem('greenify_last_date', APP_STATE.lastActiveDate);
    localStorage.setItem('greenify_history', JSON.stringify(APP_STATE.history));
    updateUIStats();
}

function updateUIStats() {
    document.getElementById('total-points').innerText = APP_STATE.totalPoints;
    document.getElementById('rewards-balance').innerText = `${APP_STATE.totalPoints} Points`;
    document.getElementById('daily-points').innerText = APP_STATE.dailyPoints;

    const percentage = Math.min((APP_STATE.dailyPoints / DAILY_LIMIT) * 100, 100);
    document.getElementById('daily-progress').style.width = `${percentage}%`;

    // Calculate Level (1 level per 100 pts)
    document.getElementById('user-level').innerText = Math.floor(APP_STATE.totalPoints / 100) + 1;
}

function addPoints(amount, reason) {
    if (APP_STATE.dailyPoints >= DAILY_LIMIT) {
        showToast('Daily point limit reached (100 pts). Great job today!', 'warning');
        return false;
    }

    const availableToAdd = Math.min(amount, DAILY_LIMIT - APP_STATE.dailyPoints);

    APP_STATE.totalPoints += availableToAdd;
    APP_STATE.dailyPoints += availableToAdd;

    addHistory(reason, availableToAdd);
    saveState();

    showToast(`Earned ${availableToAdd} points for: ${reason}`);
    if (availableToAdd < amount) {
        showToast(`Reached daily limit. Only ${availableToAdd} points were awarded.`, 'warning');
    }
    return true;
}

function addHistory(title, change) {
    APP_STATE.history.unshift({
        title,
        change,
        date: new Date().toLocaleDateString() + ' ' + new Date().toLocaleTimeString()
    });
    if (APP_STATE.history.length > 20) APP_STATE.history.pop();
    renderHistory();
}

// Render UI Components
function renderTasks() {
    const grid = document.getElementById('tasks-grid');
    grid.innerHTML = '';

    TASKS.forEach(t => {
        const card = document.createElement('div');
        card.className = 'task-card';

        // We use generated images for exactly two tasks. Otherwise, render a nice pattern or lucide icon.
        let imgHTML = '';
        if (t.image) {
            imgHTML = `<div class="task-img-wrapper"><img src="${t.image}" alt="${t.title}" onerror="this.src='https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?w=500&q=80'"></div>`;
        } else {
            imgHTML = `<div class="task-img-wrapper" style="background:var(--surface-2); display:flex; align-items:center; justify-content:center; color:var(--text-secondary)"><i data-lucide="leaf" style="width:48px;height:48px;"></i></div>`;
        }

        card.innerHTML = `
      ${imgHTML}
      <div class="task-content">
        <div class="task-header">
           <h4 style="margin:0">${t.title}</h4>
           <div class="task-points">+${t.points} pts</div>
        </div>
        <p style="font-size:0.9rem">${t.description}</p>
        <button class="btn btn-primary" onclick="openProofModal('${t.id}')">Submit Proof</button>
      </div>
    `;
        grid.appendChild(card);
    });

    lucide.createIcons();
}

function renderRewards() {
    const grid = document.getElementById('rewards-grid');
    grid.innerHTML = '';

    REWARDS.forEach(r => {
        const card = document.createElement('div');
        card.className = 'task-card';
        const canAfford = APP_STATE.totalPoints >= r.cost;

        card.innerHTML = `
      <div class="task-content" style="text-align:center; padding: 2rem 1rem;">
        <i data-lucide="gift" style="width:40px;height:40px; margin:0 auto 1rem; color:var(--accent-color);"></i>
        <h4>${r.title}</h4>
        <p style="color:var(--text-secondary); margin-bottom:1.5rem; font-weight:bold;">${r.cost} Points</p>
        <button class="btn btn-primary" style="width:100%" ${canAfford ? '' : 'disabled'} onclick="redeemReward('${r.id}')">
          ${canAfford ? 'Redeem' : 'Not enough points'}
        </button>
      </div>
    `;
        grid.appendChild(card);
    });
    lucide.createIcons();
}

function renderHistory() {
    const container = document.getElementById('history-timeline');
    container.innerHTML = '';

    if (APP_STATE.history.length === 0) {
        container.innerHTML = '<p>No activities yet. Start completing tasks!</p>';
        return;
    }

    APP_STATE.history.forEach(item => {
        const el = document.createElement('div');
        el.className = 'timeline-item';
        el.innerHTML = `
      <p class="t-date">${item.date}</p>
      <h4 class="t-title">${item.title}</h4>
      <div class="t-points">${item.change > 0 ? '+' : ''}${item.change} pts</div>
    `;
        container.appendChild(el);
    });
}

function renderLeaderboard() {
    const list = document.getElementById('leaderboard-list');
    // Mock data combined with current user
    const users = [
        { name: "EcoMaster", pts: 4200 },
        { name: "GreenThumb99", pts: 3850 },
        { name: "PlanetSaver", pts: 2100 },
        { name: "Eco Warrior (You)", pts: APP_STATE.totalPoints },
        { name: "OceanLover", pts: 150 },
    ].sort((a, b) => b.pts - a.pts);

    list.innerHTML = users.map((u, i) => `
    <div class="table-row">
       <span class="rank-${i + 1}">${i + 1}</span>
       <span>${u.name}</span>
       <span style="font-weight:bold">${u.pts}</span>
    </div>
  `).join('');
}

function renderCalendar() {
    const cal = document.getElementById('calendar-list');
    const dates = [
        { date: "Apr 22", event: "Earth Day - Double Points on all actions!" },
        { date: "Jun 05", event: "World Environment Day Challenge" },
        { date: "Sep 18", event: "World Cleanup Day - Community Event" },
    ];

    cal.innerHTML = dates.map(d => `
    <div class="calendar-item">
      <div class="cal-date">${d.date}</div>
      <div>
         <h4 style="margin:0">${d.event}</h4>
      </div>
    </div>
  `).join('');
}

function renderBadges() {
    const container = document.getElementById('badges-list');
    const level = Math.floor(APP_STATE.totalPoints / 100) + 1;

    let html = `
    <div class="badge">
       <div class="badge-icon"><i data-lucide="leaf"></i></div>
       <span>Newcomer</span>
    </div>
  `;

    if (APP_STATE.totalPoints >= 100) {
        html += `
      <div class="badge">
         <div class="badge-icon"><i data-lucide="award"></i></div>
         <span>Level ${level}</span>
      </div>
    `;
    }
    if (APP_STATE.history.some(h => h.title.includes('Plant'))) {
        html += `
      <div class="badge">
         <div class="badge-icon"><i data-lucide="tree-pine"></i></div>
         <span>Tree Planter</span>
      </div>
    `;
    }
    container.innerHTML = html;
    lucide.createIcons();
}

// Actions
function redeemReward(id) {
    const rew = REWARDS.find(r => r.id === id);
    if (APP_STATE.totalPoints >= rew.cost) {
        APP_STATE.totalPoints -= rew.cost;
        addHistory(`Redeemed ${rew.title}`, -rew.cost);
        saveState();
        renderRewards();
        showToast(`Successfully redeemed ${rew.title}!`);
    }
}

let activeTaskId = null;

function openProofModal(taskId) {
    activeTaskId = taskId;
    const t = TASKS.find(x => x.id === taskId);
    document.getElementById('modal-title').innerText = `Submit Proof: ${t.title}`;
    document.getElementById('modal-task-name').innerText = t.title;
    document.getElementById('preview-img').src = '';
    document.getElementById('upload-preview').style.display = 'none';
    document.getElementById('submit-proof-btn').disabled = true;
    document.getElementById('proof-modal').classList.add('active');
}

function closeModal() {
    document.getElementById('proof-modal').classList.remove('active');
    activeTaskId = null;
}

function handleFileUpload(e) {
    const file = e.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = function (evt) {
            document.getElementById('preview-img').src = evt.target.result;
            document.getElementById('upload-preview').style.display = 'block';
            document.getElementById('submit-proof-btn').disabled = false;
        };
        reader.readAsDataURL(file);
    }
}

function submitProof() {
    const btn = document.getElementById('submit-proof-btn');
    btn.innerHTML = 'Submitting...';

    setTimeout(() => {
        const t = TASKS.find(x => x.id === activeTaskId);
        const success = addPoints(t.points, t.title);
        if (success || APP_STATE.dailyPoints >= DAILY_LIMIT) {
            closeModal();
            renderBadges();
            renderLeaderboard();
        }
        btn.innerHTML = 'Submit & Earn Points';
    }, 1000);
}

// Quiz Logic
function startQuiz() {
    document.getElementById('quiz-intro').style.display = 'none';
    document.getElementById('quiz-area').style.display = 'block';
    currentQuizIndex = 0;
    loadQuestion();
}

function loadQuestion() {
    const q = QUIZ_QUESTIONS[currentQuizIndex];
    document.getElementById('question-text').innerText = `Q${currentQuizIndex + 1}/3: ${q.q}`;
    const optionsDiv = document.getElementById('quiz-options');
    optionsDiv.innerHTML = '';
    document.getElementById('quiz-feedback').innerHTML = '';

    q.options.forEach((opt, idx) => {
        const btn = document.createElement('div');
        btn.className = 'option-btn';
        btn.innerText = opt;
        btn.onclick = () => selectOption(btn, idx, q.ans);
        optionsDiv.appendChild(btn);
    });
}

function selectOption(btn, selectedIdx, correctIdx) {
    const options = document.querySelectorAll('.option-btn');
    options.forEach(o => o.style.pointerEvents = 'none'); // disable all

    if (selectedIdx === correctIdx) {
        btn.classList.add('correct');
        document.getElementById('quiz-feedback').innerHTML = '<span style="color:var(--accent-color)">Correct! +15 Points</span>';
        addPoints(15, 'Quiz Correct Answer');
    } else {
        btn.classList.add('wrong');
        options[correctIdx].classList.add('correct');
        document.getElementById('quiz-feedback').innerHTML = '<span style="color:#f85149">Incorrect!</span>';
    }

    setTimeout(() => {
        currentQuizIndex++;
        if (currentQuizIndex < QUIZ_QUESTIONS.length) {
            loadQuestion();
        } else {
            document.getElementById('quiz-area').innerHTML = `<h4>Quiz Complete!</h4><p>You have finished the ecosystem quiz for today.</p>`;
            renderLeaderboard();
        }
    }, 1500);
}

// Request Form
function handleRequestSubmit(e) {
    e.preventDefault();
    const form = e.target;
    const btn = form.querySelector('button');
    btn.innerText = 'Submitting...';

    setTimeout(() => {
        form.style.display = 'none';
        document.getElementById('request-success').style.display = 'block';
    }, 800);
}

// Toast System
function showToast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = 'toast';
    if (type === 'warning') toast.style.borderLeftColor = '#f1c40f';
    toast.innerText = message;

    container.appendChild(toast);
    setTimeout(() => {
        toast.style.opacity = '0';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}
