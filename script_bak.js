// --- DATA STORES ---
const islandData = {
    1: {
        name: '怨깆뀍援ш뎄??, emoji: '?룤截?, color: 'orange',
        stages: [
            { name: '臾띠뼱 ?멸린', emoji: '?뜋', desc: '?㏃뀍怨?怨깆뀍???곌껐 怨좊━瑜?諛곗썙?? },
            { name: '?⑤퀎 吏묒쨷 ?숈뒿', emoji: '?뱴', desc: '?닿? ?먰븯???⑥쓣 怨⑤씪??留덉뒪??' },
            { name: '?붽린 臾댄븳 ?섏쟾', emoji: '?뷂툘', desc: '紐ъ뒪?곕? 臾쇰━移섎ŉ 援ш뎄?⑥쓣 ?몄썙??, quest: 15 },
            { name: '?쒓컙 ?쒗븳 梨뚮┛吏', emoji: '??, desc: '蹂댄넻/?꾩쟾 紐⑤뱶瑜??좏깮???ㅻ젰??戮먮궡?몄슂!' }
        ]
    },
    2: {
        name: '?섎닓??寃뚯엫??, emoji: '?렞', color: 'green',
        stages: [
            { name: '怨듯룊???섎닎', emoji: '?뜫', desc: '?묒떆???묎컳???섎닠 ?댁븘?? },
            { name: '?숈룞 ?쒖뼱?닿린', emoji: '?뜋', desc: '臾띠쓬?쇰줈 ?쒖뼱?닿린 ??묒쟾!', quest: 15 },
            { name: '嫄곗슱 留덈쾿', emoji: '?첑', desc: '怨깆뀍?붾굹?쀬뀍 蹂???좊땲硫붿씠?? },
            { name: '??蹂???곗뒿', emoji: '?숋툘', desc: '?섎닓?덉쓣 怨깆뀍?쇰줈 諛붽퓭 ?湲? },
            { name: '?뺣떟 移대찓??, emoji: '?벝', desc: '?뺣떟??蹂댁씪 ??李곗뭇! 珥ъ쁺?댁슂' },
            { name: '?뷀샇 ?먯젙', emoji: '?빑截?, desc: '?섏떇???꾩꽦??蹂대Ъ??李얠븘?? }
        ]
    },
    3: {
        name: '怨깆뀍 留덈쾿??, emoji: '??, color: 'blue',
        stages: [
            { name: '(紐뉗떗) 횞 (紐?', emoji: '?㎟', desc: '??紐⑦삎 湲곗큹 ?곌뎄' },
            { name: '?щ┝ ?녿뒗 怨깆뀍', emoji: '?숋툘', desc: '李④렐李④렐 ??대킄?? },
            { name: '?щ┝ 二쇱쓽蹂?1?④퀎', emoji: '?좑툘', desc: '??쓽 ?먮━ ?щ┝ 二쇱쓽!' },
            { name: '?щ┝ 二쇱쓽蹂?2?④퀎', emoji: '?뵦', desc: '?쇱쓽 ?먮━ ?щ┝ 二쇱쓽!' },
            { name: '?곗냽 ?щ┝ 留덈쾿', emoji: '?챷', desc: '怨좉툒 留덈쾿?ъ쓽 ?곸뿭' },
            { name: '?ㅼ깮???붾━??, emoji: '?뫅?랅윂?, desc: '二쇰갑?먯꽌 ?곕뒗 ?섑븰' }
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
    },

    updateRankings() {
        localStorage.setItem('math_park_rankings', JSON.stringify(state.rankings));
        this.updateHomeRankings();
    },

    updateHomeRankings() {
        const top3 = state.rankings.slice(0, 3);
        const container = document.getElementById('home-rankings');
        if (top3.length === 0) {
            container.innerHTML = '<p style="color:rgba(255,255,255,0.5)">?꾩쟾?먮? 湲곕떎由ш퀬 ?덉뼱??</p>';
            return;
        }
        container.innerHTML = top3.map((r, i) => `
            <div class="mini-rank-item">
                <span>${i + 1}??${r.name}</span>
                <span>${r.score}??/span>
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
            title.textContent = '蹂댄넻 ?쒖씠??;
            title.classList.add('title-normal');
            icon.textContent = '狩?;
            desc.classList.add('details-normal');
            desc.innerHTML = `
                <div class="detail-row">
                    <div class="detail-title">???쒓컙: 90珥?/div>
                    <div class="detail-desc desc-normal">異⑸텇???쒓컙??媛吏怨?泥쒖쿇?? ?뺥솗?섍쾶 ??대킄??</div>
                </div>
                <div class="detail-row">
                    <div class="detail-title">?뱴 臾몄젣:</div>
                    <div class="detail-desc desc-normal">?ъ슫 援ш뎄??(2~5????二쇰줈 ?섏???/div>
                </div>
                <div class="detail-row">
                    <div class="detail-title">?렞 紐⑺몴:</div>
                    <div class="detail-desc desc-normal">?뺥솗?섍쾶 留롮씠 ?몃뒗 寃껋씠 以묒슂?댁슂! ?뮣</div>
                </div>
            `;
        } else {
            title.textContent = '?꾩쟾 ?쒖씠??;
            title.classList.add('title-hard');
            icon.textContent = '?뵦';
            desc.classList.add('details-hard');
            desc.innerHTML = `
                <div class="detail-row">
                    <div class="detail-title">???쒓컙: 60珥?/div>
                    <div class="detail-desc desc-hard">?쒓컙??珥됰컯?댁슂! 鍮좊Ⅴ寃???댁빞 ?댁슂! ??/div>
                </div>
                <div class="detail-row">
                    <div class="detail-title">?뱴 臾몄젣:</div>
                    <div class="detail-desc desc-hard">?대젮??援ш뎄??(6~9?? + ?⑥젙 臾몄젣媛 ?욎뿬 ?덉뼱??</div>
                </div>
                <div class="detail-row">
                    <div class="detail-title">?렕 ?밸퀎 湲곕뒫:</div>
                    <div class="detail-desc desc-hard">
                        ?뵦 ?곗냽 ?뺣떟 ??肄ㅻ낫 諛쒕룞!<br>
                        ?좑툘 10珥??⑥쑝硫??붾㈃??源쒕묀源쒕묀!<br>
                        ?먯닔??肄ㅻ낫???곕씪 諛곗쑉???믪븘?몄슂!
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
            ghost.textContent = '?뫛';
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
                return { question: `${a} 횞 ${b}`, answer: a * b };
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
                        { itemStr: '?ы깢', itemEmoji: '?뜫', targetStr: '?묒떆', targetEmoji: '?띂截? },
                        { itemStr: '?ш낵', itemEmoji: '?뜋', targetStr: '諛붽뎄??, targetEmoji: '?㎈' },
                        { itemStr: '?λ궃媛?, itemEmoji: '?㎏', targetStr: '?곸옄', targetEmoji: '?벀' },
                        { itemStr: '援ъ뒳', itemEmoji: '?뵰', targetStr: '二쇰㉧??, targetEmoji: '?썚截? },
                        { itemStr: '梨?, itemEmoji: '?뱴', targetStr: '梨낃퐘??, targetEmoji: '?뾼截? },
                        { itemStr: '珥덉퐳由?, itemEmoji: '?뜪', targetStr: '遊됱?', targetEmoji: '?썚截? }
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
                                    { mode: '嫄댁텞媛', text: `?섎Т ?꾨쭑 {total}媛쒕? {divisor}媛쒖뵫 ?섎늻???명?由щ? 留뚮벊?덈떎.`, item: '?さ', target: '?명?由?, color: '#fdf5e6' },
                                    { mode: '?쒓낵??, text: `荑좏궎 {total}媛쒕? {divisor}媛쒖뵫 ?곸옄???댁뒿?덈떎.`, item: '?뜧', target: '?곸옄', color: '#fff5f5' },
                                    { mode: '苑껋쭛', text: `苑?{total}?≪씠瑜?{divisor}?≪씠??臾띠뼱 苑껊떎諛쒖쓣 留뚮벊?덈떎.`, item: '?뮁', target: '苑껊떎諛?, color: '#f5fff5' }
                                ];
                                const scenario = scenarios[Math.floor(Math.random() * scenarios.length)];
                                
                                pool.push({ total: d * a, divisor: d, answer: a, type: 'take-away', scenario: scenario });
                            }
                        });
                        state.problemPool = pool; // 4+5+6 = 15 problems
                    }
                    p = state.problemPool[state.currentProblemIdx];
                } else if (stage === 2) { // Mirror magic
                    const a = Math.floor(Math.random() * 8) + 2;
                    const b = Math.floor(Math.random() * 9) + 1;
                    p = { a, b, res: a * b, type: 'mirror' };
                } else if (stage === 3 || stage === 4) { // Conversion or Camera
                    const b = Math.floor(Math.random() * 8) + 2;
                    const ans = Math.floor(Math.random() * 9) + 1;
                    p = { question: `${b * ans} 첨 ${b}`, divisor: b, target: b * ans, answer: ans, type: 'div-conv' };
                } else if (stage === 5) { // Detective
                    const b = Math.floor(Math.random() * 7) + 3;
                    const ans = Math.floor(Math.random() * 6) + 2;
                    const total = b * ans;
                    const templates = [
                        { text: `泥좎닔媛 ?ы깢 ${total}媛쒕? 移쒓뎄 ${b}紐낆뿉寃??묎컳???섎늻??二쇰젮怨??⑸땲?? ??紐낆뿉寃?紐?媛쒖뵫 二쇱뼱???좉퉴??`, a: total, b: b, ans: ans },
                        { text: `諛붽뎄?덉뿉 ?ш낵 ${total}媛쒓? ?덉뒿?덈떎. ?닿쾬????遊됱???${b}媛쒖뵫 ?댁쑝硫?紐⑤몢 紐?遊됱?媛 ?좉퉴??`, a: total, b: b, ans: ans },
                        { text: `?고븘 ${total}?먮（瑜??곸옄 ${b}媛쒖뿉 ?묎컳???섎늻???ｌ쑝???⑸땲?? ???곸옄??紐??먮（???ㅼ뼱媛덇퉴??`, a: total, b: b, ans: ans }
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
                if (stage === 0) { // (紐뉗떗) x (紐?
                    const a = (Math.floor(Math.random() * 8) + 2) * 10;
                    const b = Math.floor(Math.random() * 4) + 2;
                    p = { question: `${a} 횞 ${b}`, answer: a * b, type: 'base10' };
                } else if (stage === 1) { // No carry
                    const a = Math.floor(Math.random() * 3) + 1; // 1, 2, 3
                    const b = Math.floor(Math.random() * 3) + 1; // 1, 2, 3
                    const c = 2; // Fixed multiplier for simplicity or small rand
                    const mult = Math.floor(Math.random() * 2) + 2;
                    // Ensure no carry: a*mult < 10, b*mult < 10
                    // Let's just pick small numbers
                    const tens = Math.floor(Math.random() * 3) + 1;
                    const ones = Math.floor(Math.random() * 3) + 1;
                    const factor = Math.floor(Math.random() * 2) + 2;
                    p = { question: `${tens}${ones} 횞 ${factor}`, answer: (tens * 10 + ones) * factor, type: 'vertical-no-carry' };
                } else if (stage === 2) { // Tens carry (WAS stage 3)
                    const factor = Math.floor(Math.random() * 5) + 2;
                    const tens = Math.floor(Math.random() * (9 - Math.ceil(10/factor) + 1)) + Math.ceil(10/factor);
                    const ones = Math.floor(Math.random() * Math.floor(9/factor)) + 1;
                    p = { question: `${tens}${ones} 횞 ${factor}`, answer: (tens * 10 + ones) * factor, type: 'vertical-carry-tens' };
                } else if (stage === 3) { // Units carry (WAS stage 2)
                    const tens = Math.floor(Math.random() * 4) + 1;
                    const factor = Math.floor(Math.random() * 4) + 2;
                    const ones = Math.floor(Math.random() * (9 - Math.ceil(10/factor) + 1)) + Math.ceil(10/factor); 
                    p = { question: `${tens}${ones} 횞 ${factor}`, answer: (tens * 10 + ones) * factor, type: 'vertical-carry-ones' };
                } else if (stage === 4) { // Double carry
                    const factor = Math.floor(Math.random() * 6) + 3;
                    const tens = Math.floor(Math.random() * 5) + 4;
                    const ones = Math.floor(Math.random() * 5) + 4;
                    p = { question: `${tens}${ones} 횞 ${factor}`, answer: (tens * 10 + ones) * factor, type: 'vertical-carry-double' };
                } else if (stage === 5) { // Real life cooking
                    const items = [
                        { name: '?ш?', unit: '??, count: 30, emoji: '?쪡' },
                        { name: '?곗쑀', unit: '??, count: 12, emoji: '?쪢' },
                        { name: '鍮?, unit: '遊됱?', count: 15, emoji: '?뜛' },
                        { name: '?ш낵', unit: '諛뺤뒪', count: 24, emoji: '?뜋' }
                    ];
                    const item = items[Math.floor(Math.random() * items.length)];
                    const mult = Math.floor(Math.random() * 3) + 2;
                    p = { 
                        question: `${item.name} ??${item.unit}??${item.count}媛쒓? ?ㅼ뼱?덉뼱?? ${mult}${item.unit}?먮뒗 珥?紐?媛쒓? ?덉쓣源뚯슂?`,
                        answer: item.count * mult,
                        item: item,
                        mult: mult,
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
        if (Number(userAns) === Number(state.currentProblem.answer)) {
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
                ui.showHintModal("李ъ뒪瑜??ъ슜?덉뼱?? ??몄?留??ㅼ떆 湲고쉶瑜?以꾧쾶??");
            } else {
                ui.showHintModal("?꾩돺吏留???몄뼱?? ?ㅼ떆 ??踰??앷컖?대낫?몄슂. (?뺣떟? 鍮꾨?!)");
            }
        }
    },

    doTakeAway() {
        if (state.takeAwayRemaining <= 0) return;
        if (state.takeAwayRemaining < state.takeAwayDivisor) {
            ui.showHintModal("???댁긽 類??섍? ?놁뼱?? ?대? 紐⑤몢 類먯뼱??");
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
                a.classList.add('removed');
                a.style.opacity = '0';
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
            if (remainEl) {
                remainEl.textContent = state.takeAwayRemaining;
                remainEl.classList.add('pop');
                setTimeout(() => remainEl.classList.remove('pop'), 300);
            }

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
                const s = state.currentProblem.scenario || { target: '踰? };

                if (ansSection) {
                    ansSection.style.visibility = 'visible';
                    ansSection.classList.add('fade-in');
                }
                if (waitMsg) waitMsg.style.display = 'none';
                if (completionMsg) {
                    const unit = s.target || '媛?;
                    completionMsg.textContent = `珥?${state.takeAwayCount}媛쒖쓽 ${unit}媛 ?꾩꽦?섏뿀?듬땲??`;
                    completionMsg.style.display = 'block';
                }

                ui.createLocalConfetti();
            }
        }, 300);
    },

    handleKeypad(key) {
        if (!state.focusedDivisionBox) {
            // Default to first box if none focused
            const boxes = document.querySelectorAll('.digit-box.empty');
            if (boxes.length > 0) this.focusDivisionBox(boxes[0].id);
            else return;
        }
        
        const box = document.getElementById(state.focusedDivisionBox);
        if (!box) return;

        if (key === 'C') {
            box.textContent = '';
            box.classList.add('empty');
        } else if (key === '??) {
            if (state.currentIsland === 2 && state.currentStage === 0) this.checkDivision(0);
            else if (state.currentIsland === 2 && state.currentStage === 1) this.checkTakeAway();
            else if (state.focusedVerticalBox) app.checkVerticalAnswer(); // Fallback for island 3
        } else {
            // Check if it's a multi-digit input stage or single digit
            // For division inputs, let's allow up to 2-3 digits
            let current = box.textContent;
            if (current.length < 3) {
                box.textContent = current + key;
                box.classList.remove('empty');
            }
        }
    },

    checkTakeAway() {
        const p = state.currentProblem;
        const div = parseInt(document.getElementById('take-dividend')?.textContent);
        const dor = parseInt(document.getElementById('take-divisor')?.textContent);
        const ans = parseInt(document.getElementById('take-quotient')?.textContent);

        if (isNaN(div) || isNaN(dor) || isNaN(ans)) {
            ui.showHintModal("?섎닓?덉떇??鍮덉뭏??紐⑤몢 梨꾩썙二쇱꽭??");
            return;
        }

        if (div === p.total && dor === p.divisor && ans === p.answer) {
            this.checkAnswer(ans);
        } else {
            ui.showHintModal("?섎닓?덉떇??臾몄젣 ?곹솴怨?留욌뒗吏 ?ㅼ떆 ?뺤씤?대낫?몄슂!");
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
                const s = p.scenario || { itemStr: '?ы깢', itemEmoji: '?뜫', targetStr: '?묒떆', targetEmoji: '?띂截? };
                ui.showHintModal(`紐⑤뱺 ${s.targetStr}???묎컳? 媛쒖닔??${s.itemStr}??媛) ?닿꺼???댁슂! ${s.itemEmoji}`);
                return;
            }
            const typedDiv = parseInt(document.getElementById('share-dividend')?.textContent);
            const typedDor = parseInt(document.getElementById('share-divisor')?.textContent);
            const typedAns = parseInt(document.getElementById('share-quotient')?.textContent);

            if (isNaN(typedDiv) || isNaN(typedDor) || isNaN(typedAns)) {
                ui.showHintModal('燧뉛툘 ?섎닓?덉떇??紐⑤몢 ?꾩꽦??蹂댁꽭??');
                return;
            }
            if (typedDiv === p.total && typedDor === p.divisor && typedAns === p.answer) {
                this.checkAnswer(typedAns);
            } else {
                ui.showHintModal("?섎닓?덉떇???곹솴怨?留욎? ?딆븘?? ?ㅼ떆 ?뺤씤?대낵源뚯슂?");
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
                document.getElementById('treasure-box').textContent = '?뭿';
                document.getElementById('treasure-box').classList.add('open');
                setTimeout(() => this.checkAnswer(ans), 1000);
            } else {
                ui.showHintModal("?앹쓣 臾몄옣?쇰줈 ?ㅼ떆 ?뺤씤?대킄!");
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
            const parts = p.question.split(' 횞 ');
            const a = parseInt(parts[0]);
            const b = parseInt(parts[1]);
            
            if (state.currentStage === 0) { // Grouping
                msg = `吏湲덉? <b>${a}</b>媛쒖뵫 <b>${b}</b>臾띠쓬???뚯븘蹂닿퀬 ?덈꽕! <br> ${a}??${b}踰??뷀븯硫??쇰쭏媛 ?좉퉴?`;
            } else {
                msg = `<b>${a}</b>媛쒖뵫 <b>${b}</b>臾띠쓬???덈꽕?? <br> 援ш뎄??<b>${a}??/b>???몄썙蹂댁옄!`;
            }
            
            // Visual Hint
            for(let i=0; i<b; i++) {
                visualHint += `<div class="hint-row">`;
                for(let j=0; j<a; j++) visualHint += '?뜋';
                visualHint += `</div>`;
            }
        } else if (state.currentIsland === 2) { // Division
            if (state.currentStage === 1) { // Take Away
                const s = p.scenario || { mode: '湲곕낯', item: '?뜋' };
                msg = `${s.item} <b>${p.total}</b>?먯꽌 <b>${p.divisor}</b>媛쒖뵫 紐?踰덉씠???쒖뼱?????덉쓣源뚯슂? <br> ${s.mode === '嫄댁텞媛' ? '?섎Т ?꾨쭑' : (s.mode === '?쒓낵?? ? '荑좏궎' : '苑?)}??<b>${p.divisor}</b>媛쒖뵫 臾띠뼱蹂쇨퉴??`;
                
                // Visual Hint
                let remaining = p.total;
                while (remaining > 0) {
                    visualHint += `<div class="hint-group">`;
                    for(let i=0; i<Math.min(remaining, p.divisor); i++) visualHint += s.item;
                    visualHint += `</div>`;
                    remaining -= p.divisor;
                }
            } else if (state.currentStage === 0) { // Fair Share
                const s = p.scenario || { itemStr: '?ы깢', itemEmoji: '?뜫', targetStr: '?묒떆', targetEmoji: '?띂截? };
                msg = `${s.itemEmoji} <b>${p.total}</b>媛쒕? <b>${p.divisor}</b>怨녹뿉 ?묎컳???섎늻硫?紐?媛쒖뵫?쇨퉴?`;
                visualHint = `? 횞 ${p.divisor} = ${p.total}`;
            } else {
                msg = "嫄곌씀濡?怨깆뀍???앷컖?대낫?몄슂! <br> ?대뼡 ?섏뿉 ?섎늻???섎? 怨깊븯硫?泥섏쓬 ?レ옄媛 ?좉퉴??";
                visualHint = `<div class="mirror-hint">? 횞 ${p.divisor || p.b} = ${p.total || p.res}</div>`;
            }
        } else {
            msg = "?먮━ ?섎? ?섎굹???대낵源?";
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
        const name = document.getElementById('player-name').value.trim() || '?듬챸';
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
            slot.innerHTML = `<div class="card-in-camera">${p.divisor} 횞 ${val} = ${p.divisor * val}</div>`;
        }
        const btn = document.getElementById('camera-shoot-btn');
        if (btn) btn.style.display = 'block';
    },

    shootCamera() {
        if (state.cameraDropped === null || state.cameraDropped === undefined) {
            ui.showHintModal('癒쇱? 移대뱶瑜?移대찓?쇱뿉 ?ｌ뼱二쇱꽭??');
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
        } else if (key === '??) {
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
            ui.showHintModal("?뺣떟 移몄쓣 紐⑤몢 梨꾩썙二쇱꽭??");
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
                        <button class="stage-btn blue-btn" onclick="app.showChallengeInfo('normal', event)">狩?蹂댄넻</button>
                        <button class="stage-btn pink-btn" onclick="app.showChallengeInfo('hard', event)">?뵦 ?꾩쟾</button>
                    </div>
                `;
            } else {
                actionArea = `
                    <div class="stage-actions">
                        <button class="stage-btn orange-btn" onclick="app.startStage(${id}, ${idx})">?쒖옉?섍린 ??</button>
                    </div>
                `;
            }
            
            return `
            <div class="stage-item ${isTimeChallenge ? 'no-hover' : ''}">
                <div class="stage-info">
                    <span class="stage-emoji">${s.emoji}</span>
                    <div class="stage-text">
                        <h3>${idx + 1}?④퀎: ${s.name}</h3>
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
            if (stage === 0) this.renderBase10Game(container, p);
            else if (stage >= 1 && stage <= 4) this.renderVerticalGame(container, p);
            else if (stage === 5) this.renderCookingGame(container, p);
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
        const parts = p.question.split(' 횞 ');
        const a = parseInt(parts[0]);
        const b = parseInt(parts[1]);
        
        let groupsHtml = '';
        for (let i = 0; i < b; i++) {
            let items = '';
            for (let j = 0; j < a; j++) items += '<span class="item-emoji">?뜋</span>';
            groupsHtml += `<div class="group-box">${items}</div>`;
        }

        container.innerHTML = `
            <div id="grouping-game" class="grouping-game">
                <div class="game-content-top">
                    <p class="game-instruction">${a}媛쒖뵫 ${b}臾띠쓬? ?꾨? 紐?媛쒖씪源뚯슂?</p>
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
        const a = parseInt(p.question.split(' 횞 ')[0]);
        const b = parseInt(p.question.split(' 횞 ')[1]);
        const tens = a / 10;
        
        let groupsHtml = '';
        for (let i = 0; i < b; i++) {
            let sticks = '';
            for (let j = 0; j < tens; j++) sticks += '<div class="block-stick"></div>';
            groupsHtml += `
                <div class="base10-group">
                    <div class="group-label">${i+1}踰덉㎏ 臾띠쓬</div>
                    <div class="sticks-container">${sticks}</div>
                </div>
            `;
        }

        container.innerHTML = `
            <div class="base10-game">
                <p class="game-instruction">10媛쒕뱾????紐⑦삎??珥?紐?媛쒖씤吏 ?몄뼱蹂닿퀬 ?꾩껜 媛쒖닔瑜?留욎떠蹂댁꽭??</p>
                <div class="base10-layout">${groupsHtml}</div>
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

    renderVerticalGame(container, p) {
        const parts = p.question.split(' 횞 ');
        const a = parts[0]; // e.g. "70"
        const b = parts[1]; // e.g. "2"
        const result = (parseInt(a) * parseInt(b)).toString();
        const digitCount = result.length; // 2 or 3

        container.innerHTML = `
            <div class="vertical-magic-game">
                <div class="vertical-arithmetic-card">
                    <div class="math-columns">
                        <!-- Carry Row -->
                        <div class="math-row carry-row">
                            <div class="digit-box carry empty" id="carry" onclick="app.focusVerticalBox('carry')"></div>
                            <div class="spacer"></div>
                        </div>
                        
                        <!-- Problem Row 1 -->
                        <div class="math-row">
                            <span class="num-top">${a}</span>
                        </div>
                        
                        <!-- Problem Row 2 -->
                        <div class="math-row multiplier-row">
                            <span class="op">횞</span>
                            <span class="num-bottom">${b}</span>
                        </div>
                        
                        <div class="math-line"></div>
                        
                        <!-- Result Row -->
                        <div class="math-row result-boxes">
                            ${digitCount === 3 ? `<div class="digit-box result empty" id="digit-hundreds" onclick="app.focusVerticalBox('digit-hundreds')"></div>` : ''}
                            <div class="digit-box result empty" id="digit-tens" onclick="app.focusVerticalBox('digit-tens')"></div>
                            <div class="digit-box result empty" id="digit-ones" onclick="app.focusVerticalBox('digit-ones')"></div>
                        </div>
                    </div>
                </div>
                
                <div class="interaction-area">
                    <button class="primary-btn confirm-btn" onclick="app.checkVerticalAnswer()">?뺤씤</button>
                    
                    <div class="keypad-zone">
                        <div class="keypad small">
                            ${[1, 2, 3, 4, 5, 6, 7, 8, 9, 'C', 0].map(k => `
                                <button class="key-btn" onclick="app.handleVerticalKeypad('${k}')">${k}</button>
                            `).join('')}
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        // Initial focus
        setTimeout(() => app.focusVerticalBox('digit-ones'), 100);
    },

    renderCookingGame(container, p) {
        container.innerHTML = `
            <div class="cooking-game">
                <div class="recipe-card">
                    <div class="recipe-header">
                        <span class="recipe-emoji">${p.item.emoji}</span>
                        <h2>?ㅻ뒛???붾━ ?щ즺 以鍮?/h2>
                    </div>
                    <div class="recipe-content">
                        <p class="word-problem">${p.question}</p>
                    </div>
                </div>
                <div class="options-grid centered">
                    ${this.generateOptions(p.answer).map(opt => `
                        <button class="option-btn" onclick="app.checkAnswer(${opt})">${opt}</button>
                    `).join('')}
                </div>
            </div>
        `;
    },

    generateOptions(correct) {
        const opts = new Set([correct]);
        while (opts.size < 4) {
            const offset = Math.floor(Math.random() * 10) + 1;
            opts.add(Math.random() > 0.5 ? correct + offset : Math.max(0, correct - offset));
        }
        return [...opts].sort(() => Math.random() - 0.5);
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
        const s = p.scenario || { itemStr: '?ы깢', itemEmoji: '?뜫', targetStr: '?묒떆', targetEmoji: '?띂截? };
        container.innerHTML = `
            <div id="sharing-game" class="sharing-drag-game">
                <p class="game-instruction">${s.itemEmoji} ${s.itemStr} ${p.total}媛쒕? ${s.targetStr} ${p.divisor}媛쒖뿉 ?묎컳???섎닠 ?댁쑝?몄슂!</p>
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
                    <p class="eq-label">?륅툘 ?섎닓?덉떇???꾩꽦??蹂댁꽭??</p>
                    <div class="eq-row large">
                        <div class="digit-box large empty" id="share-dividend" onclick="app.focusDivisionBox('share-dividend')"></div>
                        <span class="eq-op">첨</span>
                        <div class="digit-box large empty" id="share-divisor" onclick="app.focusDivisionBox('share-divisor')"></div>
                        <span class="eq-op">=</span>
                        <div class="digit-box large empty" id="share-quotient" onclick="app.focusDivisionBox('share-quotient')"></div>
                    </div>
                </div>
                <div class="action-footer">
                    <button class="primary-btn check-btn" onclick="app.checkDivision(0)">?섎닎 ?꾨즺! ??/button>
                </div>
            </div>
        `;
        this.initDragDrop('.candy', '.drop-zone');
        setTimeout(() => app.focusDivisionBox('share-dividend'), 100);
    },

    renderTakeAwayDrag(container, p) {
        state.takeAwayCount = 0;
        state.takeAwayRemaining = p.total;
        state.takeAwayDivisor = p.divisor;
        state.takeAwayAnswer = p.answer;
        state.subtractionHistory = [];

        const s = p.scenario || { mode: '湲곕낯', text: '?ш낵 {total}媛쒖뿉??{divisor}媛쒖뵫 ?쒖뼱蹂댁옄!', item: '?뜋', target: '踰?, color: '#fff' };
        const instruction = s.text.replace('{total}', p.total).replace('{divisor}', p.divisor);

        // Adjust item size based on total
        let itemSize = "3rem";
        if (p.total > 40) itemSize = "2rem";
        else if (p.total > 20) itemSize = "2.5rem";

        container.innerHTML = `
            <div id="subtraction-game-stage" class="tablet-layout">
                <!-- Left: Operation Zone -->
                <div class="op-zone" style="background-color: ${s.color}; border-radius: 20px;">
                    <div class="instruction-bar">
                        ${s.item} ${instruction} (?⑥? ?? <span id="remaining-count">${p.total}</span>)
                    </div>
                    <div id="apple-source" class="apple-grid-auto" onclick="app.doTakeAway()" style="--apple-size: ${itemSize}">
                        ${Array(p.total).fill(0).map((_, i) => `<div class="apple-item premium" id="apple-${i}">${s.item}</div>`).join('')}
                    </div>
                    <div class="formula-box-large">
                        <div id="subtraction-formula" class="subtraction-formula" style="font-size: 3.5rem;">${p.total} = ${p.total}</div>
                    </div>
                </div>

                <!-- Right: Input Zone -->
                <div class="input-zone">
                    <div id="answer-section" class="answer-section-tablet" style="visibility: hidden;">
                        <div class="final-equation-large" style="font-size: 2.5rem; display: flex; align-items: center; gap: 10px; justify-content: center;">
                            <div class="digit-box empty" id="take-dividend" onclick="app.focusDivisionBox('take-dividend')"></div>
                            <span>첨</span>
                            <div class="digit-box empty" id="take-divisor" onclick="app.focusDivisionBox('take-divisor')"></div>
                            <span>=</span>
                            <div class="digit-box empty" id="take-quotient" onclick="app.focusDivisionBox('take-quotient')"></div>
                        </div>
                        <div id="completion-msg" class="completion-msg" style="display: none; margin-bottom: 20px; font-size: 1.5rem; color: #2ecc71; font-weight: bold; text-align: center;"></div>
                        <div class="keypad">
                            ${[1, 2, 3, 4, 5, 6, 7, 8, 9, 'C', 0, '??].map(k => `
                                <button class="key-btn" onclick="app.handleKeypad('${k}')">${k}</button>
                            `).join('')}
                        </div>
                    </div>
                    <div id="wait-msg" class="wait-msg">臾쇨굔??癒쇱? 紐⑤몢 ?쒖뼱?댁꽭??</div>
                </div>
            </div>
        `;
        setTimeout(() => {
            if (document.getElementById('take-dividend')) app.focusDivisionBox('take-dividend');
        }, 100);
    },


    renderMirrorMagic(container, p) {
        container.innerHTML = `
            <div class="mirror-magic">
                <p class="game-instruction">嫄곗슱 留덈쾿! 怨깆뀍怨??섎닓?덉쓽 愿怨꾨? ?뚯븘蹂댁븘??</p>
                <div class="magic-layout">
                    <div class="formula multiplication" id="mult-formula">
                        <span class="num">${p.a}</span> 횞 <span class="num">${p.b}</span> = <span class="num res">${p.res}</span>
                    </div>
                    <div class="magic-mirror">??/div>
                    <div class="formula division" id="div-formula">
                        <span class="num res">${p.res}</span> 첨 <span class="num">${p.a}</span> = <span class="num">${p.b}</span>
                    </div>
                </div>
                <div class="quiz-box" style="margin-top: 30px;">
                    <h3>鍮덉뭏??梨꾩썙蹂댁꽭??</h3>
                    <div class="problem-text">${p.res} 첨 ${p.b} = <input type="number" id="mirror-ans" class="math-input"></div>
                    <button class="primary-btn" onclick="app.checkDivision(2)">?뺣떟 ?뺤씤</button>
                </div>
            </div>
        `;
        // Simple animation trigger
        setTimeout(() => {
            document.querySelectorAll('.num').forEach(n => n.classList.add('glow'));
        }, 500);
    },

    renderConversion(container, p) {
        container.innerHTML = `
            <div class="conversion-game">
                <p class="game-instruction">?섎닓?덉쓣 ?닿껐?섍린 ?꾪빐 怨깆뀍?앹쑝濡?諛붽퓭蹂댁꽭??</p>
                <div class="conversion-layout">
                    <div class="step">?섎닓?? ${p.question} = <span class="blank">?</span></div>
                    <div class="arrow">??/div>
                    <div class="step">怨깆뀍: ${p.divisor} 횞 <input type="number" id="conv-ans" class="math-input"> = ${p.target}</div>
                </div>
                <button class="primary-btn" onclick="app.checkDivision(3)">蹂???꾨즺!</button>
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
                <p class="game-instruction">?벝 ${p.question}???뺣떟 援ш뎄?⑥쓣 怨⑤씪 移대찓?쇱뿉 ?ｌ뼱??</p>
                <div class="camera-layout">
                    <div class="camera-view droppable" id="camera-drop">
                        <div class="camera-target">${p.question}</div>
                        <div class="camera-slot" id="camera-slot">
                            <span class="camera-slot-hint">?ш린???볦쑝?몄슂 ?벜</span>
                        </div>
                    </div>
                    <div class="answer-cards" id="answer-cards">
                        ${cards.map(v => `
                            <div class="answer-card" draggable="true" id="card-${v}"
                                 ondragstart="event.dataTransfer.setData('text', '${v}')"
                                 onclick="app.tryDropCamera(${v})">
                                ${p.divisor} 횞 ${v} = ${p.divisor * v}
                            </div>
                        `).join('')}
                    </div>
                </div>
                <button class="primary-btn camera-btn" id="camera-shoot-btn" onclick="app.shootCamera()" style="display:none;">
                    <i data-lucide="camera"></i> 李곗뭇! ?벝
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
                <p class="game-instruction">?먯젙?? 臾몄옣???쎄퀬 ?섎닓?덉떇???꾩꽦??蹂대Ъ??李얠쑝?몄슂.</p>
                <div class="word-problem card">${p.text}</div>
                <div class="input-area">
                    <input type="number" id="det-a" class="math-input small"> 
                    <span>첨</span> 
                    <input type="number" id="det-b" class="math-input small"> 
                    <span>=</span> 
                    <input type="number" id="det-ans" class="math-input small">
                </div>
                <div class="treasure-box" id="treasure-box">?럞</div>
                <button class="primary-btn" onclick="app.checkDivision(5)">?뷀샇 ?낅젰</button>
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

        const msgs = ["??⑦빐?? ?뺣떟?낅땲?? ??, "??? ?섑븰 泥쒖옱?멸??? ??", "?뺥솗?댁슂! 硫뗭쭊嫄몄슂? ?렞"];
        const msgEl = document.getElementById('correct-msg');
        if (msgEl) msgEl.textContent = msgs[Math.floor(Math.random() * msgs.length)];
        
        let explanation = "?뺣떟???먮━瑜??꾨꼍?섍쾶 ?댄빐?덇뎔??";
        
        if (island === 1) { // Multiplication Island
            const parts = p.question.split(' 횞 ');
            explanation = `${parts[0]}媛쒖뵫 ${parts[1]}臾띠쓬? ${parts[0]}??${parts[1]}踰??뷀븳 寃껉낵 媛숈븘??${p.question} = ${p.answer}媛 ?쒕떒??`;
            if (nextBtn) nextBtn.classList.remove('large-btn');
        } else if (island === 2) { // Division Island
            if (stage === 1) { // Take Away Enhanced
                explanation = `留욎븯?? ?뜋 ${p.total}媛쒖뿉??${p.divisor}媛쒕? ${p.answer}踰??쒖뼱?대㈃ 0???섏?? <br>洹몃옒??<b>${p.total} 첨 ${p.divisor} = ${p.answer}</b>??嫄곗빞!`;
                if (nextBtn) nextBtn.classList.add('large-btn');
            } else if (stage === 0) {
                const s = p.scenario || { itemStr: '?ы깢', itemEmoji: '?뜫', targetStr: '?묒떆', targetEmoji: '?띂截? };
                explanation = `${s.itemStr} ${p.total}媛쒕? ${s.targetStr} ${p.divisor}媛쒖뿉 ?묎컳???섎늻硫?${p.answer}媛쒖뵫 ?ㅼ뼱媛吏? 洹몃옒??${p.total} 첨 ${p.divisor} = ${p.answer}??`;
                if (nextBtn) nextBtn.classList.remove('large-btn');
            } else {
                explanation = "怨깆뀍怨??섎닓?덉쓽 愿怨꾨? ?댁슜?섎㈃ 蹂듭옟???섎닓?덈룄 ?꾩＜ ?쎄쾶 ? ???덉뼱!";
                if (nextBtn) nextBtn.classList.remove('large-btn');
            }
        } else {
            if (nextBtn) nextBtn.classList.remove('large-btn');
        }

        const expBox = document.getElementById('explanation-box');
        if (expBox) {
            expBox.innerHTML = `
                <div class="pedagogy-text">${explanation}</div>
                ${state.combo > 1 ? `<p style="color:var(--accent); font-weight:bold; text-align:center;">${state.combo}?곗냽 ?뺣떟 蹂대꼫??</p>` : ''}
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
        if (typeof msg === 'string' && (msg.includes("??몄뼱??) || msg.includes("鍮꾨?"))) {
            if (island === 1) { // Multiplication Island
                if (stage === 0) {
                    const parts = p.question.split(' 횞 ');
                    pedagogyHint = `${parts[0]}媛쒖뵫 ${parts[1]}臾띠쓬?대땲源? ${parts[0]}??${parts[1]}踰??뷀빐蹂댁꽭??`;
                } else {
                    pedagogyHint = "援ш뎄?⑥쓣 泥쒖쿇???ㅼ떆 ?몄썙蹂쇨퉴?? ?먭??쎌쑝濡??몄뼱遊먮룄 愿쒖갖?꾩슂!";
                }
            } else if (island === 2) { // Division Island
                if (stage === 0) {
                    const s = p.scenario || { itemStr: '?ы깢', itemEmoji: '?뜫', targetStr: '?묒떆', targetEmoji: '?띂截? };
                    pedagogyHint = `紐⑤뱺 ${s.targetStr}??${s.itemStr}??媛) ?묎컳? 媛쒖닔濡??ㅼ뼱媛???댁슂! ?ㅼ떆 ??踰??뺤씤?대낵源뚯슂?`;
                }
                else if (stage === 1) pedagogyHint = `${p.total}?먯꽌 ${p.divisor}瑜?紐?踰덉씠??類????덉쓣源뚯슂? 類??뚮쭏???レ옄瑜??몄뼱蹂댁꽭??`;
                else if (stage === 4 || stage === 5) pedagogyHint = "?섎늻???섏쓽 援ш뎄?⑥쓣 癒몃┸?띿쑝濡??ㅼ떆 ?몄썙蹂댁옄! ?뺣떟???⑥뼱?덉뼱??";
            } else if (island === 3) { // Advanced Island
                if (stage === 2) pedagogyHint = "?쇱쓽 ?먮━ 怨깆뀍?먯꽌 ?щ┝?섍? ?앷꼈?붿?, 洹몃━怨?洹멸구 ??쓽 ?먮━???뷀뻽?붿? 瑗??뺤씤?대킄!";
            }
        }

        const hintContainer = document.getElementById('hint-text');
        if (typeof pedagogyHint === 'string' && pedagogyHint.includes('smart-hint-content')) {
            hintContainer.innerHTML = pedagogyHint;
        } else {
            hintContainer.innerHTML = `
                <div class="pedagogy-hint">?뚰듃: ${pedagogyHint}</div>
                <p class="hint-encourage">議곌툑留????앷컖?섎㈃ 留욎텧 ???덉뼱?? ?붿씠?? ?뮞</p>
            `;
        }
    },

    showResult() {
        app.stopTimer();
        document.body.classList.remove('screen-shake');
        this.showScreen('result-modal', true);
        document.getElementById('result-text').textContent = `${state.isTimeChallenge ? '?쒓컙 醫낅즺!' : '誘몄뀡 ?꾨즺!'} 珥?${state.score}?먯쓣 ?띾뱷?덉뒿?덈떎.`;
    },

    showRankings() {
        ui.showScreen('ranking-modal', true);
        const list = document.getElementById('rankings-content');
        if (state.rankings.length === 0) {
            list.innerHTML = "<p>?꾩쭅 湲곕줉???놁뒿?덈떎. ?꾩쟾???쒖옉?대낫?몄슂!</p>";
            return;
        }
        list.innerHTML = state.rankings.map((r, i) => `
            <div class="rank-item">
                <span>${i + 1}??- ${r.name}</span>
                <span>${r.score}??(${r.stage})</span>
            </div>
        `).join('');
    }
};

// Start
window.onload = () => app.init();
document.getElementById('game-back-btn').onclick = () => app.goHome();
