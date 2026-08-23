# Reading Map v0.1

## 阶段 1 完成（已迁移到 MapLibre + Maptiler）

项目基础设施已搭建完成，使用 **MapLibre GL JS + Maptiler** 替代 Mapbox。

## 如何运行

### 1. 获取 Maptiler API Key（免费）

访问 [Maptiler Cloud](https://cloud.maptiler.com/account/keys/) 注册并获取免费 API Key。

**免费额度**：每月 100,000 次地图加载（个人使用完全足够）

**注册步骤**：
1. 访问 https://www.maptiler.com/cloud/
2. 点击 "Sign up for free"
3. 注册账号（可以使用 GitHub/Google 快速登录）
4. 登录后进入 https://cloud.maptiler.com/account/keys/
5. 复制 "Default API key"

### 2. 配置环境变量

复制 `.env.example` 为 `.env`：

```bash
cp .env.example .env
```

编辑 `.env` 文件，填入你的 Maptiler API Key：

```
VITE_MAPTILER_API_KEY=your_actual_api_key_here
```

### 3. 安装依赖

```bash
npm install
```

### 4. 启动开发服务器

```bash
npm run dev
```

浏览器会自动打开 `http://localhost:5173`。

## 当前功能

- ✅ 世界地图展示（使用 Maptiler Streets V2 样式）
- ✅ 地图平移和缩放
- ✅ 最大缩放限制（zoom 15）
- ✅ 根据 zoom level 控制标签显示：
  - Zoom 0-3：显示大洲名称，隐藏国家名称
  - Zoom 4-7：显示国家名称
  - Zoom 8+：显示国家名称，永远不显示城市名称
- ✅ 顶部工具栏占位区域

## 技术栈

- React 18.3
- TypeScript 5.4
- Vite 5.2
- **MapLibre GL JS 4.x**（替代 Mapbox GL JS）
- **Maptiler Cloud**（地图数据和样式提供商）
- CSS

## 为什么使用 MapLibre + Maptiler？

| 对比项 | Mapbox | MapLibre + Maptiler |
|--------|--------|---------------------|
| **中国可用** | ❌ 被限制 | ✅ 可用 |
| **免费额度** | 50k 次/月 | 100k 次/月 |
| **开源** | ❌ 闭源 | ✅ MIT 许可证 |
| **API 兼容性** | - | 95% 相同 |

**MapLibre GL JS** 是 Mapbox GL JS 的开源分支，API 几乎完全相同，但没有地域限制。

**Maptiler** 提供免费的地图瓦片和样式服务，在中国可以正常访问。

## 项目结构

```
reading-map/
├── src/
│   ├── components/
│   │   ├── Map.tsx          # 地图组件（使用 MapLibre GL JS）
│   │   ├── Map.css
│   │   ├── Toolbar.tsx      # 工具栏占位
│   │   └── Toolbar.css
│   ├── config/
│   │   └── mapConfig.ts     # Zoom level 配置
│   ├── App.tsx
│   ├── App.css
│   ├── main.tsx
│   └── index.css
├── .env.example              # 环境变量模板
└── package.json
```

## 迁移说明（从 Mapbox 到 MapLibre）

本项目已从 Mapbox 迁移到 MapLibre + Maptiler，主要改动：

1. **依赖替换**：
   - ❌ `mapbox-gl` → ✅ `maplibre-gl`

2. **代码改动**（仅 3 行）：
   - Import: `import * as maplibregl from 'maplibre-gl'`
   - CSS: `import 'maplibre-gl/dist/maplibre-gl.css'`
   - Style URL: `https://api.maptiler.com/maps/streets-v2/style.json?key=${API_KEY}`

3. **环境变量**：
   - ❌ `VITE_MAPBOX_TOKEN` → ✅ `VITE_MAPTILER_API_KEY`

所有其他代码（地图交互、zoom 控制、UI）保持不变。

## 下一步

阶段 2 将实现数据模型和 localStorage 持久化。
