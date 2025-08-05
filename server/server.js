const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const { Low, JSONFile } = require('lowdb');
const { v4: uuidv4 } = require('uuid');
const path = require('path');

// 初始化Express应用
const app = express();
const PORT = process.env.PORT || 3000;

// JWT配置（实际生产环境中应使用环境变量）
const JWT_SECRET = 'your-secret-key-change-in-production';
const JWT_EXPIRES_IN = '24h';

// 初始化数据库
const db = new Low(new JSONFile(path.join(__dirname, 'db.json')));
async function initDB() {
  await db.read();
  db.data ||= {
    admin: {
      username: 'admin',
      password: 'admin123' // 实际生产环境中应使用加密存储
    },
    software: [],
    licenseKeys: []
  };
  await db.write();
}
initDB();

// 中间件
app.use(cors());
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, '../public')));

// 认证中间件
function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  
  if (!token) {
    return res.status(401).json({ success: false, message: '未授权访问' });
  }
  
  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ success: false, message: '令牌无效或已过期' });
    }
    req.user = user;
    next();
  });
}

// 生成随机卡密
function generateLicenseKey() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let key = '';
  
  // 生成格式如 XXXXX-XXXXX-XXXXX-XXXXX-XXXXX 的卡密
  for (let i = 0; i < 5; i++) {
    for (let j = 0; j < 5; j++) {
      key += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    if (i < 4) key += '-';
  }
  
  return key;
}

// API路由
// 登录
app.post('/api/login', async (req, res) => {
  const { username, password } = req.body;
  
  await db.read();
  const admin = db.data.admin;
  
  if (username === admin.username && password === admin.password) {
    // 生成JWT令牌
    const token = jwt.sign(
      { username: admin.username },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN }
    );
    
    return res.json({
      success: true,
      token,
      message: '登录成功'
    });
  }
  
  res.json({
    success: false,
    message: '用户名或密码错误'
  });
});

// 获取软件列表
app.get('/api/software', async (req, res) => {
  await db.read();
  res.json({
    success: true,
    data: db.data.software
  });
});

// 添加软件
app.post('/api/software', authenticateToken, async (req, res) => {
  const { name, type, downloadLinks } = req.body;
  
  if (!name || !type || !downloadLinks || !downloadLinks.length) {
    return res.json({
      success: false,
      message: '请填写完整的软件信息'
    });
  }
  
  await db.read();
  
  // 检查是否已存在同名软件
  const existing = db.data.software.find(s => s.name === name);
  if (existing) {
    return res.json({
      success: false,
      message: '已存在同名软件'
    });
  }
  
  const newSoftware = {
    id: uuidv4(),
    name,
    type,
    downloadLinks,
    createdAt: new Date().toISOString()
  };
  
  db.data.software.push(newSoftware);
  await db.write();
  
  res.json({
    success: true,
    data: newSoftware,
    message: '软件添加成功'
  });
});

// 删除软件
app.delete('/api/software/:id', authenticateToken, async (req, res) => {
  const { id } = req.params;
  
  await db.read();
  
  // 删除软件
  const softwareIndex = db.data.software.findIndex(s => s.id === id);
  if (softwareIndex === -1) {
    return res.json({
      success: false,
      message: '软件不存在'
    });
  }
  
  db.data.software.splice(softwareIndex, 1);
  
  // 删除关联的卡密
  db.data.licenseKeys = db.data.licenseKeys.filter(k => k.softwareId !== id);
  
  await db.write();
  
  res.json({
    success: true,
    message: '软件已删除'
  });
});

// 生成卡密
app.post('/api/license-keys', authenticateToken, async (req, res) => {
  const { softwareId, count, validDays, allowReuse } = req.body;
  
  if (!softwareId || !count || !validDays) {
    return res.json({
      success: false,
      message: '请填写完整的卡密信息'
    });
  }
  
  await db.read();
  
  // 检查软件是否存在
  const software = db.data.software.find(s => s.id === softwareId);
  if (!software) {
    return res.json({
      success: false,
      message: '软件不存在'
    });
  }
  
  // 生成卡密
  const newKeys = [];
  const today = new Date();
  
  for (let i = 0; i < count; i++) {
    // 计算过期日期
    const expiryDate = new Date();
    expiryDate.setDate(today.getDate() + validDays);
    
    const key = {
      id: uuidv4(),
      key: generateLicenseKey(),
      softwareId,
      softwareName: software.name,
      createdAt: today.toISOString(),
      expiryDate: expiryDate.toISOString(),
      used: false,
      usedAt: null,
      allowReuse: allowReuse || false
    };
    
    newKeys.push(key);
    db.data.licenseKeys.push(key);
  }
  
  await db.write();
  
  res.json({
    success: true,
    data: newKeys,
    message: `成功生成 ${count} 个卡密`
  });
});

// 获取卡密列表
app.get('/api/license-keys', authenticateToken, async (req, res) => {
  await db.read();
  res.json({
    success: true,
    data: db.data.licenseKeys
  });
});

// 删除卡密
app.delete('/api/license-keys/:id', authenticateToken, async (req, res) => {
  const { id } = req.params;
  
  await db.read();
  
  const keyIndex = db.data.licenseKeys.findIndex(k => k.id === id);
  if (keyIndex === -1) {
    return res.json({
      success: false,
      message: '卡密不存在'
    });
  }
  
  db.data.licenseKeys.splice(keyIndex, 1);
  await db.write();
  
  res.json({
    success: true,
    message: '卡密已删除'
  });
});

// 验证卡密
app.post('/api/validate-license', async (req, res) => {
  const { key } = req.body;
  
  if (!key) {
    return res.json({
      success: false,
      message: '请输入卡密'
    });
  }
  
  await db.read();
  
  // 查找卡密
  const licenseKey = db.data.licenseKeys.find(k => k.key === key.trim());
  
  // 卡密不存在
  if (!licenseKey) {
    return res.json({
      success: false,
      message: '无效的卡密'
    });
  }
  
  // 检查是否过期
  const now = new Date();
  const expiryDate = new Date(licenseKey.expiryDate);
  if (now > expiryDate) {
    return res.json({
      success: false,
      message: `卡密已过期，有效期至: ${new Date(licenseKey.expiryDate).toLocaleDateString()}`
    });
  }
  
  // 检查是否已使用且不允许重复使用
  if (licenseKey.used && !licenseKey.allowReuse) {
    return res.json({
      success: false,
      message: `卡密已使用，使用时间: ${licenseKey.usedAt ? new Date(licenseKey.usedAt).toLocaleString() : ''}`
    });
  }
  
  // 查找关联的软件
  const software = db.data.software.find(s => s.id === licenseKey.softwareId);
  if (!software) {
    return res.json({
      success: false,
      message: '卡密有效，但关联的软件不存在'
    });
  }
  
  // 标记卡密为已使用（如果不允许重复使用）
  if (!licenseKey.allowReuse) {
    licenseKey.used = true;
    licenseKey.usedAt = new Date().toISOString();
    await db.write();
  }
  
  res.json({
    success: true,
    data: {
      software,
      licenseKey
    },
    message: '卡密验证成功'
  });
});

// 前端页面路由
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/index.html'));
});

app.get('/login', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/login.html'));
});

app.get('/admin', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/admin.html'));
});

// 启动服务器
app.listen(PORT, () => {
  console.log(`服务器运行在 http://localhost:${PORT}`);
});
