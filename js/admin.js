/* ========== 管理员后台逻辑 ========== */

let currentAdmin = null;
let confirmCallback = null;

// 页面初始化
document.addEventListener('DOMContentLoaded', function() {
    currentAdmin = getCurrentAdmin();
    if (!currentAdmin) {
        window.location.href = 'index.html';
        return;
    }
    
    document.getElementById('admin-name').textContent = currentAdmin.username;
    
    initDimensionSelects();
    loadQuestions();
    loadDimensions();
    loadUsers();
    loadAdmins();
    loadStatistics();
});

// 切换菜单
function switchMenu(menuName) {
    document.querySelectorAll('.menu-item').forEach(item => {
        item.classList.toggle('active', item.dataset.menu === menuName);
    });
    document.querySelectorAll('.panel').forEach(panel => {
        panel.classList.remove('active');
    });
    document.getElementById('panel-' + menuName).classList.add('active');
}

// ========== 题目管理 ==========
function initDimensionSelects() {
    const dims = getDimensions();
    const selects = ['filter-dimension', 'question-dimension'];
    
    selects.forEach(selectId => {
        const select = document.getElementById(selectId);
        if (!select) return;
        
        if (selectId === 'filter-dimension') {
            // select.innerHTML = '<option value="">全部维度</option>';
        }
        dims.forEach(dim => {
            const option = document.createElement('option');
            option.value = dim.id;
            option.textContent = dim.name;
            select.appendChild(option);
        });
    });
}

function loadQuestions(filterDimId = '') {
    let questions = getQuestions();
    const dims = getDimensions();
    
    if (filterDimId) {
        questions = questions.filter(q => q.dimensionId == filterDimId);
    }
    
    const tbody = document.getElementById('questions-tbody');
    let html = '';
    
    if (questions.length === 0) {
        html = '<tr><td colspan="5" style="text-align:center; padding: 40px; color: #999;">暂无题目</td></tr>';
    } else {
        questions.forEach(q => {
            const dim = dims.find(d => d.id === q.dimensionId);
            html += `
                <tr>
                    <td>${q.id}</td>
                    <td>${dim ? dim.name : '-'}</td>
                    <td>${q.text}</td>
                    <td>${q.direction === 'forward' ? '正向' : '反向'}</td>
                    <td>
                        <button class="table-btn edit" onclick="editQuestion(${q.id})">编辑</button>
                        <button class="table-btn delete" onclick="deleteQuestion(${q.id})">删除</button>
                    </td>
                </tr>
            `;
        });
    }
    
    tbody.innerHTML = html;
}

function filterQuestions() {
    const dimId = document.getElementById('filter-dimension').value;
    loadQuestions(dimId);
}

function showAddQuestionModal() {
    document.getElementById('question-modal-title').textContent = '添加题目';
    document.getElementById('edit-question-id').value = '';
    document.getElementById('question-text').value = '';
    document.getElementById('question-dimension').selectedIndex = 0;
    document.getElementById('question-direction').value = 'forward';
    document.getElementById('question-modal').style.display = 'flex';
}

function editQuestion(qid) {
    const questions = getQuestions();
    const q = questions.find(item => item.id === qid);
    if (!q) return;
    
    document.getElementById('question-modal-title').textContent = '编辑题目';
    document.getElementById('edit-question-id').value = q.id;
    document.getElementById('question-text').value = q.text;
    document.getElementById('question-dimension').value = q.dimensionId;
    document.getElementById('question-direction').value = q.direction;
    document.getElementById('question-modal').style.display = 'flex';
}

function closeQuestionModal() {
    document.getElementById('question-modal').style.display = 'none';
}

