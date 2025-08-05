# 网络验证系统

一个基于Web的卡密验证系统，支持生成卡密、验证卡密以及提供软件下载链接功能。系统支持跨浏览器使用，数据统一存储在服务器。

## 功能特点

- 管理员登录认证
- 软件信息管理（添加、删除软件，支持单个文件和分卷下载）
- 卡密生成（可设置有效期和使用次数）
- 卡密验证（跨浏览器支持）
- 验证成功后提供下载链接

## 项目结构
network-validation-system/
├── public/              # 前端文件
│   ├── index.html       # 用户卡密验证页面
│   ├── login.html       # 管理员登录页面
│   ├── admin.html       # 卡密管理页面
│   ├── styles.css       # 样式文件
│   └── script.js        # 前端脚本
├── server/              # 后端文件
│   ├── server.js        # 服务器主文件
│   └── db.json          # 数据库文件
├── package.json         # 项目依赖
└── README.md            # 项目说明
## 安装与使用

1. 克隆仓库git clone https://github.com/yourusername/network-validation-system.git
cd network-validation-system
2. 安装依赖npm install
3. 启动服务器# 生产环境
npm start

# 开发环境（自动重启）
npm run dev
4. 访问系统
- 用户验证页面: http://localhost:3000
- 管理员登录页面: http://localhost:3000/login.html

## 默认管理员账号

- 用户名: admin
- 密码: admin123

## 注意事项

- 生产环境中请修改默认管理员密码
- 建议使用环境变量存储敏感信息
- 考虑添加HTTPS支持以提高安全性
- 对于大规模使用，建议更换为更强大的数据库（如MySQL、MongoDB）