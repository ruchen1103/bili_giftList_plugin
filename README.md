# B站礼物流水查询 Chrome 扩展

基于 [ruchen1103/bili_giftList](https://github.com/ruchen1103/bili_giftList) 改造的 Chrome 扩展版本，用于查询并导出 B 站直播礼物流水。

## 使用方式

1. 在 Chrome 中先登录 [bilibili.com](https://www.bilibili.com)。
2. 在项目目录运行：

```bash
npm install
npm run build
```

3. 打开 Chrome 的 `chrome://extensions/`。
4. 开启右上角“开发者模式”。
5. 点击“加载已解压的扩展程序”，选择本项目的 `build` 目录。
6. 点击扩展图标，选择礼物类型和时间范围后查询，查询结果可导出 Excel。

## 开发

```bash
npm start
```

开发模式下会以普通 React 页面运行；最终安装到 Chrome 时请使用 `npm run build` 生成的 `build` 目录。

## 改造说明

- 使用 Manifest V3，把 React 应用作为扩展 popup。
- 将原来的本地 `/api` 代理请求改为直接请求 `https://api.live.bilibili.com`。
- 通过扩展 `host_permissions` 允许访问 B 站接口，并携带当前 Chrome 中的 B 站登录 Cookie。
- 移除了不再需要的 Playwright 登录辅助依赖和 CRA 代理文件。
