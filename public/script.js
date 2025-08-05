// API基础URL
const API_BASE_URL = ''; // 空字符串表示相对路径

// 工具函数 - 认证管理
function isAuthenticated() {
    return localStorage.getItem('authToken') !== null;
}

function setAuthenticated(token) {
    if (token) {
        localStorage.setItem('authToken', token);
    } else {
        localStorage.removeItem('authToken');
    }
}

// 工具函数 - API请求
async function apiRequest(endpoint, method = 'GET', data = null) {
    const url = `${API_BASE_URL}${endpoint}`;
    const options = {
        method,
        headers: {
            'Content-Type': 'application/json'
        }
    };
    
    // 添加认证令牌（如果有）
    const token = localStorage.getItem('authToken');
    if (token) {
        options.headers['Authorization'] = `Bearer ${token}`;
    }
    
    // 添加请求体
    if (data) {
        options.body = JSON.stringify(data);
    }
    
    try {
        const response = await fetch(url, options);
        return await response.json();
    } catch (error) {
        console.error('API请求失败:', error);
        return { success: false, message: '网络错误，请稍后重试' };
    }
}

// 工具函数 - 日期处理
function formatDate(dateString) {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString('zh-CN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
    });
}

function formatDateTime(dateString) {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleString('zh-CN');
}

// 工具函数 - URL验证
function isValidUrl(url) {
    try {
        new URL(url);
        return true;
    } catch (e) {
        return false;
    }
}

// 工具函数 - 复制到剪贴板
function copyToClipboard(text) {
    return navigator.clipboard.writeText(text);
}

// 工具函数 - 显示提示
function showToast(message) {
    const toast = document.getElementById('toast');
    const toastMessage = document.getElementById('toastMessage');
    
    if (!toast || !toastMessage) return;
    
    toastMessage.textContent = message;
    toast.classList.add('show');
    
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

// 页面权限检查
function checkAuth() {
    // 如果是需要登录的页面但未登录，则跳转
    const path = window.location.pathname;
    const isAuthPage = path.includes('login.html');
    const isAdminPage = path.includes('admin.html');
    
    if (isAdminPage && !isAuthenticated()) {
        window.location.href = 'login.html';
    }
    
    if (isAuthPage && isAuthenticated()) {
        window.location.href = 'admin.html';
    }
}

// 添加分卷下载链接输入框
function addDownloadLinkInput(placeholder = '') {
    const container = document.getElementById('downloadLinksContainer');
    if (!container) return;
    
    const newInputContainer = document.createElement('div');
    newInputContainer.className = 'flex items-center gap-2';
    
    const input = document.createElement('input');
    input.type = 'url';
    input.name = 'downloadLinks';
    input.required = true;
    input.className = 'form-input flex-grow';
    input.placeholder = placeholder || `分卷 ${container.children.length + 1} 下载链接`;
    
    const removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.className = 'remove-link-btn text-red-500 hover:text-red-600 p-2';
    removeBtn.innerHTML = '<i class="fa fa-times"></i>';
    
    // 只有当有多个输入框时才显示删除按钮
    if (container.children.length > 0) {
        removeBtn.classList.remove('hidden');
    } else {
        removeBtn.classList.add('hidden');
    }
    
    newInputContainer.appendChild(input);
    newInputContainer.appendChild(removeBtn);
    container.appendChild(newInputContainer);
    
    // 添加删除事件
    removeBtn.addEventListener('click', () => {
        newInputContainer.remove();
        
        // 更新剩余输入框的删除按钮显示状态
        const removeBtns = document.querySelectorAll('.remove-link-btn');
        if (removeBtns.length <= 1) {
            removeBtns.forEach(btn => btn.classList.add('hidden'));
        }
    });
}
