/* ========== 数据存储模块 ========== */
// 使用 localStorage 持久化存储数据

const STORAGE_KEYS = {
    USERS: 'survey_users',
    ADMINS: 'survey_admins',
    QUESTIONS: 'survey_questions',
    DIMENSIONS: 'survey_dimensions',
    RESULTS: 'survey_results',
    CURRENT_USER: 'survey_current_user',
    CURRENT_ADMIN: 'survey_current_admin'
};

// ========== 通用存储方法 ==========
function getData(key, defaultValue) {
    const data = localStorage.getItem(key);
    return data ? JSON.parse(data) : defaultValue;
}

function setData(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
}

// ========== 用户相关 ==========
function getUsers() {
    return getData(STORAGE_KEYS.USERS, []);
}

function saveUsers(users) {
    setData(STORAGE_KEYS.USERS, users);
}

function setCurrentUser(user) {
    setData(STORAGE_KEYS.CURRENT_USER, user);
}

function getCurrentUser() {
    return getData(STORAGE_KEYS.CURRENT_USER, null);
}

// ========== 管理员相关 ==========
function getAdmins() {
    return getData(STORAGE_KEYS.ADMINS, []);
}

function saveAdmins(admins) {
    setData(STORAGE_KEYS.ADMINS, admins);
}

function setCurrentAdmin(admin) {
    setData(STORAGE_KEYS.CURRENT_ADMIN, admin);
}

function getCurrentAdmin() {
    return getData(STORAGE_KEYS.CURRENT_ADMIN, null);
}

// ========== 维度相关 ==========
function getDimensions() {
    return getData(STORAGE_KEYS.DIMENSIONS, []);
}

function saveDimensions(dimensions) {
    setData(STORAGE_KEYS.DIMENSIONS, dimensions);
}

// ========== 题目相关 ==========
function getQuestions() {
    return getData(STORAGE_KEYS.QUESTIONS, []);
}

function saveQuestions(questions) {
    setData(STORAGE_KEYS.QUESTIONS, questions);
}

// ========== 答题结果相关 ==========
function getResults() {
    return getData(STORAGE_KEYS.RESULTS, []);
}

function saveResults(results) {
    setData(STORAGE_KEYS.RESULTS, results);
}

function getUserResult(userId) {
    const results = getResults();
    return results.find(r => r.userId === userId);
}

// ========== 登出 ==========
function logout() {
    localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
    localStorage.removeItem(STORAGE_KEYS.CURRENT_ADMIN);
    window.location.href = 'index.html';
}

