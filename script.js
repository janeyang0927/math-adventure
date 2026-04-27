// --- DATA STORES ---
const islandData = {
    1: {
        name: '곱셈구구섬', emoji: '🏝️', color: 'orange',
        stages: [
            { name: '묶어 세기', emoji: '🍎', desc: '덧셈과 곱셈의 연결 고리를 배워요' },
            { name: '단별 집중 학습', emoji: '📚', desc: '내가 원하는 단을 골라서 마스터!' },
            { name: '암기 무한 던전', emoji: '⚔️', desc: '몬스터를 물리치며 구구단을 외워요', quest: 15 },
            { name: '시간 제한 챌린지', emoji: '⚡', desc: '보통/도전 모드를 선택해 실력을 뽐내세요!' }
        ]
    },
    2: {
        name: '나눗셈 게임섬', emoji: '🎯', color: 'green',
        stages: [
            { name: '공평한 나눔', emoji: '🍬', desc: '접시에 똑같이 나눠 담아요' },
            { name: '쏙쏙 덜어내기', emoji: '🍎', desc: '묶음으로 덜어내기 대작전!', quest: 15 },
            { name: '거울 마법', emoji: '🪞', desc: '곱셈↔나눗셈 변신 애니메이션' },
            { name: '식 변환 연습', emoji: '⚙️', desc: '나눗셈을 곱셈으로 바꿔 풀기' },
            { name: '정답 카메라', emoji: '📸', desc: '정답이 보일 때 찰칵! 촬영해요' },
            { name: '암호 탐정', emoji: '🕵️', desc: '수식을 완성해 보물을 찾아요' }
        ]
    },
    3: {
        name: '곱셈 마법섬', emoji: '✨', color: 'blue',
        stages: [
            { name: '수 모형 연구소 - 레벨 1', emoji: '🧱', desc: '(몇십) × (몇)을 배워요' },
            { name: '수 모형 연구소 - 레벨 2', emoji: '🧱', desc: '(몇십몇) × (몇) 올림 없이' },
            { name: '수 모형 연구소 - 레벨 3', emoji: '🧱', desc: '(몇십몇) × (몇) 올림 한 번' },
            { name: '수 모형 연구소 - 레벨 4', emoji: '🧱', desc: '(몇십몇) × (몇) 올림 두 번' },
            { name: '올림 주의보 1단계', emoji: '⚠️', desc: '십의 자리 올림 주의!' },
            { name: '올림 주의보 2단계', emoji: '🔥', desc: '일의 자리 올림 주의!' },
            { name: '연속 올림 마법', emoji: '🪄', desc: '고급 마법사의 영역' },
            { name: '실생활 요리사', emoji: '👨‍🍳', desc: '주방에서 쓰는 수학' }
        ]
    }
};

// --- APP STATE ---
const state = {
    currentScreen: 'home-screen',
    currentIsland: null,
    currentStage: null,
    currentProblemIdx: 0,
    totalProblems: 10,
    score: 0,
    currentProblem: null,
    rankings: JSON.parse(localStorage.getItem('math_park_rankings') || '[]'),
    
    // New States
    selectedTable: null,
    timer: null,
    timeLeft: 0,
    challengeMode: null,
    monsterHp: 100,
    combo: 0,
    isTimeChallenge: false,
    chances: 1,
    problemHistory: [] // To prevent immediate repetition
};