function saveQuestion() {
    const id = document.getElementById('edit-question-id').value;
    const dimensionId = parseInt(document.getElementById('question-dimension').value);
    const text = document.getElementById('question-text').value.trim();
    const direction = document.getElementById('question-direction').value;
    
    if (!dimensionId) {
        showToast('请选择所属维度', 'error');
        return;
    }
    if (!text) {
        showToast('请输入题目内容', 'error');
        return;
    }
    
    const questions = getQuestions();
    
    if (id) {
        // 编辑
        const index = questions.findIndex(q => q.id === parseInt(id));
        if (index > -1) {
            questions[index].dimensionId = dimensionId;
            questions[index].text = text;
            questions[index].direction = direction;
        }
        showToast('修改成功');
    } else {
        // 新增
        const newId = questions.length > 0 ? Math.max(...questions.map(q => q.id)) + 1 : 1;
        questions.push({
            id: newId,
            dimensionId: dimensionId,
            text: text,
            direction: direction
        });
        showToast('添加成功');
    }
    
    saveQuestions(questions);
    closeQuestionModal();
    loadQuestions(document.getElementById('filter-dimension').value);
    loadStatistics();
}

function deleteQuestion(qid) {
    showConfirm('确定要删除这道题目吗？', function() {
        const questions = getQuestions().filter(q => q.id !== qid);
        saveQuestions(questions);
        loadQuestions(document.getElementById('filter-dimension').value);
        loadStatistics();
        showToast('删除成功');
    });
}

// ========== 维度管理 ==========
function loadDimensions() {
    const dims = getDimensions();
    const questions = getQuestions();
    const grid = document.getElementById('dimension-grid');
    
    let html = '';
    dims.forEach(dim => {
        const count = questions.filter(q => q.dimensionId === dim.id).length;
        html += `
            <div class="dimension-card">
                <h4>${dim.name}</h4>
                <p>${dim.desc || '暂无描述'}</p>
                <div class="card-footer">
                    <span class="question-count">${count} 道题</span>
                    <div>
                        <button class="table-btn edit" onclick="editDimension(${dim.id})">编辑</button>
                        <button class="table-btn delete" onclick="deleteDimension(${dim.id})">删除</button>
                    </div>
                </div>
            </div>
        `;
    });
    
    if (dims.length === 0) {
        html = '<p style="color: #999; padding: 40px; text-align: center;">暂无维度</p>';
    }
    
    grid.innerHTML = html;
}

function showAddDimensionModal() {
    document.getElementById('dimension-modal-title').textContent = '添加维度';
    document.getElementById('edit-dimension-id').value = '';
    document.getElementById('dimension-name').value = '';
    document.getElementById('dimension-desc').value = '';
    document.getElementById('dimension-modal').style.display = 'flex';
}

function editDimension(dimId) {
    const dims = getDimensions();
    const dim = dims.find(d => d.id === dimId);
    if (!dim) return;
    
    document.getElementById('dimension-modal-title').textContent = '编辑维度';
    document.getElementById('edit-dimension-id').value = dim.id;
    document.getElementById('dimension-name').value = dim.name;
    document.getElementById('dimension-desc').value = dim.desc || '';
    document.getElementById('dimension-modal').style.display = 'flex';
}

function closeDimensionModal() {
    document.getElementById('dimension-modal').style.display = 'none';
}

function saveDimension() {
    const id = document.getElementById('edit-dimension-id').value;
    const name = document.getElementById('dimension-name').value.trim();
    const desc = document.getElementById('dimension-desc').value.trim();
    
    if (!name) {
        showToast('请输入维度名称', 'error');
        return;
    }
    
    const dims = getDimensions();
    
    if (id) {
        const index = dims.findIndex(d => d.id === parseInt(id));
        if (index > -1) {
            dims[index].name = name;
            dims[index].desc = desc;
        }
        showToast('修改成功');
    } else {
        const newId = dims.length > 0 ? Math.max(...dims.map(d => d.id)) + 1 : 1;
        dims.push({ id: newId, name: name, desc: desc });
        showToast('添加成功');
    }
    
    saveDimensions(dims);
    closeDimensionModal();
    loadDimensions();
    
    // 更新下拉选择
    document.getElementById('filter-dimension').innerHTML = '<option value="">全部维度</option>';
    document.getElementById('question-dimension').innerHTML = '';
    initDimensionSelects();
}