// ========== 初始化默认数据 ==========
function initDefaultData() {
    // 初始化默认管理员
    if (getAdmins().length === 0) {
        const defaultAdmins = [{
            id: 1,
            username: 'admin',
            password: 'admin123',
            createTime: new Date().toLocaleString()
        }];
        saveAdmins(defaultAdmins);
    }

    // 初始化默认维度
    if (getDimensions().length === 0) {
        const defaultDimensions = [
            { id: 1, name: '学习动机', desc: '内在学习目标导向与任务价值感知' },
            { id: 2, name: '自主学习', desc: '元认知计划、时间管理与环境调控能力' },
            { id: 3, name: '信息筛选', desc: '在海量信息中快速定位有效内容的能力' },
            { id: 4, name: '批判性思维', desc: '对信息真伪、逻辑合理性的甄别判断能力' },
            { id: 5, name: 'AI工具使用策略', desc: 'AI工具选型、提示词设计与结果校验方法' },
            { id: 6, name: '反思与迁移', desc: '学习复盘总结与知识迁移应用能力' },
            { id: 7, name: '认知负荷', desc: '使用AI过程中的心理努力与脑力消耗程度' }
        ];
        saveDimensions(defaultDimensions);
    }

    // 初始化默认题目
    if (getQuestions().length === 0) {
        const defaultQuestions = [
            // 学习动机维度
            { id: 1, dimensionId: 1, text: '我享受学习新知识带来的成就感', direction: 'forward' },
            { id: 2, dimensionId: 1, text: '即使没有外部要求，我也会主动学习新技能', direction: 'forward' },
            { id: 3, dimensionId: 1, text: '我认为持续学习对职业发展非常重要', direction: 'forward' },
            { id: 4, dimensionId: 1, text: '遇到难题时，我会因为想搞懂而坚持钻研', direction: 'forward' },
            { id: 5, dimensionId: 1, text: '我学习主要是为了应付任务或考试', direction: 'reverse' },
            
            // 自主学习维度
            { id: 6, dimensionId: 2, text: '我会为自己制定明确的学习计划和目标', direction: 'forward' },
            { id: 7, dimensionId: 2, text: '我能合理安排时间，按计划完成学习任务', direction: 'forward' },
            { id: 8, dimensionId: 2, text: '学习时我能排除干扰，保持专注', direction: 'forward' },
            { id: 9, dimensionId: 2, text: '我会定期反思自己的学习方法是否有效', direction: 'forward' },
            { id: 10, dimensionId: 2, text: '我经常拖延，不到最后不开始学习', direction: 'reverse' },
            
            // 信息筛选维度
            { id: 11, dimensionId: 3, text: '面对大量信息时，我能快速找到核心要点', direction: 'forward' },
            { id: 12, dimensionId: 3, text: '我善于使用关键词精准搜索所需信息', direction: 'forward' },
            { id: 13, dimensionId: 3, text: '我能区分信息的重要程度，优先关注关键内容', direction: 'forward' },
            { id: 14, dimensionId: 3, text: '获取信息时，我习惯从多个渠道交叉验证', direction: 'forward' },
            { id: 15, dimensionId: 3, text: '信息太多时我会感到混乱，不知道看什么', direction: 'reverse' },
            
            // 批判性思维维度
            { id: 16, dimensionId: 4, text: '看到一个观点时，我会思考其论据是否充分', direction: 'forward' },
            { id: 17, dimensionId: 4, text: '我不轻易接受权威或大多数人的观点', direction: 'forward' },
            { id: 18, dimensionId: 4, text: '我能识别信息中存在的逻辑漏洞或偏见', direction: 'forward' },
            { id: 19, dimensionId: 4, text: '面对问题时，我习惯从多角度思考再下结论', direction: 'forward' },
            { id: 20, dimensionId: 4, text: '我通常直接接受看到的信息，不会多想', direction: 'reverse' },
            
            // AI工具使用策略维度
            { id: 21, dimensionId: 5, text: '我知道在什么场景下选择哪类AI工具最合适', direction: 'forward' },
            { id: 22, dimensionId: 5, text: '我能写出清晰、有效的提示词让AI产出好结果', direction: 'forward' },
            { id: 23, dimensionId: 5, text: '使用AI生成内容后，我会进行必要的检查和修改', direction: 'forward' },
            { id: 24, dimensionId: 5, text: '我会主动探索AI的新功能和新用法', direction: 'forward' },
            { id: 25, dimensionId: 5, text: '我直接复制AI的输出，不做任何修改就使用', direction: 'reverse' },
            
            // 反思与迁移维度
            { id: 26, dimensionId: 6, text: '完成一项任务后，我会总结经验教训', direction: 'forward' },
            { id: 27, dimensionId: 6, text: '我能把一个领域学到的方法应用到其他领域', direction: 'forward' },
            { id: 28, dimensionId: 6, text: '我会记录自己的学习心得和重要知识点', direction: 'forward' },
            { id: 29, dimensionId: 6, text: '遇到类似问题时，我能快速联想到之前的经验', direction: 'forward' },
            { id: 30, dimensionId: 6, text: '事情做完就结束了，我很少回头总结', direction: 'reverse' },
            
            // 认知负荷维度
            { id: 31, dimensionId: 7, text: '使用AI处理复杂任务时，我感到心理压力很大', direction: 'reverse' },
            { id: 32, dimensionId: 7, text: '甄别AI输出内容的真伪让我感到疲惫', direction: 'reverse' },
            { id: 33, dimensionId: 7, text: '同时处理多个AI工具的信息让我应接不暇', direction: 'reverse' }
        ];
        saveQuestions(defaultQuestions);
    }
}
