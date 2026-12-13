# Prompt2Website

Prompt2Website turns a written project idea into a generated software project. Users can select a technology stack, generate project files through an AI service, review the result in a workspace, preview the generated website, and download the project as a ZIP.

## Features

- User registration, email verification, and sign-in
- AI-assisted project generation from a user prompt
- Technology-stack selection, including frontend, backend, and database choices
- Saved projects and project history
- Workspace for browsing generated files and viewing their contents
- Sandboxed preview of generated website output
- ZIP download of generated project files
- Light and dark themes

> Generation uses a completed backend response; it is not a live file stream. Generation availability depends on the configured AI provider and account limits.

## Architecture

```text
Browser
  └── Angular frontend (http://localhost:4200)
        └── HTTP API requests
              └── Spring Boot backend (http://localhost:8082)
                    ├── Authentication and project APIs
                    ├── AI provider integration
                    └── MySQL persistence
```

The frontend sends project prompts and selected technologies to the backend. The backend requests generated content from the AI provider and saves project data. The frontend displays returned files and renders preview content in a sandboxed iframe.

## Technology Stack

| Area | Technology |
|---|---|
| Frontend | Angular, TypeScript |
| Backend | Java, Spring Boot, Maven |
| Database | MySQL |
| AI generation | OpenAI-compatible provider integration |
| Project preview | Sandboxed iframe |
| Project export | JSZip |

Generated projects may use a different stack from Prompt2Website itself. For example, a generated project can use React, Node.js, and MongoDB.

## Repository Layout

```text
prompt2website/
├── .github/                         # GitHub configuration and workflows
├── .gitignore
├── prompt2website/                  # Spring Boot backend
│   ├── pom.xml
│   └── src/
│       ├── main/
│       │   ├── java/
│       │   └── resources/
│       └── test/
└── prompt2website2website-frontend/ # Angular frontend
    ├── package.json
    ├── angular.json
    └── src/
```

## Prerequisites

Install the versions compatible with the project configuration:

- Java (the Maven compiler configuration currently targets Java 25)
- Maven
- Node.js and npm
- MySQL

## Local Development

### 1. Configure the database and AI provider

Review `prompt2website/src/main/resources/application.properties` and configure the required MySQL connection settings.

Provide the AI provider API key to the backend through a local environment variable or another supported, untracked secrets mechanism:

```text
OPENAI_API_KEY=<your-local-key>
```

Do not commit API keys, passwords, tokens, or local `.env` files. Confirm which database properties and environment-variable names the current `application.properties` expects.

### 2. Start the backend

In a terminal:

```cmd
cd prompt2website
mvn spring-boot:run
```

The backend is expected to run on port `8082` in the local development setup.

### 3. Start the frontend

In another terminal:

```cmd
cd prompt2website2website-frontend
npm install
npx ng serve --port 4200
```

Open [http://localhost:4200](http://localhost:4200).

The frontend is configured for local API requests to the backend on port `8082`. Check the current frontend service/configuration if you change either port.

## Build and Tests

Run backend tests from the backend directory:

```cmd
cd prompt2website
mvn test
```

Build the frontend from the frontend directory:

```cmd
cd prompt2website2website-frontend
npm run build
```

Use the test scripts listed in the frontend `package.json` to run frontend tests.

## Project Generation

The generation flow is:

1. The user enters a project description and selects technologies.
2. The Angular app sends the request to the Spring Boot API.
3. The backend calls the configured AI provider.
4. The backend validates and saves the generated project.
5. The frontend displays the project files and preview.

The current generation API is:

```text
POST http://localhost:8082/api/projects/generate
```

Generation errors can result from provider availability, account limits, configuration, invalid output, or application errors. Check the backend logs and the API response for the specific cause. Do not treat an HTTP error as a successful generation.

## Security Notes

- Keep credentials out of source control.
- Preserve authentication, CSRF protection, and CORS configuration.
- Generated preview content should remain isolated in the sandboxed iframe.
- Do not expose API keys, tokens, passwords, or session cookies in logs or frontend code.

## Deployment

Deployment is not configured by this README. Before deploying, choose hosting for the Angular frontend, Spring Boot backend, and MySQL database. Configure production API URLs, database settings, and AI-provider credentials using the hosting platform’s secret-management features. Never commit production secrets.
```

Before `git add`, confirm `.gitignore` excludes local secrets and build output, then stage the README with your other reviewed files.
