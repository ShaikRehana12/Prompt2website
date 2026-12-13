```markdown
# ✨ Prompt2Website

> 🚀 **Turn a written project idea into a full generated software project.**  
> Pick your tech stack, generate files via AI, inspect them in an interactive workspace, preview the live site safely, and export everything as a **ZIP**.

---

## 🌟 Key Features

* 🔐 **Account & Auth Flow** — User registration, email verification, and sign-in
* 🤖 **AI-Powered Scaffolding** — Generate project files directly from a natural-language prompt
* 🧩 **Stack Selection** — Choose frontend, backend, and database options tailored to your idea
* 📚 **Saved Projects & History** — Revisit past generations and saved project states
* 🗂️ **Interactive File Workspace** — Browse generated files and inspect their contents cleanly
* 🛡️ **Sandboxed Live Preview** — Render generated website output inside an isolated `iframe`
* 📦 **One-Click ZIP Export** — Download complete generated file sets effortlessly
* 🌓 **Light & Dark Themes** — Switch themes seamlessly for comfortable viewing

> [!NOTE]
> Generation returns a **completed backend response** rather than a live file stream. Availability depends on your configured AI provider and account limits.

---

## 🏗️ System Architecture

```text
🌐 Browser
  └── 🖥️ Angular Frontend (http://localhost:4200)
        └── 🔄 HTTP API Requests
              └── ⚙️ Spring Boot Backend (http://localhost:8082)
                    ├── 🔑 Authentication & Project APIs
                    ├── 🧠 AI Provider Integration
                    └── 🗄️ MySQL Persistence

```

1. The **Angular frontend** captures the user's prompt and chosen stack and sends them to the backend.
2. The **Spring Boot backend** queries the configured AI provider and persists project records in **MySQL**.
3. Returned files populate the workspace and render inside a **sandboxed `iframe**` preview.

---

## 🛠️ Technology Stack

| Layer | Technologies |
| --- | --- |
| **🎨 Frontend** | Angular, TypeScript |
| **⚙️ Backend** | Java, Spring Boot, Maven |
| **🗄️ Database** | MySQL |
| **🧠 AI Generation** | OpenAI-compatible provider integration |
| **🛡️ Live Preview** | Sandboxed `iframe` |
| **📦 Project Export** | JSZip |

> 💡 **Flexible Output Stacks:** Generated projects aren't locked to Prompt2Website's own stack—for instance, a generated project can target **React**, **Node.js**, and **MongoDB**.

---

## 📁 Repository Layout

```text
prompt2website/
├── 📂 .github/                         # GitHub workflows & repository config
├── 📄 .gitignore
├── 📂 prompt2website/                  # ⚙️ Spring Boot backend
│   ├── 📄 pom.xml
│   └── 📂 src/
│       ├── 📂 main/
│       │   ├── 📂 java/
│       │   └── 📂 resources/
│       └── 📂 test/
└── 📂 prompt2website2website-frontend/ # 🎨 Angular frontend
    ├── 📄 package.json
    ├── 📄 angular.json
    └── 📂 src/

```

---

## 📋 Prerequisites

Make sure these tools and compatible versions are installed locally:

* ☕ **Java** — Maven compiler configuration targets **Java 25**
* 📦 **Apache Maven**
* 🟢 **Node.js & npm**
* 🐬 **MySQL**

---

## 🚀 Local Development

### 1️⃣ Configure Database & AI Provider

1. Open `prompt2website/src/main/resources/application.properties` and set your **MySQL** connection properties.
2. Supply your AI provider API key via an untracked local environment variable or secret store:
```bash
OPENAI_API_KEY=<your-local-key>

```



> ⚠️ **Never commit secrets:** Keep API keys, passwords, tokens, and local `.env` files out of version control. Verify the exact database and environment variable names expected by `application.properties`.

### 2️⃣ Start the Backend (`:8082`)

```bash
cd prompt2website
mvn spring-boot:run

```

By default, the backend runs on **`http://localhost:8082`**.

### 3️⃣ Start the Frontend (`:4200`)

In a separate terminal:

```bash
cd prompt2website2website-frontend
npm install
npx ng serve --port 4200

```

Then open **http://localhost:4200** in your browser.

> 🔗 If you change either port, update the corresponding frontend API service/configuration.

---

## 🧪 Build & Tests

* **Backend tests:**
```bash
cd prompt2website
mvn test

```


* **Frontend production build:**
```bash
cd prompt2website2website-frontend
npm run build

```


* **Frontend tests:** Check the `scripts` section in `prompt2website2website-frontend/package.json` for your configured test command.

---

## ⚡ Project Generation Flow

1. ✍️ User writes a project prompt and selects target technologies.
2. 📡 Angular sends the payload to the Spring Boot API.
3. 🤖 Backend invokes the configured AI provider.
4. ✅ Backend validates and persists the generated project.
5. 👀 Frontend displays the generated files and live preview.

**Generation Endpoint:**

```http
POST http://localhost:8082/api/projects/generate

```

> ❌ **Error Handling:** Failures can stem from provider outages, account quotas, bad configuration, malformed output, or runtime errors. Inspect backend logs and API error payloads—never treat a non-2xx HTTP response as a successful generation.

---

## 🔒 Security Practices

* 🚫 Keep credentials, tokens, and `.env` files out of Git.
* 🛡️ Maintain authentication, **CSRF** protection, and **CORS** rules.
* 📦 Keep generated previews isolated inside the **sandboxed `iframe**`.
* 🙈 Never log or expose API keys, passwords, tokens, or session cookies in client code.

---

## 🌍 Deployment

Deployment targets are not pre-configured in this README. Before shipping to production:

* Choose hosting for the **Angular frontend**, **Spring Boot backend**, and **MySQL** database.
* Configure production API URLs, database credentials, and AI provider secrets using your platform's secret manager.
* Never hardcode or commit production secrets.

---

## ✅ Pre-Commit Checklist

* Confirm `.gitignore` excludes local secrets (`OPENAI_API_KEY`, `.env`, credentials) and build artifacts (`target/`, `dist/`, `node_modules/`).
* Stage `README.md` alongside your other reviewed changes before committing.

```

> **Note on Markdown & Fonts:** GitHub renders standard Markdown headings, blockquotes, tables, code blocks, and Unicode symbols/emojis cleanly—while keeping custom font styling out of the markdown source ensures crisp rendering across GitHub's light and dark themes and mobile/desktop views.

<FollowUp label="Want a concise Quickstart badge header or API payload example for this README?" query="Add a Quickstart badge header and example request/response JSON for POST /api/projects/generate to this README."/>

```
