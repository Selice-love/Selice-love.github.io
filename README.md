# Selice · 小小创作手帐

个人工业设计手绘集训作品集。首页为环形交互展厅，精选彩色设计及线稿构思作品以约 4.4 秒的 3D 正反翻转方式飞入并落到椭圆轨道，随后缓慢旋转。支持重播、跳过入场动画、拖动、暂停、逐件切换、鼠标悬停 360° 翻转放大及高清预览，兼容系统减少动态效果偏好。基础训练仍保留在完整作品集和集训日历。使用原生 HTML、CSS 和 JavaScript，适配桌面及移动端，无需安装依赖或构建。

## 本地预览

直接使用浏览器打开 `index.html`，或在仓库根目录启动静态服务器：

```sh
python3 -m http.server 8000
```

然后访问 `http://localhost:8000/`。

## 内容维护

- 将新作品图与缩略图放进 `assets/works/`。建议同时准备首页用的小尺寸缩略图（宽图长边约 440 像素，长图约 700 像素）。
- 在 `works.js` 中新增作品，填写独立 `id`、`title`、`category`、`src`、`thumb`、`wallThumb`、`alt` 及图片尺寸。类别为 `color`（彩色设计）、`sketch`（线稿构思）、`practice`（基础训练）。已知的作品落款按 `12.18` 形式填写 `date`，日期未知时填 `null`。
- `exhibition.js` 中的 `order` 控制环形展厅排列，彩色设计与线稿构思的新作品会自动追加。`script.js` 中的 `featuredWorks` 对应精选索引，替换 ID 即可更新精选。
- 12 月集训日历根据作品落款自动展示日期对应作品；未注明具体日期的作品仍可在作品集中找到。

## 发布到 GitHub Pages

在仓库 Settings → Pages 中选择从 `main` 分支的根目录部署。提交并推送后访问 `https://selice-love.github.io/`。

## 素材来源

- 作品照片由 Selice 提供。
- 纸张纹理 [Paper 001](https://ambientcg.com/view?id=Paper001)，ambientCG，CC0。
- 手绘星星、爱心和铅笔贴图 [Doodle Icons](https://khushmeen.com/icons.html)，Khushmeen Sidhu，CC0。路径来自 [react-doodle-icons](https://github.com/agilek/react-doodle-icons)，贴图颜色为本站主题调整。

- 牛皮纸纤维照片 [Paper 002](https://ambientcg.com/view?id=Paper002)，ambientCG，CC0，已缩小为适合网页的尺寸。
- [Torn Paper 01](https://openclipart.org/detail/16900/torn-paper-01)、[Compass from Drawing Made Easy](https://openclipart.org/detail/357789/compass-from-drawing-made-easy)、[Geometric Projection](https://openclipart.org/detail/233719) 和 [Clean Sparkle Stars](https://openclipart.org/detail/343495/clean-sparkle-stars)，来自 [Openclipart](https://openclipart.org/faq)，CC0。
