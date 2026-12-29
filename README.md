StudioAI – Conversational AI Creative Agent

StudioAI is an AI-powered creative workspace that transforms natural-language instructions into visual content. Built using the **fal Agent SDK (Alpha)**, it enables users to generate images and videos and refine creative outputs through conversational interactions.

Rather than relying on isolated generation forms, StudioAI provides a chat-based experience where users can describe their creative intent, review generation requests, approve estimated costs, and receive generated media within the conversation.

Key Features

- Conversational AI workflow: Describe creative ideas using natural language.
- AI image generation: Generate images from text prompts.
- AI video generation: Create video content through the Agent workflow.
- Conversational image editing: Refine existing images using follow-up instructions.
- User approval workflow: Review and approve or reject generation requests that require cost approval.
- Media preview: View generated images and play generated videos directly in the chat.
- Prompt intelligence: Supporting prompt enhancement endpoint for improving creative instructions.

Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React, TypeScript, Vite |
| Backend | Node.js, Express, TypeScript |
| AI Agent | fal Agent SDK (Alpha) |
| AI Media Generation | fal.ai models and services |
| Prompt Enhancement | OpenRouter, GPT-4o-mini |
| Development | PyCharm, npm, Git |

Architecture

```text
             User
              |
              v
      React + TypeScript UI
              |
              v
       Express Backend
              |
              v
        fal Agent SDK
              |
       +------+------+
       |             |
       v             v
  Image Workflow  Video Workflow
       |             |
       +------+------+
              |
              v
       Generated Artifacts
              |
              v
     Chat-based Media Preview
```

The frontend communicates with the Express backend through REST API endpoints. The backend invokes the fal Agent SDK, handles approval requests, resumes approved operations, and returns the resulting artifacts to the frontend.

Project Structure

```text
StudioAI/
|
|-- backend/
|   |-- src/
|   |   |-- agentClient.ts
|   |   |-- agentRoutes.ts
|   |   |-- server.ts
|   |
|   |-- package.json
|   |-- tsconfig.json
|
|-- frontend/
|   |-- src/
|   |   |-- components/
|   |   |   |-- ChatMessage.tsx
|   |   |   |-- MessageInput.tsx
|   |   |
|   |   |-- App.tsx
|   |   |-- App.css
|   |   |-- index.css
|   |
|   |-- package.json
|
|-- .gitignore
```

Getting Started

Prerequisites

- Node.js 22.22 or later
- npm
- A fal.ai API key with the **Agent permission preset**

1. Clone the repository

```bash
git clone https://github.com/Rahulkrishna3112/StudioAI.git
cd StudioAI
```

### 2. Configure the backend

```bash
cd backend
npm install
```

Create a `.env` file inside the `backend` directory:

```env
FAL_KEY=your_fal_agent_api_key
PORT=8000
```

Keep your API key private. Do not commit `.env` to GitHub.

3. Start the backend

```bash
npm run dev
```

The backend runs at:

`http://localhost:8000`

Health check:

`http://localhost:8000/api/health`

### 4. Start the frontend

Open a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open the local Vite URL displayed in your terminal, normally:

`http://localhost:5173`

Main API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | Backend and fal configuration status |
| POST | `/api/agent/run` | Start an Agent workflow |
| POST | `/api/agent/answer` | Approve or reject a pending Agent request |
| POST | `/api/generate-image` | Image generation endpoint |
| POST | `/api/edit-image` | Image editing endpoint |
| POST | `/api/enhance-prompt` | Prompt enhancement endpoint |

Agent Approval Workflow

StudioAI integrates the fal Agent SDK's response and approval lifecycle.

1. The user submits a creative instruction.
2. The backend starts an Agent execution.
3. If approval is required, the Agent returns a pending input.
4. StudioAI displays the approval request to the user.
5. The user approves or rejects the operation.
6. On approval, the backend resumes the Agent execution and waits for completion.
7. The resulting media artifact is returned to the frontend and displayed in the conversation.

This workflow gives users visibility and control over generation requests that require approval.

Production Build

To build the frontend:

```bash
cd frontend
npm run build
```

Future Enhancements

- Persistent conversation history
- More advanced Agent clarification and input handling
- Improved media and file upload workflows
- Generation history and asset library
- Deployment and production monitoring

Author

Rahul Krishna K P

GitHub: [Rahulkrishna3112](https://github.com/Rahulkrishna3112)

Project Repository: [StudioAI](https://github.com/Rahulkrishna3112/StudioAI)

---

*StudioAI – From ideas to visuals, through conversation.*