// --- CORE LOGIC ---
const app = {
    init() {
        lucide.createIcons();
        document.getElementById('hall-of-fame-btn').onclick = ui.showRankings;
        this.updateHomeRankings();

        // Physical Keyboard Support - Guarded for input fields
        document.addEventListener('keydown', (e) => {
            if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
            
            if (e.key >= '0' && e.key <= '9') {
                app.handleKeypad(e.key);
            } else if (e.key === 'Backspace' || e.key === 'Delete') {
                app.handleKeypad('C');
            } else if (e.key === 'Enter') {
                app.handleKeypad('✓');
            }
        });
    },

    updateRankings() {
        localStorage.setItem('math_park_rankings', JSON.stringify(state.rankings));
        this.updateHomeRankings();
    },

    updateHomeRankings() {
        const top3 = state.rankings.slice(0, 3);
        const container = document.getElementById('home-rankings');
        if (top3.length === 0) {
            container.innerHTML = '<p style="color:#64748b; font-weight:bold;">도전자를 기다리고 있어요!</p>';
            return;
        }
        container.innerHTML = top3.map((r, i) => `
            <div class="mini-rank-item">
                <span>${i + 1}위 ${r.name}</span>
                <span>${r.score}점</span>
            </div>
        `).join('');
    },

    switchToIsland(id) {
        state.currentIsland = id;
        ui.showScreen('island-screen');
        ui.renderIsland(id);
    },

    goHome() {
        this.stopTimer();
        ui.showScreen('home-screen');
    },

    startStage(islandId, stageIdx, skipGenerate = false) {
        state.currentIsland = islandId;
        state.currentStage = stageIdx;
        state.currentProblemIdx = 0;
        state.score = 0;
        state.combo = 0;
        state.monsterHp = 100;
        state.isTimeChallenge = false;
        state.selectedTable = null;
        state.chances = 1;

        // Reset UI visibility
        document.getElementById('table-selection').style.display = 'none';
        document.getElementById('challenge-selection').style.display = 'none';
        document.getElementById('dungeon-area').style.display = 'none';
        document.getElementById('timer-display').style.display = 'none';
        document.getElementById('quiz-area').style.display = 'none';
        document.getElementById('distraction-overlay').innerHTML = '';
        document.getElementById('hint-btn-top').style.display = 'flex';

        ui.showScreen('game-screen');

        // Set total problems based on stage data or default to 10
        const stageData = islandData[islandId].stages[stageIdx];
        state.totalProblems = stageData.quest || 10;
        
        if (islandId === 2 && stageIdx === 1) {
            state.problemHistory = []; // Reset history for the shuffle effect
        }

        const quizArea = document.getElementById('quiz-area');
        if (islandId === 1 && stageIdx === 1) {
            document.getElementById('table-selection').style.display = 'block';
        } else if (islandId === 1 && stageIdx === 2) {
            document.getElementById('dungeon-area').style.display = 'block';
            quizArea.style.display = 'block';
            if (!skipGenerate) this.generateProblem();
        } else if (islandId === 1 && stageIdx === 3) {
            // Managed by startChallenge
        } else {
            quizArea.style.display = 'block';
            if (!skipGenerate) this.generateProblem();
        }
    },

    showChallengeInfo(mode, event) {
        if(event) event.stopPropagation();
        
        const title = document.getElementById('modal-mode-title');
        const icon = document.getElementById('modal-mode-icon');
        const desc = document.getElementById('modal-mode-desc');
        const startBtn = document.getElementById('modal-start-btn');
        
        title.className = 'modal-mode-title';
        desc.className = 'challenge-details-box';
        
        if (mode === 'normal') {
            title.textContent = '보통 난이도';
            title.classList.add('title-normal');
            icon.textContent = '⭐';
            desc.classList.add('details-normal');
            desc.innerHTML = `
                <div class="detail-row">
                    <div class="detail-title">⏱ 시간: 90초</div>
                    <div class="detail-desc desc-normal">충분한 시간을 가지고 천천히, 정확하게 풀어봐요!</div>
                </div>
                <div class="detail-row">
                    <div class="detail-title">📚 문제:</div>
                    <div class="detail-desc desc-normal">쉬운 구구단 (2~5단)이 주로 나와요</div>
                </div>
                <div class="detail-row">
                    <div class="detail-title">🎯 목표:</div>
                    <div class="detail-desc desc-normal">정확하게 많이 푸는 것이 중요해요! 💯</div>
                </div>
            `;
        } else {
            title.textContent = '도전 난이도';
            title.classList.add('title-hard');
            icon.textContent = '🔥';
            desc.classList.add('details-hard');
            desc.innerHTML = `
                <div class="detail-row">
                    <div class="detail-title">⏱ 시간: 60초</div>
                    <div class="detail-desc desc-hard">시간이 촉박해요! 빠르게 풀어야 해요! ⚡</div>
                </div>
                <div class="detail-row">
                    <div class="detail-title">📚 문제:</div>
                    <div class="detail-desc desc-hard">어려운 구구단 (6~9단) + 함정 문제가 섞여 있어요!</div>
                </div>
                <div class="detail-row">
                    <div class="detail-title">🎪 특별 기능:</div>
                    <div class="detail-desc desc-hard">
                        🔥 연속 정답 시 콤보 발동!<br>
                        ⚠️ 10초 남으면 화면이 깜빡깜빡!<br>
                        점수도 콤보에 따라 배율이 높아져요!
                    </div>
                </div>
            `;
        }
        
        startBtn.onclick = () => {
            ui.closeChallengeModal();
            this.startStage(1, 3, true); // Init stage without generating first problem
            this.startChallenge(mode);
        };
        
        document.getElementById('challenge-modal-overlay').classList.add('active');
    },

    setTable(table) {
        state.selectedTable = table;
        document.getElementById('table-selection').style.display = 'none';
        document.getElementById('quiz-area').style.display = 'block';
        this.generateProblem();
    },

    startChallenge(mode) {
        state.challengeMode = mode;
        state.isTimeChallenge = true;
        state.timeLeft = mode === 'normal' ? 90 : 60;
        state.totalProblems = 999; // Infinite for time challenge
        state.chances = mode === 'normal' ? 1 : 0;
        
        document.getElementById('challenge-selection').style.display = 'none';
        document.getElementById('timer-display').style.display = 'flex';
        document.getElementById('quiz-area').style.display = 'block';
        
        if (mode === 'hard') {
            document.getElementById('hint-btn-top').style.display = 'none';
            // Start distractons
            this.startDistractions();
        } else {
            document.getElementById('hint-btn-top').style.display = 'flex';
            document.body.classList.remove('screen-shake');
        }

        this.updateTimerDisplay();
        this.startTimer();
        this.generateProblem();
    },

    startTimer() {
        this.stopTimer();
        state.timer = setInterval(() => {
            state.timeLeft--;
            this.updateTimerDisplay();
            if (state.timeLeft <= 0) {
                this.stopTimer();
                ui.showResult();
            }
        }, 1000);
    },

    stopTimer() {
        if (state.timer) clearInterval(state.timer);
    },

    updateTimerDisplay() {
        document.getElementById('time-left').textContent = state.timeLeft;
        if (state.timeLeft <= 10) {
            document.getElementById('timer-display').style.color = 'red';
            if (state.challengeMode === 'hard') {
                document.body.classList.add('screen-shake');
            }
        } else {
            document.getElementById('timer-display').style.color = '#d35400';
            document.body.classList.remove('screen-shake');
        }
    },

    startDistractions() {
        const overlay = document.getElementById('distraction-overlay');
        setInterval(() => {
            if (!state.isTimeChallenge || state.challengeMode !== 'hard') return;
            
            const ghost = document.createElement('div');
            ghost.className = 'ghost';
            ghost.textContent = '👻';
            ghost.style.top = Math.random() * 80 + '%';
            overlay.appendChild(ghost);
            setTimeout(() => ghost.remove(), 5000);

            if (Math.random() > 0.7) {
                const smoke = document.createElement('div');
                smoke.className = 'smoke-screen';
                overlay.appendChild(smoke);
                setTimeout(() => smoke.remove(), 4000);
            }
        }, 3000);
    },

    generateProblem() {
        const island = state.currentIsland;
        const stage = state.currentStage;
        let problem = {};

        if (island === 1) { // Multiplication
            const getNewMultProb = () => {
                let a, b;
                if (stage === 1 && state.selectedTable) { // Concentrated
                    a = state.selectedTable;
                    b = Math.floor(Math.random() * 9) + 1;
                } else if (stage === 3 && state.isTimeChallenge) { // Time Challenge
                    if (state.challengeMode === 'normal') {
                        // 70% easy (2, 5), 30% others
                        if (Math.random() < 0.7) a = [2, 5][Math.floor(Math.random() * 2)];
                        else a = [3, 4, 6, 7, 8, 9][Math.floor(Math.random() * 6)];
                        b = Math.floor(Math.random() * 9) + 1;
                    } else {
                        // Hard mode: Full random 0-9 (including 0, 1)
                        a = Math.floor(Math.random() * 10);
                        b = Math.floor(Math.random() * 10);
                    }
                } else { // Default
                    a = Math.floor(Math.random() * 8) + 2;
                    b = Math.floor(Math.random() * 9) + 1;
                }
                return { question: `${a} × ${b}`, answer: a * b };
            };

            let p;
            let attempts = 0;
            do {
                p = getNewMultProb();
                attempts++;
            } while (state.problemHistory.includes(JSON.stringify(p)) && attempts < 10);
            problem = p;
        } else if (island === 2) { // Division
            const getNewDivProb = () => {
                let p = {};
                if (stage === 0) { // Fair share
                    const divisor = [2, 3, 4, 5][Math.floor(Math.random() * 4)];
                    const answer = Math.floor(Math.random() * 5) + 2;
                    const scenarios = [
                        { itemStr: '사탕', itemEmoji: '🍬', targetStr: '접시', targetEmoji: '🍽️' },
                        { itemStr: '사과', itemEmoji: '🍎', targetStr: '바구니', targetEmoji: '🧺' },
                        { itemStr: '장난감', itemEmoji: '🧸', targetStr: '상자', targetEmoji: '📦' },
                        { itemStr: '구슬', itemEmoji: '🔮', targetStr: '주머니', targetEmoji: '🛍️' },
                        { itemStr: '책', itemEmoji: '📚', targetStr: '책꽂이', targetEmoji: '🗄️' },
                        { itemStr: '초콜릿', itemEmoji: '🍫', targetStr: '봉지', targetEmoji: '🛍️' }
                    ];
                    const scenario = scenarios[Math.floor(Math.random() * scenarios.length)];
                    p = { total: divisor * answer, divisor, answer, type: 'div-basic', scenario };
                } else if (stage === 1) { // Take away (Enhanced with Scaffolding)
                    if (state.problemHistory.length === 0) {
                        const pool = [];
                        // Scaffolding: Group 1 (Easy: 2, 3 tables), Group 2 (Medium: 4, 5), Group 3 (Hard: 6-9)
                        const ranges = [
                            { d: [2, 3], a: [2, 5], count: 4 },
                            { d: [4, 5], a: [3, 6], count: 5 },
                            { d: [6, 7, 8, 9], a: [4, 9], count: 6 }
                        ];
                        
                        ranges.forEach(range => {
                            for (let i = 0; i < range.count; i++) {
                                const d = range.d[Math.floor(Math.random() * range.d.length)];
                                const a = Math.floor(Math.random() * (range.a[1] - range.a[0] + 1)) + range.a[0];
                                
                                const scenarios = [
                                    { mode: '건축가', text: `나무 도막 {total}개를 {divisor}개씩 나누어 울타리를 만듭니다. 몇 개의 울타리를 만들 수 있을까요?`, item: '🪵', target: '개', color: '#fdf5e6', resultText: '총 {count}개의 울타리가 완성되었습니다!' },
                                    { mode: '제과점', text: `쿠키 {total}개를 {divisor}개씩 상자에 담습니다. 상자는 모두 몇 개가 필요할까요?`, item: '🍪', target: '개', color: '#fff5f5', resultText: '총 {count}개의 상자가 필요합니다!' },
                                    { mode: '꽃집', text: `꽃 {total}송이를 {divisor}송이씩 묶어 꽃다발을 만듭니다. 꽃다발은 몇 개가 될까요?`, item: '💐', target: '개', color: '#f5fff5', resultText: '총 {count}개의 꽃다발이 만들어졌습니다!' },
                                    { mode: '체육 시간', text: `탁구공 {total}개를 한 명에게 {divisor}개씩 주려고 합니다. 몇 명에게 나누어 줄 수 있을까요?`, item: '🏓', target: '명', color: '#f0f9ff', resultText: '총 {count}명에게 나누어 줄 수 있습니다!' },
                                    { mode: '학용품', text: `색연필 {total}자루를 한 명에게 {divisor}자루씩 나누어 줍니다. 몇 명에게 줄 수 있을까요?`, item: '✏️', target: '명', color: '#f5f3ff', resultText: '총 {count}명에게 나누어 줄 수 있습니다!' },
                                    { mode: '간식 시간', text: `사탕 {total}개를 한 봉지에 {divisor}개씩 담으려고 합니다. 몇 봉지가 될까요?`, item: '🍬', target: '봉지', color: '#fff7ed', resultText: '총 {count}봉지가 완성되었습니다!' }
                                ];
                                const scenario = scenarios[Math.floor(Math.random() * scenarios.length)];
                                
                                pool.push({ total: d * a, divisor: d, answer: a, type: 'take-away', scenario: scenario });
                            }
                        });
                        state.problemPool = pool; // 4+5+6 = 15 problems
                    }
                    p = state.problemPool[state.currentProblemIdx];
                } else if (stage === 2) { // Mirror Magic (Relation)
                    const a = Math.floor(Math.random() * 7) + 3; // 3-9
                    let b = Math.floor(Math.random() * 7) + 3;
                    if (a === b) b++; // Prefer distinct numbers for two equations
                    const total = a * b;
                    
                    const correct1 = `${a} × ${b} = ${total}`;
                    const correct2 = `${b} × ${a} = ${total}`;
                    
                    const incorrect = new Set();
                    while(incorrect.size < 4) {
                        const x = Math.floor(Math.random() * 8) + 2;
                        const y = Math.floor(Math.random() * 8) + 2;
                        const res = x * y;
                        const opt = `${x} × ${y} = ${res}`;
                        if (opt !== correct1 && opt !== correct2) incorrect.add(opt);
                        
                        if (incorrect.size < 4) {
                            // Another type: correct numbers, wrong result
                            const wrongRes = total + (Math.random() > 0.5 ? a : -a);
                            if (wrongRes > 0) incorrect.add(`${a} × ${b} = ${wrongRes}`);
                        }
                    }
                    
                    const options = [correct1, correct2, ...Array.from(incorrect)];
                    options.sort(() => Math.random() - 0.5);

                    p = { total, divisor: a, quotient: b, answer: [correct1, correct2], options: options, type: 'mirror' };
                } else if (stage === 3 || stage === 4) { // Conversion or Camera
                    const b = Math.floor(Math.random() * 8) + 2;
                    const ans = Math.floor(Math.random() * 9) + 1;
                    p = { question: `${b * ans} ÷ ${b}`, divisor: b, target: b * ans, answer: ans, type: 'div-conv' };
                } else if (stage === 5) { // Detective
                    const b = Math.floor(Math.random() * 7) + 3;
                    const ans = Math.floor(Math.random() * 6) + 2;
                    const total = b * ans;
                    const templates = [
                        { text: `철수가 사탕 ${total}개를 친구 ${b}명에게 똑같이 나누어 주려고 합니다. 한 명에게 몇 개씩 주어야 할까요?`, a: total, b: b, ans: ans },
                        { text: `바구니에 사과 ${total}개가 있습니다. 이것을 한 봉지에 ${b}개씩 담으면 모두 몇 봉지가 될까요?`, a: total, b: b, ans: ans },
                        { text: `연필 ${total}자루를 상자 ${b}개에 똑같이 나누어 넣으려 합니다. 한 상자에 몇 자루씩 들어갈까요?`, a: total, b: b, ans: ans }
                    ];
                    const selected = templates[Math.floor(Math.random() * templates.length)];
                    p = { ...selected, answer: selected.ans, type: 'detective' };
                }
                return p;
            };

            let p;
            let attempts = 0;
            do {
                p = getNewDivProb();
                attempts++;
            } while (state.problemHistory.includes(JSON.stringify(p)) && attempts < 10);
            problem = p;

        } else if (island === 3) { // Multiplication Magic Island
            let p;
            let attempts = 0;
            do {
                if (stage === 0) { // Level 1: (몇십) x (몇)
                    const a = (Math.floor(Math.random() * 8) + 2) * 10;
                    const b = Math.floor(Math.random() * 4) + 2;
                    p = { question: `${a} × ${b}`, answer: a * b, type: 'base10', level: 1 };
                } else if (stage === 1) { // Level 2: (몇십몇) x (몇) no carry
                    const tens = Math.floor(Math.random() * 3) + 1;
                    const ones = Math.floor(Math.random() * 3) + 1;
                    const factor = Math.floor(Math.random() * 2) + 2;
                    p = { question: `${tens}${ones} × ${factor}`, answer: (tens * 10 + ones) * factor, type: 'base10', level: 2 };
                } else if (stage === 2) { // Level 3: (몇십몇) x (몇) 1 carry
                    const tens = Math.floor(Math.random() * 4) + 1;
                    const factor = Math.floor(Math.random() * 3) + 3;
                    const ones = Math.floor(Math.random() * 5) + 5; // Force carry in ones
                    p = { question: `${tens}${ones} × ${factor}`, answer: (tens * 10 + ones) * factor, type: 'base10', level: 3 };
                } else if (stage === 3) { // Level 4: (몇십몇) x (몇) 2 carries
                    const factor = Math.floor(Math.random() * 4) + 4;
                    const tens = Math.floor(Math.random() * 5) + 4;
                    const ones = Math.floor(Math.random() * 5) + 5;
                    p = { question: `${tens}${ones} × ${factor}`, answer: (tens * 10 + ones) * factor, type: 'base10', level: 4 };
                } else if (stage === 4) { // Tens carry
                    const factor = Math.floor(Math.random() * 5) + 2;
                    const tens = Math.floor(Math.random() * (9 - Math.ceil(10/factor) + 1)) + Math.ceil(10/factor);
                    const ones = Math.floor(Math.random() * Math.floor(9/factor)) + 1;
                    p = { question: `${tens}${ones} × ${factor}`, answer: (tens * 10 + ones) * factor, type: 'vertical' };
                } else if (stage === 5) { // Ones carry
                    const tens = Math.floor(Math.random() * 4) + 1;
                    const factor = Math.floor(Math.random() * 4) + 2;
                    const ones = Math.floor(Math.random() * (9 - Math.ceil(10/factor) + 1)) + Math.ceil(10/factor); 
                    p = { question: `${tens}${ones} × ${factor}`, answer: (tens * 10 + ones) * factor, type: 'vertical' };
                } else if (stage === 6) { // Double carry
                    const factor = Math.floor(Math.random() * 6) + 3;
                    const tens = Math.floor(Math.random() * 5) + 4;
                    const ones = Math.floor(Math.random() * 5) + 4;
                    p = { question: `${tens}${ones} × ${factor}`, answer: (tens * 10 + ones) * factor, type: 'vertical' };
                } else if (stage === 7) { // Comprehensive Review (Chef/Real Life)
                    const difficulty = Math.floor(Math.random() * 3); // 0: Easy, 1: Normal, 2: Hard
                    let a, b;
                    
                    if (difficulty === 0) { // (몇십) x (몇)
                        a = (Math.floor(Math.random() * 8) + 2) * 10; // 20~90
                        b = Math.floor(Math.random() * 4) + 2; // 2~5
                    } else if (difficulty === 1) { // (몇십몇) x (몇) no carry or simple
                        a = Math.floor(Math.random() * 21) + 11; // 11~31
                        b = Math.floor(Math.random() * 2) + 2; // 2~3
                    } else { // Hard (Up to double carry)
                        a = Math.floor(Math.random() * 60) + 35; // 35~95
                        b = Math.floor(Math.random() * 6) + 3; // 3~8
                    }

                    const scenarios = [
                        { text: `요리사가 달걀 한 판에 ${a}개씩 들어있는 달걀을 ${b}판 샀습니다. 달걀은 모두 몇 개일까요?`, emoji: '🥚' },
                        { text: `학교 급식실에 우유가 한 상자에 ${a}개씩 들어있습니다. ${b}상자에는 우유가 모두 몇 개 있을까요?`, emoji: '🥛' },
                        { text: `도서관 책꽂이 한 칸에 책이 ${a}권씩 꽂혀 있습니다. ${b}칸에는 책이 모두 몇 권 있을까요?`, emoji: '📚' },
                        { text: `사과 농장에서 사과를 한 상자에 ${a}개씩 담았습니다. ${b}상자를 담았다면 사과는 모두 몇 개일까요?`, emoji: '🍎' },
                        { text: `체육관 바구니 하나에 공이 ${a}개씩 들어있습니다. 바구니 ${b}개에 들어있는 공은 모두 몇 개일까요?`, emoji: '🏀' },
                        { text: `빵집에서 빵을 한 쟁반에 ${a}개씩 구웠습니다. ${b}쟁반을 구웠다면 빵은 모두 몇 개일까요?`, emoji: '🍞' }
                    ];
                    
                    const selected = scenarios[Math.floor(Math.random() * scenarios.length)];
                    p = { 
                        question: selected.text,
                        answer: a * b,
                        emoji: selected.emoji,
                        type: 'cooking'
                    };
                }
                attempts++;
            } while (state.problemHistory.includes(JSON.stringify(p)) && attempts < 10);
            problem = p;
        }

        // Add to history and keep last 5
        state.problemHistory.push(JSON.stringify(problem));
        if (state.problemHistory.length > 5) state.problemHistory.shift();

        state.currentProblem = problem;
        ui.renderProblem(problem);
        ui.updateGameProgress();
    },


    checkAnswer(userAns) {
        const p = state.currentProblem;
        let isCorrect = false;

        if (Array.isArray(p.answer)) {
            // For Mirror Magic multi-select
            if (Array.isArray(userAns)) {
                isCorrect = userAns.length === p.answer.length && userAns.every(v => p.answer.includes(v));
            }
        } else {
            isCorrect = Number(userAns) === Number(p.answer);
        }

        if (isCorrect) {
            state.score += (10 + state.combo * 2); // Bonus for combo
            state.combo++;
            
            if (state.currentIsland === 1 && state.currentStage === 2) {
                this.hitMonster();
                // Logic fix: If 15th problem, force monster death animation
                if (state.currentProblemIdx === state.totalProblems - 1) {
                    state.monsterHp = 0;
                    const hpBar = document.getElementById('monster-hp');
                    if (hpBar) hpBar.style.width = '0%';
                    const sprite = document.getElementById('monster-sprite');
                    if (sprite) {
                        sprite.style.filter = 'grayscale(1) brightness(0.5)';
                        sprite.style.transform = 'scale(0.5) rotate(90deg)';
                        sprite.style.transition = 'all 1s';
                    }
                }
            }
            
            ui.showCorrect();
        } else {
            state.combo = 0;
            if (state.isTimeChallenge && state.chances > 0) {
                state.chances--;
                ui.showHintModal("찬스를 사용했어요! 틀렸지만 다시 기회를 줄게요.");
            } else {
                ui.showHintModal("아쉽지만 틀렸어요! 다시 한 번 생각해보세요. (정답은 비밀!)");
            }
        }
    },

    doTakeAway() {
        if (state.takeAwayRemaining <= 0) return;
        if (state.takeAwayRemaining < state.takeAwayDivisor) {
            ui.showHintModal("더 이상 뺄 수가 없어요! 이미 모두 뺐어요.");
            return;
        }

        // Find the next N visible apples and animate them away
        const apples = document.querySelectorAll('.apple-item:not(.removed)');
        const toRemove = Array.from(apples).slice(0, state.takeAwayDivisor);
        
        toRemove.forEach(a => {
            a.classList.add('removing');
        });

        setTimeout(() => {
            toRemove.forEach(a => {
                a.classList.remove('removing');
                a.classList.add('removed');
                a.style.pointerEvents = 'none';
            });

            state.takeAwayRemaining -= state.takeAwayDivisor;
            state.takeAwayCount++;
            
            // Add to subtraction history
            state.subtractionHistory.push(state.takeAwayDivisor);

            const counterEl = document.getElementById('take-away-counter');
            const remainEl = document.getElementById('remaining-count');
            const subFormulaEl = document.getElementById('subtraction-formula');

            if (counterEl) counterEl.textContent = state.takeAwayCount;
            const remainNumEl = document.getElementById('remaining-number');
            if (remainNumEl) {
                remainNumEl.textContent = state.takeAwayRemaining;
                remainNumEl.classList.add('pop');
                setTimeout(() => remainNumEl.classList.remove('pop'), 300);
            }
            if (remainEl) remainEl.textContent = state.takeAwayRemaining;

            // Update formula: Total - D - D - D ... = Remaining (Numerical Expression)
            if (subFormulaEl) {
                let formula = `${state.currentProblem.total}`;
                state.subtractionHistory.forEach(d => formula += ` - ${d}`);
                formula += ` = ${state.takeAwayRemaining}`;
                subFormulaEl.textContent = formula;
            }

            if (state.takeAwayRemaining === 0) {
                const subBtn = document.getElementById('subtract-btn');
                if (subBtn) subBtn.style.display = 'none';
                
                // Tablet layout handling
                const ansSection = document.getElementById('answer-section');
                const waitMsg = document.getElementById('wait-msg');
                const completionMsg = document.getElementById('completion-msg');
                const s = state.currentProblem.scenario || { target: '번' };

                if (ansSection) {
                    ansSection.style.visibility = 'visible';
                    ansSection.classList.add('fade-in');
                }
                if (waitMsg) waitMsg.style.display = 'none';
                if (completionMsg) {
                    const defaultMsg = `총 ${state.takeAwayCount}개가 완성되었습니다!`;
                    const msg = s.resultText ? s.resultText.replace('{count}', state.takeAwayCount) : defaultMsg;
                    completionMsg.textContent = msg;
                    completionMsg.style.display = 'block';
                }

                ui.createLocalConfetti();
            }
        }, 300);
    },

    handleKeypad(key) {
        const activeBoxId = state.focusedDivisionBox || state.focusedVerticalBox;
        if (!activeBoxId) {
            const firstBox = document.querySelector('.digit-box');
            if (firstBox) {
                if (firstBox.id.includes('share') || firstBox.id.includes('take')) this.focusDivisionBox(firstBox.id);
                else this.focusVerticalBox(firstBox.id);
            }
            return;
        }
        
        const box = document.getElementById(activeBoxId);
        if (!box) return;

        if (key === 'C') {
            box.textContent = '';
            box.classList.add('empty');
        } else if (key === '✓' || key === 'Enter') {
            if (activeBoxId.includes('share')) this.checkDivision(0);
            else if (activeBoxId.includes('take')) this.checkTakeAway();
            else if (activeBoxId.includes('digit') || activeBoxId.includes('carry')) this.checkVerticalAnswer();
        } else {
            // Number input
            if (activeBoxId.includes('digit') || activeBoxId.includes('carry')) {
                box.textContent = key; // Single digit for vertical math
                box.classList.remove('empty');
                if (typeof this.advanceVerticalFocus === 'function') this.advanceVerticalFocus();
            } else {
                // Multi-digit for division equation
                let current = box.textContent;
                if (current.length < 3) {
                    box.textContent = current + key;
                    box.classList.remove('empty');
                }
            }
        }
    },

    checkTakeAway() {
        const p = state.currentProblem;
        const div = parseInt(document.getElementById('take-dividend')?.value);
        const dor = parseInt(document.getElementById('take-divisor')?.value);
        const ans = parseInt(document.getElementById('take-quotient')?.value);

        if (isNaN(div) || isNaN(dor) || isNaN(ans)) {
            ui.showHintModal("나눗셈식의 빈칸을 모두 채워주세요!");
            return;
        }

        if (div === p.total && dor === p.divisor && ans === p.answer) {
            this.checkAnswer(ans);
        } else {
            ui.showHintModal("나눗셈식이 문제 상황과 맞는지 다시 확인해보세요!");
        }
    },

    checkMirrorAnswer() {
        if (!state.selectedOptions || state.selectedOptions.length < 2) {
            ui.showHintModal("두 개의 곱셈식을 골라야 해요! 🔍");
            return;
        }
        this.checkAnswer(state.selectedOptions);
    },

    toggleMirrorOption(opt, btn) {
        if (!state.selectedOptions) state.selectedOptions = [];
        
        const idx = state.selectedOptions.indexOf(opt);
        if (idx > -1) {
            state.selectedOptions.splice(idx, 1);
            btn.classList.remove('selected');
        } else {
            if (state.selectedOptions.length < 2) {
                state.selectedOptions.push(opt);
                btn.classList.add('selected');
            } else {
                const oldOpt = state.selectedOptions.shift();
                document.querySelectorAll('.mirror-opt-btn').forEach(b => {
                    if (b.textContent === oldOpt) b.classList.remove('selected');
                });
                state.selectedOptions.push(opt);
                btn.classList.add('selected');
            }
        }
    },

    focusDivisionBox(id) {
        state.focusedDivisionBox = id;
        document.querySelectorAll('.digit-box').forEach(b => b.classList.remove('active'));
        const box = document.getElementById(id);
        if (box) box.classList.add('active');
    },

    checkDivision(stage) {
        const p = state.currentProblem;
        if (stage === 0) { // Fair Share
            const plates = document.querySelectorAll('.plate-items');
            let dragOk = true;
            plates.forEach(pItems => {
                if (pItems.children.length !== p.answer) dragOk = false;
            });
            if (!dragOk) {
                const s = p.scenario || { itemStr: '사탕', itemEmoji: '🍬', targetStr: '접시', targetEmoji: '🍽️' };
                ui.showHintModal(`모든 ${s.targetStr}에 똑같은 개수의 ${s.itemStr}이(가) 담겨야 해요! ${s.itemEmoji}`);
                return;
            }
            const typedDiv = parseInt(document.getElementById('share-dividend')?.value);
            const typedDor = parseInt(document.getElementById('share-divisor')?.value);
            const typedAns = parseInt(document.getElementById('share-quotient')?.value);

            if (isNaN(typedDiv) || isNaN(typedDor) || isNaN(typedAns)) {
                ui.showHintModal('⬇️ 나눗셈식을 모두 완성해 보세요!');
                return;
            }
            if (typedDiv === p.total && typedDor === p.divisor && typedAns === p.answer) {
                this.checkAnswer(typedAns);
            } else {
                ui.showHintModal("나눗셈식이 상황과 맞지 않아요. 다시 확인해볼까요?");
            }

        } else if (stage === 2) { // Mirror Magic
            const ans = parseInt(document.getElementById('mirror-ans').value);
            this.checkAnswer(ans);
        } else if (stage === 3) { // Conversion
            const ans = parseInt(document.getElementById('conv-ans').value);
            this.checkAnswer(ans);
        } else if (stage === 4) { // Camera
            state.cameraActive = false;
            clearInterval(state.cameraInterval);
            this.checkAnswer(state.currentCameraVal);
        } else if (stage === 5) { // Detective
            const a = parseInt(document.getElementById('det-a').value);
            const b = parseInt(document.getElementById('det-b').value);
            const ans = parseInt(document.getElementById('det-ans').value);
            if (a === p.a && b === p.b && ans === p.ans) {
                document.getElementById('treasure-box').textContent = '💎';
                document.getElementById('treasure-box').classList.add('open');
                setTimeout(() => this.checkAnswer(ans), 1000);
            } else {
                ui.showHintModal("식을 문장으로 다시 확인해봐!");
            }
        }
    },

    nextProblem() {
        ui.closeModal();
        state.currentProblemIdx++;
        // If 15th problem (which is totalProblems - 1) is correct, monsterHp is set to 0.
        // We check if we reached total problems. Monster death is just visual until the end.
        if (state.currentProblemIdx >= state.totalProblems) {
            ui.showResult();
        } else {
            this.generateProblem();
        }
    },

    hitMonster() {
        // Decrease monster HP based on total problems
        state.monsterHp -= (100 / state.totalProblems);
        if (state.monsterHp <= 0 && state.currentProblemIdx < state.totalProblems - 1) {
            state.monsterHp = 5; // keep it barely alive if hit too hard early
        } else if (state.monsterHp < 0) {
            state.monsterHp = 0;
        }
        const hpBar = document.getElementById('monster-hp');
        const sprite = document.getElementById('monster-sprite');
        if (hpBar) hpBar.style.width = state.monsterHp + '%';
        if (sprite) {
            sprite.classList.add('shake');
            setTimeout(() => sprite.classList.remove('shake'), 500);
        }
    },

    showHint() {
        const p = state.currentProblem;
        let msg = "";
        let visualHint = "";
        
        if (state.currentIsland === 1) { // Multiplication
            const parts = p.question.split(' × ');
            const a = parseInt(parts[0]);
            const b = parseInt(parts[1]);
            
            if (state.currentStage === 0) { // Grouping
                msg = `지금은 <b>${a}</b>개씩 <b>${b}</b>묶음을 알아보고 있네! <br> ${a}을 ${b}번 더하면 얼마가 될까?`;
            } else {
                msg = `<b>${a}</b>개씩 <b>${b}</b>묶음이 있네요! <br> 구구단 <b>${a}단</b>을 외워보자!`;
            }
            
            // Visual Hint
            for(let i=0; i<b; i++) {
                visualHint += `<div class="hint-row">`;
                for(let j=0; j<a; j++) visualHint += '🍎';
                visualHint += `</div>`;
            }
        } else if (state.currentIsland === 2) { // Division
            if (state.currentStage === 1) { // Take Away
                const s = p.scenario || { mode: '기본', item: '🍎' };
                msg = `${s.item} <b>${p.total}</b>에서 <b>${p.divisor}</b>개씩 몇 번이나 덜어낼 수 있을까요? <br> ${s.mode === '건축가' ? '나무 도막' : (s.mode === '제과점' ? '쿠키' : '꽃')}을 <b>${p.divisor}</b>개씩 묶어볼까요?`;
                
                // Visual Hint
                let remaining = p.total;
                while (remaining > 0) {
                    visualHint += `<div class="hint-group">`;
                    for(let i=0; i<Math.min(remaining, p.divisor); i++) visualHint += s.item;
                    visualHint += `</div>`;
                    remaining -= p.divisor;
                }
            } else if (state.currentStage === 0) { // Fair Share
                const s = p.scenario || { itemStr: '사탕', itemEmoji: '🍬', targetStr: '접시', targetEmoji: '🍽️' };
                msg = `${s.itemEmoji} <b>${p.total}</b>개를 <b>${p.divisor}</b>곳에 똑같이 나누면 몇 개씩일까?`;
                visualHint = `? × ${p.divisor} = ${p.total}`;
            } else {
                msg = "거꾸로 곱셈을 생각해보세요! <br> 어떤 수에 나누는 수를 곱하면 처음 숫자가 될까요?";
                visualHint = `<div class="mirror-hint">? × ${p.divisor || p.b} = ${p.total || p.res}</div>`;
            }
        } else {
            msg = "자리 수를 하나씩 해볼까?";
        }

        const hintBody = `
            <div class="smart-hint-content">
                <div class="hint-text-box">${msg}</div>
                <div class="hint-visual-box">${visualHint}</div>
            </div>
        `;
        ui.showHintModal(hintBody);
    },

    saveResult() {
        ui.showScreen('name-modal', true);
    },

    submitScore() {
        const name = document.getElementById('player-name').value.trim() || '익명';
        const rank = {
            name,
            score: state.score,
            stage: islandData[state.currentIsland].stages[state.currentStage].name,
            date: new Date().toLocaleDateString()
        };
        state.rankings.push(rank);
        state.rankings.sort((a, b) => b.score - a.score);
        state.rankings = state.rankings.slice(0, 10);
        this.updateRankings();
        ui.closeModal();
        this.goHome();
    },

    tryDropCamera(val) {
        const p = state.currentProblem;
        state.cameraDropped = val;
        const slot = document.getElementById('camera-slot');
        if (slot) {
            slot.innerHTML = `<div class="card-in-camera">${p.divisor} × ${val} = ${p.divisor * val}</div>`;
        }
        const btn = document.getElementById('camera-shoot-btn');
        if (btn) btn.style.display = 'block';
    },

    shootCamera() {
        if (state.cameraDropped === null || state.cameraDropped === undefined) {
            ui.showHintModal('먼저 카드를 카메라에 넣어주세요!');
            return;
        }
        app.checkAnswer(state.cameraDropped);
    },

    initCameraTouchDrag() {
        const items = document.querySelectorAll('.answer-card');
        const dropZone = document.getElementById('camera-drop');

        items.forEach(item => {
            item.addEventListener('touchstart', e => {
                e.preventDefault(); // Prevent scroll
                item.classList.add('dragging');
                const touch = e.touches[0];
                const rect = item.getBoundingClientRect();
                
                item.style.position = 'fixed';
                item.style.zIndex = '1000';
                item.style.width = rect.width + 'px';
                item.style.height = rect.height + 'px';
                
                moveAt(touch.clientX, touch.clientY);

                function moveAt(clientX, clientY) {
                    item.style.left = clientX - item.offsetWidth / 2 + 'px';
                    item.style.top = clientY - item.offsetHeight / 2 + 'px';
                }

                function onTouchMove(e) {
                    e.preventDefault();
                    const touchMove = e.touches[0];
                    moveAt(touchMove.clientX, touchMove.clientY);
                    
                    // Hitbox logic (+50px tolerance)
                    const dropRect = dropZone.getBoundingClientRect();
                    const isInside = (
                        touchMove.clientX > dropRect.left - 50 &&
                        touchMove.clientX < dropRect.right + 50 &&
                        touchMove.clientY > dropRect.top - 50 &&
                        touchMove.clientY < dropRect.bottom + 50
                    );
                    
                    if (isInside) dropZone.classList.add('drag-hover');
                    else dropZone.classList.remove('drag-hover');
                }

                document.addEventListener('touchmove', onTouchMove, { passive: false });

                function onTouchEnd(e) {
                    document.removeEventListener('touchmove', onTouchMove);
                    document.removeEventListener('touchend', onTouchEnd);
                    
                    item.classList.remove('dragging');
                    item.style.position = '';
                    item.style.zIndex = '';
                    item.style.left = '';
                    item.style.top = '';
                    item.style.width = '';
                    item.style.height = '';
                    
                    const touchEnd = e.changedTouches[0];
                    const dropRect = dropZone.getBoundingClientRect();
                    const isInside = (
                        touchEnd.clientX > dropRect.left - 50 &&
                        touchEnd.clientX < dropRect.right + 50 &&
                        touchEnd.clientY > dropRect.top - 50 &&
                        touchEnd.clientY < dropRect.bottom + 50
                    );
                    
                    dropZone.classList.remove('drag-hover');

                    if (isInside) {
                        const val = parseInt(item.id.replace('card-', ''));
                        app.tryDropCamera(val);
                    }
                }

                document.addEventListener('touchend', onTouchEnd);
            }, { passive: false });
        });
    },
    handleVerticalKeypad(key) {
        if (!state.focusedVerticalBox) return;
        const box = document.getElementById(state.focusedVerticalBox);
        if (!box) return;

        if (key === 'C') {
            box.textContent = '';
            box.classList.add('empty');
        } else if (key === '✓') {
            app.checkVerticalAnswer();
        } else {
            // Only allow single digit
            box.textContent = key;
            box.classList.remove('empty');
            // Auto-advance focus (optional pedagogical choice)
            this.advanceVerticalFocus();
        }
    },

    focusVerticalBox(id) {
        state.focusedVerticalBox = id;
        document.querySelectorAll('.digit-box').forEach(b => b.classList.remove('active'));
        const box = document.getElementById(id);
        if (box) box.classList.add('active');
    },

    advanceVerticalFocus() {
        const order = ['carry', 'digit-ones', 'digit-tens', 'digit-hundreds'];
        const currentIdx = order.indexOf(state.focusedVerticalBox);
        if (currentIdx !== -1 && currentIdx < order.length - 1) {
            // This is a simple logic, usually kids fill from right to left or left to right.
            // Let's not force auto-advance too strictly, but maybe highlight next.
        }
    },

    checkVerticalAnswer() {
        const d1 = document.getElementById('digit-hundreds')?.textContent || '';
        const d2 = document.getElementById('digit-tens')?.textContent || '';
        const d3 = document.getElementById('digit-ones')?.textContent || '';
        const userAns = parseInt(d1 + d2 + d3);
        
        // We could also check the carry box here if we want to be strict
        // const carry = document.getElementById('carry')?.textContent || '';

        if (isNaN(userAns)) {
            ui.showHintModal("정답 칸을 모두 채워주세요!");
            return;
        }

        app.checkAnswer(userAns);
    }
};