function deleteDimension(dimId) {
    const questions = getQuestions();
    const hasQuestions = questions.some(q => q.dimensionId === dimId);
    
    if (hasQuestions) {
        showToast('该维度下还有题目，无法删除', 'error');
        return;
    }
    
    showConfirm('确定要删除这个维度吗？', function() {
        const dims = getDimensions().filter(d => d.id !== dimId);
        saveDimensions(dims);
        loadDimensions();
        showToast('删除成功');
    });
}

// ========== 用户管理 ==========
function loadUsers(keyword = '') {
    let users = getUsers();
    const results = getResults();
    
    if (keyword) {
        users = users.filter(u => u.username.includes(keyword));
    }
    
    const tbody = document.getElementById('users-tbody');
    let html = '';
    
    if (users.length === 0) {
        html = '<tr><td colspan="6" style="text-align:center; padding: 40px; color: #999;">暂无用户</td></tr>';
    } else {
        users.forEach(u => {
            const result = results.find(r => r.userId === u.id);
            html += `
                <tr>
                    <td>${u.id}</td>
                    <td>${u.username}</td>
                    <td>${u.registerTime || '-'}</td>
                    <td>
                        <span class="status-badge ${u.completed ? 'done' : 'pending'}">
                            ${u.completed ? '已完成' : '未完成'}
                        </span>
                    </td>
                    <td>${result ? result.totalScore.toFixed(1) : '-'}</td>
                    <td>
                        ${result ? `<button class="table-btn view" onclick="viewUserResult(${u.id})">查看详情</button>` : ''}
                        <button class="table-btn delete" onclick="deleteUser(${u.id})">删除</button>
                    </td>
                </tr>
            `;
        });
    }
    
    tbody.innerHTML = html;
}

function searchUsers() {
    const keyword = document.getElementById('search-user').value.trim();
    loadUsers(keyword);
}

function viewUserResult(userId) {
    const result = getUserResult(userId);
    if (!result) return;
    
    let html = `
        <p><strong>用户名：</strong>${result.username}</p>
        <p><strong>提交时间：</strong>${result.submitTime}</p>
        <p><strong>综合得分：</strong>${result.totalScore.toFixed(1)} 分（${result.level}）</p>
        <hr style="margin: 15px 0; border: none; border-top: 1px solid #eee;">
        <h4 style="margin-bottom: 10px;">各维度得分</h4>
    `;
    
    Object.values(result.dimensionScores).forEach(dim => {
        html += `<p>${dim.name}：${dim.avgScore.toFixed(1)} 分</p>`;
    });
    
    html += `
        <hr style="margin: 15px 0; border: none; border-top: 1px solid #eee;">
        <h4 style="margin-bottom: 10px;">基本信息</h4>
        <p>性别：${result.demographics.gender}</p>
        <p>年龄：${result.demographics.age} 岁</p>
        <p>行业：${result.demographics.industry}</p>
        <p>工作年限：${result.demographics.workYears}</p>
        <p>AI使用频率：${result.demographics.aiFrequency}</p>
    `;
    
    document.getElementById('user-detail-content').innerHTML = html;
    document.getElementById('user-detail-modal').style.display = 'flex';
}

function closeUserDetailModal() {
    document.getElementById('user-detail-modal').style.display = 'none';
}

function deleteUser(userId) {
    showConfirm('确定要删除该用户吗？相关答题数据也会被删除。', function() {
        const users = getUsers().filter(u => u.id !== userId);
        saveUsers(users);
        
        // 同时删除答题结果
        const results = getResults().filter(r => r.userId !== userId);
        saveResults(results);
        
        loadUsers(document.getElementById('search-user').value.trim());
        loadStatistics();
        showToast('删除成功');
    });
}

// ========== 管理员账号管理 ==========
function loadAdmins() {
    const admins = getAdmins();
    const tbody = document.getElementById('admins-tbody');
    
    let html = '';
    admins.forEach(a => {
        html += `
            <tr>
                <td>${a.id}</td>
                <td>${a.username}</td>
                <td>${a.createTime || '-'}</td>
                <td>
                    ${a.username !== 'admin' ? `<button class="table-btn delete" onclick="deleteAdmin(${a.id})">删除</button>` : '<span style="color: #aaa; font-size: 12px;">超级管理员</span>'}
                </td>
            </tr>
        `;
    });
    
    tbody.innerHTML = html;
}

