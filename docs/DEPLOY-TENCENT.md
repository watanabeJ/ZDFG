# 腾讯云静态网站 + Git Push 自动部署

**方案说明**：只在腾讯云 COS 开启**静态网站**；代码推送到 GitHub `main` 后，Actions 自动构建并上传到 COS，无需手动上传文件。

**仓库**：https://github.com/kent12306/ken

---

## 一次性配置（负责人做一遍）

### 步骤 1：腾讯云 COS 静态网站

1. 打开 [对象存储控制台](https://console.cloud.tencent.com/cos) → **创建存储桶**
   - 桶名：自定，记下完整名称（含 AppId 后缀），如 `zd-proto-1250000000`
   - 地域：如广州 `ap-guangzhou`（记下地域代码）
   - 权限：**公有读私有写**
2. 进入该桶 → **基础配置** → **静态网站**
   - 状态：**开启**
   - 索引文档：`index.html`
   - 错误文档：`index.html`
3. 复制**静态网站访问地址**（部署成功后用这个访问）：

```text
https://<桶名>.cos-website.<地域>.myqcloud.com
```

### 步骤 2：API 密钥（供 GitHub 上传）

1. [访问管理 → API 密钥](https://console.cloud.tencent.com/cam/capi)
2. 建议创建**子用户**，绑定策略 `QcloudCOSDataFullControl`
3. 记录 **SecretId**、**SecretKey**

### 步骤 3：GitHub Secrets

打开 https://github.com/kent12306/ken/settings/secrets/actions ，添加：

| Secret 名称 | 填什么 |
|-------------|--------|
| `TENCENT_CLOUD_SECRET_ID` | 步骤 2 的 SecretId |
| `TENCENT_CLOUD_SECRET_KEY` | 步骤 2 的 SecretKey |
| `COS_BUCKET` | 步骤 1 的桶名 |
| `COS_REGION` | 步骤 1 的地域代码，如 `ap-guangzhou` |

### 步骤 4：验证首次部署

Secrets 保存后，打开 **Actions** → **Deploy to Tencent COS** → **Run workflow**，跑通一次。

成功后用步骤 1 的静态网站地址访问，应自动进入驾驶舱页。

---

## 日常用法（全员）

```powershell
git checkout main
git pull origin main

# 改 generate-pages.js / assets / 需求文档 等源文件
# 本地可选验证：npm run build

git add .
git commit -m "feat: 描述改动"
git push origin main
```

`push` 完成后：

1. 打开 GitHub → **Actions**，确认 `Deploy to Tencent COS` 绿色通过
2. 刷新静态网站地址即可看到最新版

**注意**：不要手改 `pages/*.html`，改源文件后由 Actions 里自动执行 `generate-pages.js`。

---

## 流程示意

```text
本地改代码 → git push main → GitHub Actions
  → generate-pages.js
  → 打包 dist/（index + pages + assets）
  → 上传到 COS 桶根目录
  → 静态网站即时更新
```

---

## 可选

- **本地预览打包结果**：`npm run build` 后 `npx serve dist`
- **紧急重部署**（不 push 代码）：Actions → Run workflow
- **自定义域名**：COS 桶 → 域名管理，或接 CDN

---

## 常见问题

| 现象 | 处理 |
|------|------|
| Actions 403 | 检查 SecretId/Key、子用户 COS 权限、桶名地域是否填对 |
| 页面无样式 | 确认桶里根目录有 `assets/`，且静态网站已开启 |
| push 后没部署 | 确认推的是 `main` 分支，到 Actions 看是否触发 |
| 换桶 | 改 GitHub Secrets 后重新 Run workflow |