// --- UI / RENDERING ---
const ui = {
    showScreen(id, isModal = false) {
        if (isModal) {
            document.getElementById('modal-overlay').classList.add('active');
            document.querySelectorAll('.modal').forEach(m => m.style.display = 'none');
            document.getElementById(id).style.display = 'block';
            return;
        }
        document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
        document.getElementById(id).classList.add('active');
    },

    closeModal() {
        document.getElementById('modal-overlay').classList.remove('active');
    },

    closeChallengeModal() {
        document.getElementById('challenge-modal-overlay').classList.remove('active');
    },

    renderIsland(id) {
        const island = islandData[id];
        document.getElementById('island-icon-display').textContent = island.emoji;
        document.getElementById('island-name-display').textContent = island.name;
        
        const list = document.getElementById('stage-list');
        list.innerHTML = island.stages.map((s, idx) => {
            const isTimeChallenge = (id === 1 && idx === 3);
            let actionArea = '';
            
            if (isTimeChallenge) {
                actionArea = `
                    <div class="stage-actions dual-buttons">
                        <button class="stage-btn blue-btn" onclick="app.showChallengeInfo('normal', event)">⭐ 보통</button>
                        <button class="stage-btn pink-btn" onclick="app.showChallengeInfo('hard', event)">🔥 도전</button>
                    </div>
                `;
            } else {
                actionArea = `
                    <div class="stage-actions">
                        <button class="stage-btn orange-btn" onclick="app.startStage(${id}, ${idx})">시작하기 🚀</button>
                    </div>
                `;
            }
            
            return `
            <div class="stage-item ${isTimeChallenge ? 'no-hover' : ''}">
                <div class="stage-info">
                    <span class="stage-emoji">${s.emoji}</span>
                    <div class="stage-text">
                        <h3>${idx + 1}단계: ${s.name}</h3>
                        <p>${s.desc}</p>
                    </div>
                </div>
                ${actionArea}
            </div>
            `;
        }).join('');
        lucide.createIcons();
    },

    renderProblem(p) {
        const container = document.getElementById('quiz-area');
        if (!container) return;
        
        const island = state.currentIsland;
        const stage = state.currentStage;

        // Clear container first
        container.innerHTML = '';

        // Custom rendering based on island and stage
        if (island === 1 && stage === 0) { // Grouping game
            this.renderGroupingGame(container, p);
        } else if (island === 2) { // Division Island
            this.renderDivisionStage(container, p);
        } else if (island === 3) { // Multiplication Magic Island
            if (stage <= 3) this.renderBase10Game(container, p);
            else if (stage >= 4 && stage <= 6) this.renderVerticalGame(container, p);
            else if (stage === 7) this.renderCookingGame(container, p);
        } else {
            // Default: Quiz style
            const options = this.generateOptions(p.answer);
            container.innerHTML = `
                <div class="problem-box">
                    <h2 class="problem-text">${p.question} = ?</h2>
                    <div class="options-grid centered">
                        ${options.map(opt => `
                            <button class="option-btn" onclick="app.checkAnswer(${opt})">${opt}</button>
                        `).join('')}
                    </div>
                </div>
            `;
        }
    },

    renderGroupingGame(container, p) {
        const parts = p.question.split(' × ');
        const a = parseInt(parts[0]);
        const b = parseInt(parts[1]);
        
        let groupsHtml = '';
        for (let i = 0; i < b; i++) {
            let items = '';
            for (let j = 0; j < a; j++) items += '<span class="item-emoji">🍎</span>';
            groupsHtml += `<div class="group-box">${items}</div>`;
        }

        container.innerHTML = `
            <div id="grouping-game" class="grouping-game">
                <div class="game-content-top">
                    <p class="game-instruction">${a}개씩 ${b}묶음은 전부 몇 개일까요?</p>
                    <div class="groups-container">${groupsHtml}</div>
                </div>
                <div class="options-container-bottom">
                    <div class="options-grid horizontal">
                        ${this.generateOptions(p.answer).map(opt => `
                            <button class="option-btn large" onclick="app.checkAnswer(${opt})">${opt}</button>
                        `).join('')}
                    </div>
                </div>
            </div>
        `;
    },

    renderBase10Game(container, p) {
        const fullA = parseInt(p.question.split(' × ')[0]);
        const factor = parseInt(p.question.split(' × ')[1]);
        const tens = Math.floor(fullA / 10);
        const ones = fullA % 10;
        
        let groupsHtml = '';
        for (let i = 0; i < factor; i++) {
            let blocks = '';
            for (let j = 0; j < tens; j++) blocks += '<div class="base10-stick"></div>';
            for (let j = 0; j < ones; j++) blocks += '<div class="base10-cube"></div>';
            
            groupsHtml += `
                <div class="base10-group">
                    <div class="group-label">${i+1}번째 묶음</div>
                    <div class="blocks-container">${blocks}</div>
                </div>
            `;
        }

        let instruction = "수 모형을 세어보고 전체 개수를 맞춰보세요!";
        if (p.level === 1) instruction = "10개들이 수 모형(십 모형)이 몇 개인지 세어볼까요?";
        else if (p.level === 2) instruction = "십 모형과 낱개 모형을 각각 세어보세요!";

        container.innerHTML = `
            <div class="base10-game">
                <div class="header-box" style="text-align:center; margin-bottom:20px;">
                    <h2 class="game-instruction-title" style="font-size: 2rem;">🧱 수 모형으로 확인해요! (레벨 ${p.level || 1})</h2>
                    <h1 class="problem-display" style="font-size: 4rem; color: #3b82f6; margin: 10px 0;">${p.question} = ?</h1>
                    <p class="game-instruction-desc" style="font-size: 1.2rem; color: #64748b;">${instruction}</p>
                </div>

                <div class="base10-layout">${groupsHtml}</div>
                
                <div class="options-container-bottom" style="margin-top:30px;">
                    <div class="options-grid horizontal">
                        ${this.generateOptions(p.answer).map(opt => `
                            <button class="option-btn large" onclick="app.checkAnswer(${opt})">${opt}</button>
                        `).join('')}
                    </div>
                </div>
            </div>
        `;
    },

    renderVerticalGame(container, p) {
        const stage = state.currentStage;
        const parts = p.question.split(' × ');
        const aStr = parts[0].padStart(2, ' ');
        const b = parts[1];
        
        const showH = (stage === 4 || stage === 6);
        const showT = (stage === 5 || stage === 6);

        container.innerHTML = `
            <div class="vertical-magic-game">
                <div class="vertical-arithmetic-card">
                    <div class="math-columns">
                        <!-- Row 1: Carry Row -->
                        <div class="digit-box spacer"></div> <!-- Op Col -->
                        <div class="carry-container">
                            ${showH ? `<div class="digit-box carry empty" id="carry-hundreds" onclick="app.focusVerticalBox('carry-hundreds')"></div>` : ''}
                        </div>
                        <div class="carry-container">
                            ${showT ? `<div class="digit-box carry empty" id="carry-tens" onclick="app.focusVerticalBox('carry-tens')"></div>` : ''}
                        </div>
                        <div class="digit-box spacer"></div> <!-- Ones Col -->
                        
                        <!-- Row 2: Problem 1 -->
                        <div class="digit-box spacer"></div> <!-- Op Col -->
                        <div class="digit-box spacer"></div> <!-- Hundreds Col -->
                        <div class="digit-val">${aStr[0]}</div> <!-- Tens Col -->
                        <div class="digit-val">${aStr[1]}</div> <!-- Ones Col -->
                        
                        <!-- Row 3: Problem 2 -->
                        <div class="multiplier-row"><span class="op">×</span></div> <!-- Op Col -->
                        <div class="digit-box spacer"></div> <!-- Hundreds Col -->
                        <div class="digit-box spacer"></div> <!-- Tens Col -->
                        <div class="digit-val">${b}</div> <!-- Ones Col -->
                        
                        <!-- Line -->
                        <div class="math-line"></div>
                        
                        <!-- Row 4: Result Row -->
                        <div class="digit-box spacer"></div> <!-- Op Col -->
                        <div class="digit-box result empty" id="digit-hundreds" onclick="app.focusVerticalBox('digit-hundreds')"></div>
                        <div class="digit-box result empty" id="digit-tens" onclick="app.focusVerticalBox('digit-tens')"></div>
                        <div class="digit-box result empty" id="digit-ones" onclick="app.focusVerticalBox('digit-ones')"></div>
                    </div>
                </div>
                
                <div class="interaction-area" style="margin-top: 30px;">
                    <button class="primary-btn confirm-btn" onclick="app.checkVerticalAnswer()" style="width: 220px;">확인</button>
                </div>
            </div>
        `;
        
        setTimeout(() => app.focusVerticalBox('digit-ones'), 100);
    },

    renderCookingGame(container, p) {
        container.innerHTML = `
            <div class="cooking-game">
                <div class="recipe-card" style="max-width: 650px; margin: 0 auto; background: #fff; padding: 40px; border-radius: 30px; box-shadow: 0 15px 35px rgba(0,0,0,0.1); border: 4px solid #fef3c7;">
                    <div class="recipe-header" style="text-align: center; margin-bottom: 30px;">
                        <span class="recipe-emoji" style="font-size: 5rem; display: block; margin-bottom: 15px;">${p.emoji || '👨‍🍳'}</span>
                        <h2 style="font-family: 'Jua'; color: #b45309; font-size: 2.2rem; margin: 0;">오늘의 도전 문제</h2>
                    </div>
                    <div class="recipe-content">
                        <p class="word-problem" style="font-size: 1.8rem; line-height: 1.6; color: #475569; word-break: keep-all; text-align: center; font-weight: 500;">
                            ${p.question}
                        </p>
                    </div>
                </div>
                <div class="options-container-bottom" style="margin-top: 40px;">
                    <div class="options-grid horizontal">
                        ${this.generateOptions(p.answer).map(opt => `
                            <button class="option-btn large" onclick="app.checkAnswer(${opt})">${opt}</button>
                        `).join('')}
                    </div>
                </div>
            </div>
        `;
    },

    generateOptions(correct) {
        const opts = new Set([correct]);
        const ones = correct % 10;
        
        // Try to generate at least 2 distractors with the same ones digit
        let attempts = 0;
        while (opts.size < 3 && attempts < 30) {
            // Add or subtract multiples of 10 to keep the ones digit same
            const offset = (Math.floor(Math.random() * 6) - 3) * 10; // -30, -20, -10, 10, 20, 30
            const cand = correct + offset;
            if (cand > 0 && cand !== correct) {
                opts.add(cand);
            }
            attempts++;
        }

        // Fill remaining slots with random close numbers if needed
        while (opts.size < 4) {
            const offset = Math.floor(Math.random() * 19) + 1;
            const cand = Math.random() > 0.5 ? correct + offset : correct - offset;
            if (cand > 0 && cand !== correct) opts.add(cand);
        }
        
        // Final shuffle
        return Array.from(opts).sort(() => Math.random() - 0.5);
    },

    renderDivisionStage(container, p) {
        const stage = state.currentStage;
        if (stage === 0) this.renderFairShareDrag(container, p);
        else if (stage === 1) this.renderTakeAwayDrag(container, p);
        else if (stage === 2) this.renderMirrorMagic(container, p);
        else if (stage === 3) this.renderConversion(container, p);
        else if (stage === 4) this.renderAnswerCamera(container, p);
        else if (stage === 5) this.renderCipherDetective(container, p);
    },

    renderFairShareDrag(container, p) {
        const s = p.scenario || { itemStr: '사탕', itemEmoji: '🍬', targetStr: '접시', targetEmoji: '🍽️' };
        container.innerHTML = `
            <div id="sharing-game" class="sharing-drag-game">
                <p class="game-instruction">${s.itemEmoji} ${s.itemStr} ${p.total}개를 ${s.targetStr} ${p.divisor}개에 똑같이 나눠 담으세요!</p>
                <div id="candy-source" class="item-source">
                    ${Array(p.total).fill(0).map((_, i) => `<div class="draggable candy" draggable="true" id="candy-${i}">${s.itemEmoji}</div>`).join('')}
                </div>
                <div class="target-container">
                    ${Array(p.divisor).fill(0).map((_, i) => `
                        <div class="drop-zone plate" id="plate-${i}">
                            <div class="plate-label">${s.targetEmoji} ${s.targetStr} ${i+1}</div>
                            <div class="plate-items"></div>
                        </div>
                    `).join('')}
                </div>
                <div class="fair-share-equation-box">
                    <p class="eq-label">✏️ 나눗셈식을 완성해 보세요!</p>
                    <div class="eq-row large">
                        <input type="number" id="share-dividend" class="math-input" placeholder="?">
                        <span class="eq-op">÷</span>
                        <input type="number" id="share-divisor" class="math-input" placeholder="?">
                        <span class="eq-op">=</span>
                        <input type="number" id="share-quotient" class="math-input" placeholder="?">
                    </div>
                </div>
                <div class="action-footer">
                    <button class="primary-btn check-btn" onclick="app.checkDivision(0)">나눔 완료! ✓</button>
                </div>
            </div>
        `;
        this.initDragDrop('.candy', '.drop-zone');
        setTimeout(() => document.getElementById('share-dividend')?.focus(), 100);
    },

    renderTakeAwayDrag(container, p) {
        state.takeAwayCount = 0;
        state.takeAwayRemaining = p.total;
        state.takeAwayDivisor = p.divisor;
        state.takeAwayAnswer = p.answer;
        state.subtractionHistory = [];

        const s = p.scenario || { mode: '기본', text: '사과 {total}개에서 {divisor}개씩 덜어보자!', item: '🍎', target: '번', color: '#fff' };
        const instruction = s.text.replace('{total}', p.total).replace('{divisor}', p.divisor);

        // Adjust item size based on total
        let itemSize = "2.5rem";
        if (p.total > 40) itemSize = "1.5rem";
        else if (p.total > 20) itemSize = "2rem";

        container.innerHTML = `
            <div id="subtraction-game-stage" class="tablet-layout">
                <!-- Left: Operation Zone -->
                <div class="op-zone" style="background-color: ${s.color}; border-radius: 20px; display: flex; flex-direction: column; align-items: center;">
                    <h2 class="game-instruction-title" style="word-break: keep-all; padding: 0 20px;">${instruction}</h2>
                    <div id="remaining-number" class="remaining-number-large">${p.total}</div>
                    
                    <div id="apple-source" class="apple-grid-auto" style="--apple-size: ${itemSize}">
                        ${Array(p.total).fill(0).map((_, i) => `<div class="apple-item premium" id="apple-${i}">${s.item}</div>`).join('')}
                    </div>

                    <div class="subtraction-count-info">뺀 횟수: <span id="take-away-counter">0</span> 번</div>

                    <button id="subtract-btn" class="subtract-action-btn" onclick="app.doTakeAway()">
                        -${p.divisor} 빼기! ${s.item}
                    </button>

                    <div class="formula-box-large">
                        <div id="subtraction-formula" class="subtraction-formula">${p.total} = ${p.total}</div>
                    </div>
                </div>

                <!-- Right: Input Zone -->
                <div class="input-zone">
                    <div id="answer-section" class="answer-section-tablet" style="visibility: hidden;">
                        <div class="final-equation-large" style="font-size: 2.5rem; display: flex; align-items: center; gap: 10px; justify-content: center;">
                            <input type="number" id="take-dividend" class="math-input" placeholder="?">
                            <span>÷</span>
                            <input type="number" id="take-divisor" class="math-input" placeholder="?">
                            <span>=</span>
                            <input type="number" id="take-quotient" class="math-input" placeholder="?">
                        </div>
                        <div id="completion-msg" class="completion-msg" style="display: none; margin-bottom: 20px; font-size: 1.5rem; color: #2ecc71; font-weight: bold; text-align: center;"></div>
                        <button class="primary-btn submit-btn" onclick="app.checkTakeAway()" style="margin-top: 10px;">정답 제출하기 🚀</button>
                    </div>
                    <div id="wait-msg" class="wait-msg">물건을 먼저 모두 덜어내세요!</div>
                </div>
            </div>
        `;
        setTimeout(() => {
            if (document.getElementById('take-dividend')) document.getElementById('take-dividend').focus();
        }, 100);
    },


    renderMirrorMagic(container, p) {
        state.selectedOptions = [];
        container.innerHTML = `
            <div class="mirror-magic-game">
                <div class="mirror-target-box">
                    ${p.total} ÷ ${p.divisor} = ${p.quotient}
                </div>
                
                <p class="mirror-instruction-text">이 식 안에는 두 개의 곱셈이 숨어있어요! 🔍</p>
                <p class="mirror-instruction-text" style="color:#f59e0b; font-size:1.4rem;">아래 곱셈식 중에서 정답 두 개를 선택해보세요! ✨</p>

                <div class="mirror-options-grid">
                    ${p.options.map(opt => `
                        <button class="mirror-opt-btn" onclick="app.toggleMirrorOption('${opt}', this)">${opt}</button>
                    `).join('')}
                </div>

                <button class="primary-btn" onclick="app.checkMirrorAnswer()" style="margin-top: 30px; width: 250px;">정답 확인</button>
            </div>
        `;
    },

    renderConversion(container, p) {
        container.innerHTML = `
            <div class="conversion-game">
                <p class="game-instruction">나눗셈을 해결하기 위해 곱셈식으로 바꿔보세요!</p>
                <div class="conversion-layout">
                    <div class="step">나눗셈: ${p.question} = <span class="blank">?</span></div>
                    <div class="arrow">↓</div>
                    <div class="step">곱셈: ${p.divisor} × <input type="number" id="conv-ans" class="math-input"> = ${p.target}</div>
                </div>
                <button class="primary-btn" onclick="app.checkDivision(3)">변환 완료!</button>
            </div>
        `;
    },

    renderAnswerCamera(container, p) {
        state.cameraActive = false;
        clearInterval(state.cameraInterval);

        // Build answer cards (the correct one + 3 wrong ones)
        const allVals = [];
        for (let i = 1; i <= 9; i++) allVals.push(i);
        const wrongVals = allVals.filter(v => v !== p.answer);
        const shuffledWrong = wrongVals.sort(() => Math.random() - 0.5).slice(0, 3);
        const cards = [p.answer, ...shuffledWrong].sort(() => Math.random() - 0.5);

        container.innerHTML = `
            <div class="camera-game">
                <p class="game-instruction">📸 ${p.question}의 정답 구구단을 골라 카메라에 넣어요!</p>
                <div class="camera-layout">
                    <div class="camera-view droppable" id="camera-drop">
                        <div class="camera-target">${p.question}</div>
                        <div class="camera-slot" id="camera-slot">
                            <span class="camera-slot-hint">여기에 놓으세요 📷</span>
                        </div>
                    </div>
                    <div class="answer-cards" id="answer-cards">
                        ${cards.map(v => `
                            <div class="answer-card" draggable="true" id="card-${v}"
                                 ondragstart="event.dataTransfer.setData('text', '${v}')"
                                 onclick="app.tryDropCamera(${v})">
                                ${p.divisor} × ${v} = ${p.divisor * v}
                            </div>
                        `).join('')}
                    </div>
                </div>
                <button class="primary-btn camera-btn" id="camera-shoot-btn" onclick="app.shootCamera()" style="display:none;">
                    <i data-lucide="camera"></i> 찰칵! 📸
                </button>
            </div>
        `;
        lucide.createIcons();

        // Set up drop zone for Desktop Mouse
        const drop = document.getElementById('camera-drop');
        drop.addEventListener('dragover', e => { e.preventDefault(); drop.classList.add('drag-hover'); });
        drop.addEventListener('dragleave', () => drop.classList.remove('drag-hover'));
        drop.addEventListener('drop', e => {
            e.preventDefault();
            drop.classList.remove('drag-hover');
            const val = parseInt(e.dataTransfer.getData('text'));
            app.tryDropCamera(val);
        });

        state.cameraDropped = null;
        
        // Setup tablet touch logic
        app.initCameraTouchDrag();

    },


    renderCipherDetective(container, p) {
        container.innerHTML = `
            <div class="cipher-detective">
                <p class="game-instruction">탐정님! 문장을 읽고 나눗셈식을 완성해 보물을 찾으세요.</p>
                <div class="word-problem card">${p.text}</div>
                <div class="input-area">
                    <input type="number" id="det-a" class="math-input small"> 
                    <span>÷</span> 
                    <input type="number" id="det-b" class="math-input small"> 
                    <span>=</span> 
                    <input type="number" id="det-ans" class="math-input small">
                </div>
                <div class="treasure-box" id="treasure-box">🎁</div>
                <button class="primary-btn" onclick="app.checkDivision(5)">암호 입력</button>
            </div>
        `;
    },

    initDragDrop(itemSelector, zoneSelector, onDropCallback) {
        const items = document.querySelectorAll(itemSelector);
        const zones = document.querySelectorAll(zoneSelector);

        items.forEach(item => {
            item.addEventListener('dragstart', e => {
                e.dataTransfer.setData('text/plain', item.id);
                item.classList.add('dragging');
            });
            item.addEventListener('dragend', () => item.classList.remove('dragging'));
            
            // Touch support
            item.addEventListener('touchstart', e => {
                e.preventDefault(); // Prevent default browser actions like scrolling or selecting
                const touch = e.touches[0];
                item.style.position = 'fixed';
                item.style.zIndex = '1000';
                moveAt(touch.clientX, touch.clientY); // Use clientX/Y for fixed position

                function moveAt(clientX, clientY) {
                    item.style.left = clientX - item.offsetWidth / 2 + 'px';
                    item.style.top = clientY - item.offsetHeight / 2 + 'px';
                }

                function onTouchMove(e) {
                    e.preventDefault();
                    moveAt(e.touches[0].clientX, e.touches[0].clientY);
                }

                // Add to document to catch moves outside the item
                document.addEventListener('touchmove', onTouchMove, { passive: false });

                function onTouchEnd(e) {
                    document.removeEventListener('touchmove', onTouchMove);
                    document.removeEventListener('touchend', onTouchEnd);
                    
                    item.style.position = '';
                    item.style.zIndex = '';
                    item.style.left = '';
                    item.style.top = '';
                    
                    const touch = e.changedTouches[0];
                    // Temporarily hide the item to find what's underneath it
                    item.style.display = 'none';
                    const elementBelow = document.elementFromPoint(touch.clientX, touch.clientY);
                    item.style.display = '';
                    
                    const zone = elementBelow?.closest(zoneSelector);
                    if (zone) {
                        const targetItems = zone.querySelector('.plate-items') || zone.querySelector('.box-items');
                        if (targetItems) {
                            targetItems.appendChild(item);
                        } else {
                            zone.appendChild(item);
                        }
                        if (onDropCallback) onDropCallback(item.id, zone.id);
                    } else {
                        // Revert to original container if drop fails
                        const candySrc = document.getElementById('candy-source');
                        if (candySrc) candySrc.appendChild(item);
                    }
                }
                
                document.addEventListener('touchend', onTouchEnd);
            }, { passive: false });
        });

        zones.forEach(zone => {
            zone.addEventListener('dragover', e => {
                e.preventDefault();
                zone.classList.add('dragging-over');
            });
            zone.addEventListener('dragleave', () => {
                zone.classList.remove('dragging-over');
            });
            zone.addEventListener('drop', e => {
                e.preventDefault();
                zone.classList.remove('dragging-over');
                const id = e.dataTransfer.getData('text/plain');
                const item = document.getElementById(id);
                const targetItems = zone.querySelector('.plate-items') || zone.querySelector('.box-items');
                if (targetItems) {
                    targetItems.appendChild(item);
                    if (onDropCallback) onDropCallback(id, zone.id);
                }
            });
        });
    },

    createLocalConfetti() {
        const container = document.getElementById('game-activity');
        for (let i = 0; i < 20; i++) {
            const c = document.createElement('div');
            c.className = 'local-confetti';
            c.style.left = Math.random() * 100 + '%';
            c.style.top = Math.random() * 100 + '%';
            c.style.backgroundColor = ['#f97316', '#22c55e', '#3b82f6', '#f59e0b'][Math.floor(Math.random() * 4)];
            container.appendChild(c);
            setTimeout(() => c.remove(), 1000);
        }
    },

    updateGameProgress() {
        const pct = state.isTimeChallenge ? (state.timeLeft / (state.challengeMode === 'normal' ? 120 : 90)) * 100 : (state.currentProblemIdx / state.totalProblems) * 100;
        document.getElementById('progress-fill').style.width = `${state.isTimeChallenge ? (100 - pct) : pct}%`;
        document.getElementById('current-score').textContent = state.score;
        document.getElementById('game-title').textContent = islandData[state.currentIsland].stages[state.currentStage].name;
        
        // Add slim class for tablet layout
        const progressContainer = document.querySelector('.game-progress');
        if (state.currentIsland === 2 && state.currentStage === 1) {
            progressContainer.classList.add('slim');
        } else {
            progressContainer.classList.remove('slim');
        }
    },

    showCorrect() {
        this.showScreen('correct-modal', true);
        const island = state.currentIsland;
        const stage = state.currentStage;
        const p = state.currentProblem;
        const nextBtn = document.querySelector('.next-btn');

        const msgs = ["대단해요! 정답입니다! ✨", "와우! 수학 천재인가요? 🚀", "정확해요! 멋진걸요? 🎯"];
        const msgEl = document.getElementById('correct-msg');
        if (msgEl) msgEl.textContent = msgs[Math.floor(Math.random() * msgs.length)];
        
        let explanation = "정답의 원리를 완벽하게 이해했군요!";
        
        if (island === 1) { // Multiplication Island
            const parts = p.question.split(' × ');
            explanation = `${parts[0]}개씩 ${parts[1]}묶음은 ${parts[0]}을 ${parts[1]}번 더한 것과 같아서 ${p.question} = ${p.answer}가 된단다!`;
            if (nextBtn) nextBtn.classList.remove('large-btn');
        } else if (island === 2) { // Division Island
            if (stage === 1) { // Take Away Enhanced
                const s = p.scenario || { mode: '기본', item: '🍎' };
                explanation = `맞았어! ${s.item} ${p.total}개에서 ${p.divisor}개를 ${p.answer}번 덜어내면 0이 되지? <br>그래서 <b>${p.total} ÷ ${p.divisor} = ${p.answer}</b>인 거야!`;
                if (nextBtn) nextBtn.classList.add('large-btn');
            } else if (stage === 0) {
                const s = p.scenario || { itemStr: '사탕', itemEmoji: '🍬', targetStr: '접시', targetEmoji: '🍽️' };
                explanation = `${s.itemStr} ${p.total}개를 ${s.targetStr} ${p.divisor}개에 똑같이 나누면 ${p.answer}개씩 들어가지? 그래서 ${p.total} ÷ ${p.divisor} = ${p.answer}야.`;
                if (nextBtn) nextBtn.classList.remove('large-btn');
            } else {
                explanation = "곱셈과 나눗셈의 관계를 이용하면 복잡한 나눗셈도 아주 쉽게 풀 수 있어!";
                if (nextBtn) nextBtn.classList.remove('large-btn');
            }
        } else {
            if (nextBtn) nextBtn.classList.remove('large-btn');
        }

        const expBox = document.getElementById('explanation-box');
        if (expBox) {
            expBox.innerHTML = `
                <div class="pedagogy-text">${explanation}</div>
                ${state.combo > 1 ? `<p style="color:var(--accent); font-weight:bold; text-align:center;">${state.combo}연속 정답 보너스!</p>` : ''}
            `;
        }
    },

    showHintModal(msg) {
        this.showScreen('hint-modal', true);
        const island = state.currentIsland;
        const stage = state.currentStage;
        const p = state.currentProblem;

        let pedagogyHint = msg;

        // Custom pedagogical hints if it's a generic "wrong" message
        if (typeof msg === 'string' && (msg.includes("틀렸어요") || msg.includes("비밀"))) {
            if (island === 1) { // Multiplication Island
                if (stage === 0) {
                    const parts = p.question.split(' × ');
                    pedagogyHint = `${parts[0]}개씩 ${parts[1]}묶음이니까, ${parts[0]}을 ${parts[1]}번 더해보세요!`;
                } else {
                    pedagogyHint = "구구단을 천천히 다시 외워볼까요? 손가락으로 세어봐도 괜찮아요!";
                }
            } else if (island === 2) { // Division Island
                if (stage === 0) {
                    const s = p.scenario || { itemStr: '사탕', itemEmoji: '🍬', targetStr: '접시', targetEmoji: '🍽️' };
                    pedagogyHint = `모든 ${s.targetStr}에 ${s.itemStr}이(가) 똑같은 개수로 들어가야 해요! 다시 한 번 확인해볼까요?`;
                }
                else if (stage === 1) pedagogyHint = `${p.total}에서 ${p.divisor}를 몇 번이나 뺄 수 있을까요? 뺄 때마다 숫자를 세어보세요!`;
                else if (stage === 4 || stage === 5) pedagogyHint = "나누는 수의 구구단을 머릿속으로 다시 외워보자! 정답이 숨어있어요.";
            } else if (island === 3) { // Advanced Island
                if (stage === 2) pedagogyHint = "일의 자리 곱셈에서 올림수가 생겼는지, 그리고 그걸 십의 자리에 더했는지 꼭 확인해봐!";
            }
        }

        const hintContainer = document.getElementById('hint-text');
        if (typeof pedagogyHint === 'string' && pedagogyHint.includes('smart-hint-content')) {
            hintContainer.innerHTML = pedagogyHint;
        } else {
            hintContainer.innerHTML = `
                <div class="pedagogy-hint">힌트: ${pedagogyHint}</div>
                <p class="hint-encourage">조금만 더 생각하면 맞출 수 있어요! 화이팅! 💪</p>
            `;
        }
    },

    showResult() {
        app.stopTimer();
        document.body.classList.remove('screen-shake');
        this.showScreen('result-modal', true);
        document.getElementById('result-text').textContent = `${state.isTimeChallenge ? '시간 종료!' : '미션 완료!'} 총 ${state.score}점을 획득했습니다.`;
    },

    showRankings() {
        ui.showScreen('ranking-modal', true);
        const list = document.getElementById('rankings-content');
        if (state.rankings.length === 0) {
            list.innerHTML = "<p>아직 기록이 없습니다. 도전을 시작해보세요!</p>";
            return;
        }
        list.innerHTML = state.rankings.map((r, i) => `
            <div class="rank-item">
                <span>${i + 1}위 - ${r.name}</span>
                <span>${r.score}점 (${r.stage})</span>
            </div>
        `).join('');
    }
};

// Start
window.onload = () => app.init();
document.getElementById('game-back-btn').onclick = () => app.goHome();
