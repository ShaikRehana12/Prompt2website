# ✨ Prompt2Website

### AI-Assisted Full-Stack Project Scaffolding & Live Preview Platform

**Prompt2Website** is a full-stack web application designed to turn
**written project ideas into structured, multi-file software projects**.

Users can pick their target frontend, backend, and database stack,
generate project files via an AI provider, inspect generated code in an
interactive workspace, preview live web output safely inside an
isolated sandbox, and export the complete project as a **ZIP** archive.

---

## 🎯 Project Overview

Prompt2Website streamlines project bootstrapping and rapid prototyping
from prompt to downloadable codebase.

### For Developers & Learners

- Describe project ideas in plain natural language
- Select target frontend, backend, and database stacks
- Generate multi-file project structures via AI
- Inspect generated files in an interactive workspace
- Preview rendered web output inside a sandboxed `iframe`
- Revisit past generations and saved project history
- Export complete projects as `.zip` archives

### For Account & Workspace Management

- Register accounts, verify email, and sign in securely
- Manage saved projects and generation history
- Switch smoothly between light and dark themes
- Configure AI provider and database settings cleanly
- Handle validation and API errors reliably

---

## ✨ Key Features

### 🧩 Project Generator & Stack Builder

- **AI-Powered Scaffolding**
  - Generate project files directly from a natural-language prompt
  - Support flexible target stacks (e.g., React, Node.js, MongoDB, and more)
  - Return a completed backend generation response cleanly

- **Interactive File Workspace**
  - Browse generated directory trees and files
  - Inspect code contents clearly in the workspace
  - Switch between light and dark viewing themes

- **Sandboxed Live Preview**
  - Render generated web output inside an isolated `iframe`
  - Keep untrusted or generated preview code safely sandboxed

- **One-Click ZIP Export**
  - Package complete generated file sets using **JSZip**
  - Download ready-to-use project archives effortlessly

---

### 🔐 Accounts & Saved History

- User registration, email verification, and sign-in flow
- Saved projects and generation history tracking
- Protected API access and structured error handling

> [!NOTE]
> Generation returns a **completed backend response** rather than a live file stream. Availability depends on your configured AI provider and account limits.

---

## 🔐 Authentication & Security

Security practices across the platform include:

- Account registration, email verification, and sign-in workflows
- Authentication, **CSRF** protection, and **CORS** rules
- Sandboxed `iframe` isolation for live previews
- Environment-based secret management (`.env` and secrets excluded from Git)
- Request validation and structured error responses
- Prevention of sensitive tokens or credentials in client code

### Platform Flow

```text
                    Prompt2Website
                          │
              ┌───────────┴───────────┐
              │                       │
         Workspace               Backend API
              │                       │
        ┌─────┴─────┐          ┌──────┴──────┐
        │           │          │             │
     Editor     Preview       Auth &       AI & MySQL
               (iframe)      Projects     Persistence
```

---

## 🏗️ System Architecture

Prompt2Website follows a client-server full-stack architecture with an Angular frontend and a Spring Boot backend.

```text
┌─────────────────────────────┐
│      Angular Frontend       │
│   (http://localhost:4200)   │
│                             │
│ Prompt UI • Workspace • ZIP │
└──────────────┬──────────────┘
               │
               │ HTTP / REST API
               ▼
┌─────────────────────────────┐
│     Spring Boot Backend     │
│   (http://localhost:8082)   │
│                             │
│ Auth & Project APIs         │
│ AI Provider Integration     │
│ MySQL Persistence           │
└──────────────┬──────────────┘
               │
               ▼
┌─────────────────────────────┐
│      MySQL Database         │
│                             │
│ Users • Projects • History  │
└─────────────────────────────┘
```

---

## 🛠️ Technology Stack

### Frontend

- Angular
- TypeScript
- JSZip
- Sandboxed `iframe` Preview
- Light & Dark Theme Support

### Backend

- Java 25
- Spring Boot
- Apache Maven
- REST APIs

### Database