function showAddAdminModal() {
    document.getElementById('new-admin-username').value = '';
    document.getElementById('new-admin-password').value = '';
    document.getElementById('admin-modal').style.display = 'flex';
}

function closeAdminModal() {
    document.getElementById('admin-modal').style.display = 'none';
}

function saveAdmin() {
    const username = document.getElementById('new-admin-username').value.trim();
    const password = document.getElementById('new-admin-password').value;
    
    if (!username || !password) {
        showToast('请填写完整信息', 'error');
        return;
    }
    if (password.length < 6) {
        showToast('密码长度不能少于6位', 'error');
        return;
    }
    
    const admins = getAdmins();
    if (admins.find(a => a.username === username)) {
        showToast('该账号已存在', 'error');
        return;
    }
    
    const newId = admins.length > 0 ? Math.max(...admins.map(a => a.id)) + 1 : 1;
    admins.push({
        id: newId,
        username: username,
        password: password,
        createTime: new Date().toLocaleString()
    });
    
    saveAdmins(admins);
    closeAdminModal();
    loadAdmins();
    showToast('添加成功');
}

function deleteAdmin(adminId) {
    showConfirm('确定要删除该管理员账号吗？', function() {
        const admins = getAdmins().filter(a => a.id !== adminId);
        saveAdmins(admins);
        loadAdmins();
        showToast('删除成功');
    });
}

// ========== 数据统计 ==========
function loadStatistics() {
    const users = getUsers();
    const results = getResults();
    const questions = getQuestions();
    const dimensions = getDimensions();
    
    document.getElementById('stat-total-users').textContent = users.length;
    document.getElementById('stat-completed').textContent = users.filter(u => u.completed).length;
    document.getElementById('stat-questions').textContent = questions.length;
    
    // 平均分
    if (results.length > 0) {
        const avgScore = results.reduce((sum, r) => sum + r.totalScore, 0) / results.length;
        document.getElementById('stat-avg-score').textContent = avgScore.toFixed(1);
    } else {
        document.getElementById('stat-avg-score').textContent = '-';
    }
    
    // 各维度平均分柱状图
    const chart = document.getElementById('dimension-chart');
    let chartHtml = '';
    
    dimensions.forEach(dim => {
        const dimResults = results.filter(r => r.dimensionScores[dim.id]);
        if (dimResults.length === 0) {
            chartHtml += `
                <div class="bar-item">
                    <div class="bar-label">${dim.name}</div>
                    <div class="bar-track"><div class="bar-fill" style="width: 0%">暂无数据</div></div>
                </div>
            `;
            return;
        }
        
        const avg = dimResults.reduce((sum, r) => sum + r.dimensionScores[dim.id].avgScore, 0) / dimResults.length;
        const percent = (avg / 5) * 100;
        
        chartHtml += `
            <div class="bar-item">
                <div class="bar-label">${dim.name}</div>
                <div class="bar-track">
                    <div class="bar-fill" style="width: ${percent}%">${avg.toFixed(1)}</div>
                </div>
            </div>
        `;
    });
    
    chart.innerHTML = chartHtml;
}

// ========== 通用确认弹窗 ==========
function showConfirm(msg, callback) {
    document.getElementById('confirm-msg').textContent = msg;
    confirmCallback = callback;
    document.getElementById('confirm-modal').style.display = 'flex';
}

function closeConfirmModal() {
    document.getElementById('confirm-modal').style.display = 'none';
    confirmCallback = null;
}

function executeConfirm() {
    if (confirmCallback) {
        confirmCallback();
    }
    closeConfirmModal();
}

// ========== Toast提示 ==========
function showToast(msg, type = 'success') {
    const toast = document.getElementById('toast');
    toast.textContent = msg;
    toast.className = 'toast show ' + type;
    
    setTimeout(() => {
        toast.className = 'toast';
    }, 2000);
}
