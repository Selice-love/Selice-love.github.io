# Selice · 小小创作手帐

个人工业设计手绘集训作品集。全站以纸张纹理和手帐拼贴为视觉主题，各章节由连续的 3D 纸带连接。

- 首页无限图带总览使用 ∞ 形曲线陈列彩色设计和线稿构思。作品像有厚度的纸片一样，依次从四角飞入视线，在近景短暂停留后落入轨道。名称随当前作品变化，支持滚轮、拖动、前后切换、暂停、重播及悬停翻转放大。
- 螺旋画廊紧接首页，作品与目录联动，可直接进入高清预览。自由贴纸板支持移动与还原贴纸。
- 集训感悟的像素聚字与月度日历联动，支持按日期切换设计思考，作品日期取自实际落款。完整作品集包含基础训练，支持分类和高清浏览。
- 滚动页面时，纸带的每一段按照屏幕内的位置发生透视旋转和远近变化，连接处的纸面随之折叠。点击章节或「展开平面」可固定平面阅读，点击「回到纸带」或离开该章节后恢复立体滚动。
- 各章节的纸质框在进入视野时描边、展开折角，边缘纹理随鼠标和滚动轻微移动；白纸的真实褶皱扫描保留折痕的亮面与阴影。

使用原生 HTML、CSS 和 JavaScript，兼容手机及系统减少动态效果偏好，无需安装依赖或构建。

## 本地预览

直接使用浏览器打开 `index.html`，或在仓库根目录启动静态服务器：

```sh
python3 -m http.server 8000
```

然后访问 `http://localhost:8000/`。

## 内容维护

- 将新作品图与缩略图放进 `assets/works/`。建议同时准备首页用的小尺寸缩略图（宽图长边约 440 像素，长图约 700 像素）。
- 在 `works.js` 中新增作品，填写独立 `id`、`title`、`category`、`src`、`thumb`、`wallThumb`、`alt` 及图片尺寸。类别为 `color`（彩色设计）、`sketch`（线稿构思）、`practice`（基础训练）。已知的作品落款按 `12.18` 形式填写 `date`，日期未知时填 `null`。
- `exhibition.js` 中的 `order` 控制无限图带排列，彩色设计与线稿构思的新作品会自动追加。`script.js` 中的 `featuredWorks` 对应精选索引，替换 ID 即可更新精选。
- `reflections.js` 中的 `REFLECTION_NOTES` 保存可编辑的月度与按日设计感悟文案。12 月集训日历根据作品落款自动聚合作品，未注明具体日期的作品仍可在作品集中找到。

## 发布到 GitHub Pages

在仓库 Settings → Pages 中选择从 `main` 分支的根目录部署。提交并推送后访问 `https://selice-love.github.io/`。

## 素材来源

- 作品照片由 Selice 提供。
- 纸张纹理 [Paper 001](https://ambientcg.com/view?id=Paper001)，ambientCG，CC0。
- 手绘星星、爱心和铅笔贴图 [Doodle Icons](https://khushmeen.com/icons.html)，Khushmeen Sidhu，CC0。路径来自 [react-doodle-icons](https://github.com/agilek/react-doodle-icons)，贴图颜色为本站主题调整。

- 牛皮纸纤维照片 [Paper 002](https://ambientcg.com/view?id=Paper002)，ambientCG，CC0，已缩小为适合网页的尺寸。
- 白色揉皱纸扫描 [Crumpled Paper.png](https://commons.wikimedia.org/wiki/File:Crumpled_Paper.png)，Epicpanda65，CC0 1.0，裁去外缘并缩小为 JPG。
- [Torn Paper 01](https://openclipart.org/detail/16900/torn-paper-01)、[Compass from Drawing Made Easy](https://openclipart.org/detail/357789/compass-from-drawing-made-easy)、[Geometric Projection](https://openclipart.org/detail/233719) 和 [Clean Sparkle Stars](https://openclipart.org/detail/343495/clean-sparkle-stars)，来自 [Openclipart](https://openclipart.org/faq)，CC0。
