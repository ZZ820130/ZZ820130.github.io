/* ========== 用户端问卷逻辑 ========== */

let currentUser = null;
let questions = [];
let dimensions = [];
let answers = {}; // { questionId: score }

// 页面初始化
document.addEventListener('DOMContentLoaded', function() {
    currentUser = getCurrentUser();
    if (!currentUser) {
        window.location.href = 'index.html';
        return;
    }
    
    document.getElementById('welcome-text').textContent = '欢迎您，' + currentUser.username;
    
    questions = getQuestions();
    dimensions = getDimensions();
    
    // 检查是否已答过题
    const existingResult = getUserResult(currentUser.id);
    if (existingResult) {
        showResult(existingResult);
        return;
    }
    
    renderDimensionTabs();
    renderQuestions();
    updateProgress();
});

// 渲染维度标签
function renderDimensionTabs() {
    const tabsContainer = document.getElementById('dimension-tabs');
    const surveyDims = dimensions.filter(d => d.id !== 7); // 认知负荷单独处理
    
    let html = '';
    surveyDims.forEach((dim, index) => {
        html += `<div class="dim-tab ${index === 0 ? 'active' : ''}" onclick="scrollToDimension(${dim.id})">${dim.name}</div>`;
    });
    tabsContainer.innerHTML = html;
}