- MySQL

### AI Integration

- OpenAI-compatible provider integration

### Development & Testing Tools

- Git & GitHub
- VS Code
- Postman
- Maven & npm

---

## 📂 Repository Structure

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
└── 📂 prompt2website2website-frontend/ # 🎨 Angular web application
    ├── 📄 package.json
    ├── 📄 angular.json
    └── 📂 src/
```

---

## 🔄 Project Generation Flow

```text
User Prompt & Stack Selection
 │
 ▼
Angular Frontend (:4200)
 │
 ▼
HTTP POST /api/projects/generate
 │
 ▼
Spring Boot Backend (:8082)
 │
 ▼
OpenAI-Compatible AI Provider
 │
 ▼
Validation & MySQL Persistence
 │
 ▼
Workspace Explorer & Sandboxed iframe Preview
```

---

## 🧪 Build & Verification

The backend and frontend can be built and verified independently:

- **Backend tests:**
  ```bash
  cd prompt2website
  mvn test
  ```

- **Frontend production build:**
  ```bash
  cd prompt2website2website-frontend
  npm run build
  ```

- **Frontend tests:** Check the `scripts` section in `prompt2website2website-frontend/package.json` for your configured test command.

---

## 🚀 Getting Started

### Prerequisites

Make sure these tools and compatible versions are installed locally:

- ☕ **Java** — Maven compiler configuration targets **Java 25**
- 📦 **Apache Maven**
- 🟢 **Node.js & npm**
- 🐬 **MySQL**

---

### 1. Clone the Repository

```bash
git clone [https://github.com/ShaikRehana12/prompt2website.git](https://github.com/ShaikRehana12/prompt2website.git)

cd prompt2website
```

---

### 2. Configure Database & AI Provider

1. Open `prompt2website/src/main/resources/application.properties` and configure your **MySQL** connection properties.
2. Supply your AI provider API key via an untracked local environment variable or secret store:

```bash
OPENAI_API_KEY=<your-local-key>
```

> ⚠️ **Never commit secrets:** Keep API keys, passwords, tokens, and local `.env` files out of version control. Verify the exact database and environment variable names expected by `application.properties`.

---

### 3. Start the Backend (`:8082`)

```bash
cd prompt2website
mvn spring-boot:run
```

By default, the backend runs on:

```text
http://localhost:8082
```

---

### 4. Start the Frontend (`:4200`)

In a separate terminal session:

```bash
cd prompt2website2website-frontend
npm install
npx ng serve --port 4200
```

The application will be available in your browser at:

```text
http://localhost:4200
```

> 🔗 If you change either port, update the corresponding frontend API service/configuration.

---

## 💡 Technical Highlights

This project demonstrates practical experience with:

- Full-stack application development with Angular and Spring Boot
- REST API design and integration (`POST /api/projects/generate`)
- AI provider orchestration and structured response handling
- Relational persistence with MySQL
- Interactive workspace inspection and sandboxed `iframe` previewing
- Client-side ZIP archive generation with JSZip
- Light/dark theme support and clean UI UX
- Secret hygiene, CORS/CSRF awareness, and error handling

---

## 📈 Future Enhancements

Potential improvements for future versions include:

- ⚡ Streaming file generation updates
- 🧩 Additional preset templates and multi-stack blueprints
- 🔍 In-workspace code search and file editing
- ☁️ Cloud deployment configurations and containerization
- 🧪 Expanded automated unit and integration test suites
- 👥 Team collaboration and shared project workspaces

---

## 👩‍💻 Author

### Shaik Rehana

**Java Full Stack Developer | Spring Boot | REST APIs | React.js | Angular | SQL**

Passionate about building scalable applications, learning new
technologies, solving technical problems, and contributing to
full-stack development.

📧 Email: `shaikrehanaofficial12@gmail.com`

💼 LinkedIn: `https://www.linkedin.com/in/shaik-rehana-abb5892a4`

🐙 GitHub: `https://github.com/ShaikRehana12`
