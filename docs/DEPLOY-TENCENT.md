# 腾讯云静态部署说明

将本仓库 `main` 分支的 HTML 原型自动部署到 **腾讯云对象存储 COS 静态网站**。  
每次 `git push` 到 `main` 后，GitHub Actions 会重新构建并上传。

---

## 一、腾讯云控制台配置（只需做一次）

### 1. 创建 COS 存储桶

1. 登录 [腾讯云对象存储控制台](https://console.cloud.tencent.com/cos)
2. **创建存储桶**
   - 名称：自定（记下完整桶名，形如 `zd-proto-1250000000`）
   - 地域：选离用户近的，如 `ap-guangzhou`（记下地域代码）
   - 访问权限：**公有读私有写**（静态网站必须允许匿名读）
3. 进入桶 → **基础配置** → **静态网站**
   - 开启静态网站
   - **索引文档**：`index.html`
   - **错误文档**：`index.html`（可选，多页原型建议填此项）

### 2. 获取访问地址

静态网站默认域名形如：

```text
https://<桶名>.cos-website.<地域>.myqcloud.com
```

示例：`https://zd-proto-1250000000.cos-website.ap-guangzhou.myqcloud.com`

打开后应跳转到 `pages/cockpit.html`。

### 3. 创建 API 密钥（给 GitHub 上传用）

1. [访问管理 → API 密钥](https://console.cloud.tencent.com/cam/capi)
2. 建议创建**子用户**，仅授予 COS 权限（策略：`QcloudCOSDataFullControl` 或自定义写权限）
3. 记录 **SecretId**、**SecretKey**

---

## 二、GitHub 仓库配置 Secrets

仓库 → **Settings** → **Secrets and variables** → **Actions** → **New repository secret**

| Secret 名称 | 说明 | 示例 |
|-------------|------|------|
| `TENCENT_CLOUD_SECRET_ID` | 腾讯云 SecretId | `AKIDxxxxxxxx` |
| `TENCENT_CLOUD_SECRET_KEY` | 腾讯云 SecretKey | `xxxxxxxx` |
| `COS_BUCKET` | 存储桶名称（含 AppId 后缀） | `zd-proto-1250000000` |
| `COS_REGION` | 地域代码 | `ap-guangzhou` |

---

## 三、触发部署

### 自动部署

向 `main` 分支 push 即触发：

```powershell
git checkout main
git pull origin main
# ... 修改代码 ...
node generate-pages.js
git add .
git commit -m "feat: xxx"
git push origin main
```

在 GitHub → **Actions** 查看 `Deploy to Tencent COS` 是否成功。

### 手动部署

GitHub → **Actions** → **Deploy to Tencent COS** → **Run workflow**。

---

## 四、本地验证构建产物（可选）

```powershell
node generate-pages.js
node scripts/prepare-static-deploy.js
npx --yes serve dist
```

浏览器访问终端提示的地址，确认页面正常后再 push。

---

## 五、绑定自定义域名（可选）

1. COS 桶 → 域名管理 → 添加自定义域名  
2. 或在 **CDN / EdgeOne** 加速后 CNAME 到 CDN 域名  
3. 若使用 CDN，可在 workflow 中增加缓存刷新步骤（需额外配置）

---

## 六、部署内容说明

`dist/` 目录仅包含静态托管所需文件：

- `index.html`（入口，跳转驾驶舱）
- `pages/`（全部页面）
- `assets/`（样式、脚本、图片、演示 PDF/Word）

不包含 `node_modules`、审计脚本、开发工具等。

---

## 七、常见问题

**Q：Actions 报错 403 / Access Denied**  
A：检查子用户是否有目标桶的读写权限，Secret 是否填错。

**Q：能打开首页但 CSS/JS 404**  
A：确认 workflow 中 `remote_path` 为 `/`，且 `clean: true` 已同步完整 `dist/`。

**Q：想换桶或地域**  
A：修改 GitHub Secrets 中的 `COS_BUCKET`、`COS_REGION` 后重新 Run workflow。