// 滚动到指定维度
function scrollToDimension(dimId) {
    document.querySelectorAll('.dim-tab').forEach(tab => tab.classList.remove('active'));
    event.target.classList.add('active');
    const section = document.getElementById('dim-section-' + dimId);
    if (section) {
        section.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
}

// 渲染所有题目
function renderQuestions() {
    const area = document.getElementById('questions-area');
    const surveyDims = dimensions.filter(d => d.id !== 7); // 认知负荷在最后单独展示
    
    let html = '';
    let qNum = 1;
    
    surveyDims.forEach(dim => {
        const dimQuestions = questions.filter(q => q.dimensionId === dim.id);
        if (dimQuestions.length === 0) return;
        
        html += `<div id="dim-section-${dim.id}" class="dimension-section">`;
        html += `<h3 style="margin: 25px 0 15px; color: #667eea; font-size: 16px;">${dim.name}</h3>`;
        
        dimQuestions.forEach(q => {
            html += renderQuestion(q, qNum);
            qNum++;
        });
        
        html += '</div>';
    });
    
    // 认知负荷题目放在最后
    const cognitiveQuestions = questions.filter(q => q.dimensionId === 7);
    if (cognitiveQuestions.length > 0) {
        html += `<div id="dim-section-7" class="dimension-section">`;
        html += `<h3 style="margin: 25px 0 15px; color: #667eea; font-size: 16px;">认知负荷自评</h3>`;
        html += `<p style="font-size: 13px; color: #888; margin-bottom: 15px;">请根据您使用AI工具学习时的实际感受作答</p>`;
        
        cognitiveQuestions.forEach(q => {
            html += renderQuestion(q, qNum);
            qNum++;
        });
        html += '</div>';
    }
    
    area.innerHTML = html;
}

// 渲染单道题
function renderQuestion(question, num) {
    return `
        <div class="question-item" data-qid="${question.id}">
            <div class="question-text">
                <span class="question-number">${num}.</span>
                ${question.text}
            </div>
            <div class="likert-options">
                <div class="likert-option" onclick="selectOption(${question.id}, 1, this)">
                    <span class="score-num">1</span>
                    完全不符合
                </div>
                <div class="likert-option" onclick="selectOption(${question.id}, 2, this)">
                    <span class="score-num">2</span>
                    比较不符合
                </div>
                <div class="likert-option" onclick="selectOption(${question.id}, 3, this)">
                    <span class="score-num">3</span>
                    不确定
                </div>
                <div class="likert-option" onclick="selectOption(${question.id}, 4, this)">
                    <span class="score-num">4</span>
                    比较符合
                </div>
                <div class="likert-option" onclick="selectOption(${question.id}, 5, this)">
                    <span class="score-num">5</span>
                    完全符合
                </div>
            </div>
        </div>
    `;
}

// 选择选项
function selectOption(qid, score, el) {
    answers[qid] = score;
    
    // 更新UI
    const options = el.parentElement.querySelectorAll('.likert-option');
    options.forEach(opt => opt.classList.remove('selected'));
    el.classList.add('selected');
    
    updateProgress();
}

// 更新进度条
function updateProgress() {
    const total = questions.length;
    const answered = Object.keys(answers).length;
    const percent = Math.round((answered / total) * 100);
    
    document.getElementById('progress-fill').style.width = percent + '%';
    document.getElementById('progress-text').textContent = percent + '%';
}

// 提交问卷
function submitSurvey() {
    const total = questions.length;
    const answered = Object.keys(answers).length;
    
    if (answered < total) {
        showModal('还有 ' + (total - answered) + ' 道题未作答，请完成全部题目后提交。');
        return;
    }
    
    // 收集人口学信息
    const demographics = {
        gender: document.getElementById('demo-gender').value,
        age: document.getElementById('demo-age').value,
        industry: document.getElementById('demo-industry').value,
        workYears: document.getElementById('demo-years').value,
        aiFrequency: document.getElementById('demo-ai-freq').value
    };
    
    if (!demographics.gender || !demographics.age || !demographics.industry) {
        showModal('请填写完整的基本信息。');
        return;
    }
    
    // 计算各维度得分
    const dimensionScores = {};
    dimensions.forEach(dim => {
        const dimQuestions = questions.filter(q => q.dimensionId === dim.id);
        if (dimQuestions.length === 0) return;
        
        let totalScore = 0;
        dimQuestions.forEach(q => {
            let score = answers[q.id];
            if (q.direction === 'reverse') {
                score = 6 - score; // 反向计分
            }
            totalScore += score;
        });
        
        const avgScore = totalScore / dimQuestions.length;
        dimensionScores[dim.id] = {
            name: dim.name,
            rawScore: totalScore,
            avgScore: avgScore,
            percentile: 0,
            questionCount: dimQuestions.length
        };
    });
    
    // 计算综合得分（排除认知负荷维度）
    const mainDims = dimensions.filter(d => d.id !== 7);
    let totalAvg = 0;
    mainDims.forEach(dim => {
        if (dimensionScores[dim.id]) {
            totalAvg += dimensionScores[dim.id].avgScore;
        }
    });
    const totalScore = totalAvg / mainDims.length;
    
    // 等级评定
    let level = '';
    if (totalScore >= 4.2) level = '优秀';
    else if (totalScore >= 3.5) level = '良好';
    else if (totalScore >= 2.8) level = '合格';
    else level = '待提升';
    
    // 保存结果
    const result = {
        userId: currentUser.id,
        username: currentUser.username,
        submitTime: new Date().toLocaleString(),
        demographics: demographics,
        answers: { ...answers },
        dimensionScores: dimensionScores,
        totalScore: totalScore,
        level: level
    };
    
    const results = getResults();
    results.push(result);
    saveResults(results);
    
    // 更新用户状态
    const users = getUsers();
    const userIndex = users.findIndex(u => u.id === currentUser.id);
    if (userIndex > -1) {
        users[userIndex].completed = true;
        saveUsers(users);
        currentUser.completed = true;
        setCurrentUser(currentUser);
    }
    
    showResult(result);
}

// 显示结果
function showResult(result) {
    document.getElementById('survey-section').style.display = 'none';
    document.getElementById('result-section').style.display = 'block';
    
    // 综合得分
    document.getElementById('total-score').textContent = result.totalScore.toFixed(1);
    
    // 等级
    const levelBadge = document.getElementById('level-badge');
    levelBadge.textContent = result.level;
    if (result.level === '优秀') {
        levelBadge.style.background = 'linear-gradient(135deg, #67c23a, #85ce61)';
    } else if (result.level === '良好') {
        levelBadge.style.background = 'linear-gradient(135deg, #409eff, #66b1ff)';
    } else if (result.level === '合格') {
        levelBadge.style.background = 'linear-gradient(135deg, #e6a23c, #ebb563)';
    } else {
        levelBadge.style.background = 'linear-gradient(135deg, #f56c6c, #f78989)';
    }
    
    // 各维度得分条
    const scoresHtml = [];
    Object.values(result.dimensionScores).forEach(dim => {
        const percent = (dim.avgScore / 5) * 100;
        scoresHtml.push(`
            <div class="dim-score-item">
                <div class="dim-score-name">${dim.name}</div>
                <div class="dim-score-bar">
                    <div class="dim-score-fill" style="width: ${percent}%"></div>
                </div>
                <div class="dim-score-num">${dim.avgScore.toFixed(1)}</div>
            </div>
        `);
    });
    document.getElementById('dimension-scores').innerHTML = scoresHtml.join('');
    
    // 认知负荷诊断
    const cognitiveScore = result.dimensionScores[7]?.avgScore || 0;
    let cognitiveText = '';
    if (cognitiveScore >= 4) {
        cognitiveText = '<p><strong>高认知负荷风险</strong></p><p>您在使用AI工具时感受到较高的心理压力和脑力消耗。可能的原因包括：信息甄别负担重、多工具切换频繁、对AI输出不信任导致反复校验等。</p><p>建议：简化AI工作流，建立固定的信息校验清单，减少不必要的反复检查。</p>';
    } else if (cognitiveScore >= 3) {
        cognitiveText = '<p><strong>中等认知负荷</strong></p><p>您在使用AI过程中有一定的脑力消耗，但整体在可承受范围内。部分复杂任务场景下可能感到吃力。</p><p>建议：优化提示词质量，提升单次输出的可用性，减少反复修改调整的次数。</p>';
    } else {
        cognitiveText = '<p><strong>低认知负荷状态</strong></p><p>您在使用AI工具时心态轻松，脑力消耗较低，能够高效地借助AI完成任务。</p><p>建议：保持当前良好的使用习惯，可尝试更复杂的AI协作场景进一步提升效率。</p>';
    }
    document.getElementById('cognitive-load-result').innerHTML = cognitiveText;
    
    // 提升建议
    const suggestions = generateSuggestions(result.dimensionScores);
    document.getElementById('suggestions').innerHTML = suggestions;
}

// 生成提升建议
function generateSuggestions(dimensionScores) {
    // 找出得分最低的两个维度
    const sortedDims = Object.entries(dimensionScores)
        .filter(([id]) => parseInt(id) !== 7) // 排除认知负荷
        .sort((a, b) => a[1].avgScore - b[1].avgScore)
        .slice(0, 2);
    
    const suggestionMap = {
        1: {
            title: '学习动机提升建议',
            tips: [
                '设定阶段性小目标，每完成一个给自己小奖励，建立正反馈循环',
                '找到学习内容与个人兴趣的结合点，从内在兴趣驱动学习',
                '加入学习社群或找学习伙伴，利用社交动力保持学习热情',
                '定期回顾成长轨迹，可视化自己的进步，增强自我效能感'
            ]
        },
        2: {
            title: '自主学习能力提升建议',
            tips: [
                '使用番茄工作法（25分钟专注+5分钟休息）训练专注力',
                '每周日晚规划下周学习任务，拆解为每日可执行的小任务',
                '学习前清理桌面，关闭无关通知，创造无干扰环境',
                '建立错题/难点笔记，定期复盘薄弱环节'
            ]
        },
        3: {
            title: '信息筛选能力提升建议',
            tips: [
                '搜索前先明确信息需求，列出3-5个关键词再开始检索',
                '优先查看权威来源和高可信度渠道的信息',
                '训练"扫读-定位-精读"三步阅读法，先浏览标题和首尾段',
                '建立个人信息分类体系，用标签管理收藏的优质内容'
            ]
        },
        4: {
            title: '批判性思维提升建议',
            tips: [
                '看到任何观点时先问三个问题：论据是什么？来源可靠吗？有反例吗？',
                '练习识别常见逻辑谬误：以偏概全、诉诸权威、虚假因果等',
                '主动接触对立观点，强迫自己从反方角度思考',
                '重要决策前做"利弊清单"，列出至少3个支持和3个反对理由'
            ]
        },
        5: {
            title: 'AI工具使用策略提升建议',
            tips: [
                '学习结构化提示词写法：角色设定+任务描述+输出要求+约束条件',
                '建立个人提示词模板库，常用场景直接复用优化后的prompt',
                '对AI输出采用"三段校验法"：事实核查→逻辑检查→风格调整',
                '定期探索新工具，对比不同工具在各场景下的优劣势'
            ]
        },
        6: {
            title: '反思与迁移能力提升建议',
            tips: [
                '每日花5分钟写"学习日记"，记录当天收获和疑问',
                '完成项目后做复盘文档：做得好的、可改进的、学到的方法',
                '尝试用费曼学习法：把学到的知识讲给别人听，检验是否真的理解',
                '遇到新问题时，先联想"之前类似场景用了什么方法"'
            ]
        }
    };
    
    let html = '';
    sortedDims.forEach(([dimId, dim]) => {
        const sug = suggestionMap[dimId];
        if (sug) {
            html += `<h4>📌 ${sug.title}</h4><ul>`;
            sug.tips.forEach(tip => {
                html += `<li>${tip}</li>`;
            });
            html += '</ul>';
        }
    });
    
    return html;
}

// 弹窗
function showModal(msg) {
    document.getElementById('modal-msg').textContent = msg;
    document.getElementById('msg-modal').style.display = 'flex';
}

function closeModal() {
    document.getElementById('msg-modal').style.display = 'none';
}
