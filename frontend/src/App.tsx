import { useState } from "react";
import { Menu, Sparkles, Check, X, Loader2 } from "lucide-react";
import MessageInput from "./components/MessageInput";
import ChatMessage from "./components/ChatMessage";
import "./App.css";

type MediaMode = "image" | "video";

interface Approval {
  responseId: string;
  inputRequestId: string;
  prompt: string;
  mode: MediaMode;
}

interface Message {
  id: number;
  role: "user" | "assistant";
  content: string;
  imageUrl?: string;
  videoUrl?: string;
  enhancedPrompt?: string;
  approval?: Approval;
}

interface AgentResponse {
  success: boolean;
  responseId?: string;
  status?: string;
  phase?: string;
  message?: string;
  pendingInputs?: Array<{
    id?: string;
    kind?: string;
    prompt?: string;
  }>;
  artifacts?: unknown[];
  error?: string | null;
}

// Extract the correct media URL from Agent artifacts.
function extractMediaUrl(
  value: unknown,
  expectedMode: MediaMode
): string | undefined {
  const visited = new Set<object>();

  function search(
    item: unknown,
    inheritedType = ""
  ): string | undefined {
    if (!item || typeof item !== "object") return undefined;
    if (visited.has(item)) return undefined;

    visited.add(item);

    if (Array.isArray(item)) {
      for (const child of item) {
        const result = search(child, inheritedType);
        if (result) return result;
      }
      return undefined;
    }

    const object = item as Record<string, unknown>;

    const declaredType = [
      object.media_type,
      object.content_type,
      object.mime_type,
      object.type,
    ]
      .filter((value): value is string => typeof value === "string")
      .join(" ")
      .toLowerCase();

    const mediaType = declaredType || inheritedType;

    const matchesType =
      expectedMode === "video"
        ? mediaType.includes("video")
        : mediaType.includes("image");

    const extensions =
      expectedMode === "video"
        ? /\.(mp4|webm|mov|m3u8)(\?|$)/i
        : /\.(png|jpe?g|webp|gif)(\?|$)/i;

    for (const key of ["url", "download_url", "signed_url"]) {
      const candidate = object[key];

      if (
        typeof candidate === "string" &&
        candidate.startsWith("http") &&
        (matchesType || extensions.test(candidate))
      ) {
        return candidate;
      }
    }

    for (const child of Object.values(object)) {
      const result = search(child, mediaType);
      if (result) return result;
    }

    return undefined;
  }

  return search(value);
}

function App() {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [messages, setMessages] = useState<Message[]>([]);
  const [lastImageUrl, setLastImageUrl] = useState<string | null>(null);
  const [approvingMessageId, setApprovingMessageId] =
    useState<number | null>(null);

  const updateAssistantMessage = (
    id: number,
    updates: Partial<Message>
  ) => {
    setMessages((previous) =>
      previous.map((message) =>
        message.id === id ? { ...message, ...updates } : message
      )
    );
  };

  const displayAgentResult = (
    messageId: number,
    data: AgentResponse,
    mode: MediaMode
  ) => {
    const mediaUrl = extractMediaUrl(data.artifacts, mode);

    if (mode === "image" && mediaUrl) {
      setLastImageUrl(mediaUrl);
    }

    updateAssistantMessage(messageId, {
      content: mediaUrl
        ? mode === "video"
          ? "Your video is ready! Here's what StudioAI created."
          : "Your image is ready! Here's what StudioAI created."
        : data.message ||
          `The Agent completed the task, but no ${mode} URL was found in its artifacts.`,
      imageUrl: mode === "image" ? mediaUrl : undefined,
      videoUrl: mode === "video" ? mediaUrl : undefined,
      approval: undefined,
    });
  };

  const handleSend = async (
    prompt: string,
    mode: MediaMode,
    _file: File | null
  ) => {
    const userPrompt = prompt.trim();

    if (!userPrompt) {
      setMessages((previous) => [
        ...previous,
        {
          id: Date.now(),
          role: "assistant",
          content: "Please enter a prompt to create your image or video.",
        },
      ]);
      return;
    }

    const userMessage: Message = {
      id: Date.now(),
      role: "user",
      content: userPrompt,
    };

    setMessages((previous) => [...previous, userMessage]);

    const assistantId = Date.now() + 3;

    setMessages((previous) => [
      ...previous,
      {
        id: assistantId,
        role: "assistant",
        content:
          mode === "video"
            ? "StudioAI is planning your video..."
            : "StudioAI is understanding your idea...",
      },
    ]);

    try {
      let agentPrompt =
        mode === "video"
          ? `Create a video, NOT a still image. Generate a cinematic video based on this creative brief: ${userPrompt}. Choose an appropriate video generation model, produce a video artifact, and return the generated video.`
          : userPrompt;

      if (mode === "image" && lastImageUrl) {
        agentPrompt += `\n\nPrevious generated image URL: ${lastImageUrl}. If this request involves editing, use the previous image as the reference and preserve all elements not explicitly changed.`;
      }

      const response = await fetch(
        "http://localhost:8000/api/agent/run",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            prompt: agentPrompt,
          }),
        }
      );

      const data: AgentResponse = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Agent execution failed.");
      }

      const approvalInput = data.pendingInputs?.find(
        (item) => item.kind === "approval"
      );

      if (
        data.phase === "waiting_for_input" &&
        approvalInput?.id &&
        data.responseId
      ) {
        updateAssistantMessage(assistantId, {
          content:
            data.message || "Your generation is ready for approval.",
          approval: {
            responseId: data.responseId,
            inputRequestId: approvalInput.id,
            prompt: approvalInput.prompt || "Approve this generation?",
            mode,
          },
        });
        return;
      }

      if (data.status === "completed" || data.phase === "finished") {
        displayAgentResult(assistantId, data, mode);
        return;
      }

      updateAssistantMessage(assistantId, {
        content:
          data.message ||
          "The Agent is still processing your request.",
      });
    } catch (error) {
      console.error("StudioAI Agent error:", error);

      updateAssistantMessage(assistantId, {
        content:
          error instanceof Error
            ? error.message
            : "Something went wrong. Please try again.",
      });
    }
  };

  const handleApproval = async (
    messageId: number,
    approval: Approval,
    decision: "approve" | "reject"
  ) => {
    setApprovingMessageId(messageId);

    try {
      const response = await fetch(
        "http://localhost:8000/api/agent/answer",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            responseId: approval.responseId,
            inputRequestId: approval.inputRequestId,
            decision,
            idempotencyKey: `studioai-${approval.inputRequestId}-${decision}`,
          }),
        }
      );

      const data: AgentResponse = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Unable to process your decision.");
      }

      if (decision === "reject") {
        updateAssistantMessage(messageId, {
          content: "Generation cancelled. No media was generated.",
          approval: undefined,
        });
        return;
      }

      if (data.status === "completed" || data.phase === "finished") {
        displayAgentResult(messageId, data, approval.mode);
      } else {
        updateAssistantMessage(messageId, {
          content:
            data.message ||
            "Your approval was received. The Agent is still processing.",
          approval: undefined,
        });
      }
    } catch (error) {
      console.error("Approval error:", error);

      updateAssistantMessage(messageId, {
        content:
          error instanceof Error
            ? error.message
            : "Unable to process approval.",
      });
    } finally {
      setApprovingMessageId(null);
    }
  };

  const handleNewCreation = () => {
    setMessages([]);
    setLastImageUrl(null);
  };

  return (
    <div className="app-container">
      <aside className={`sidebar ${sidebarOpen ? "open" : "closed"}`}>
        <div className="brand">
          <Sparkles size={23} />
          <span>StudioAI</span>
        </div>

        <button className="new-chat" onClick={handleNewCreation}>
          + New Creation
        </button>

        <div className="sidebar-section">
          <p>WORKSPACE</p>
          <div className="sidebar-item active">✦ Create</div>
          <div className="sidebar-item">◈ Explore</div>
          <div className="sidebar-item">▧ Library</div>
        </div>

        <div className="sidebar-footer">
          <div className="avatar">R</div>
          <div>
            <strong>Rahul</strong>
            <small>Personal Workspace</small>
          </div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <button
            className="icon-button"
            onClick={() => setSidebarOpen(!sidebarOpen)}
          >
            <Menu size={21} />
          </button>
          <span>Creative Workspace</span>
        </header>

        {messages.length === 0 ? (
          <section className="welcome-section">
            <div className="welcome-icon">
              <Sparkles size={25} />
            </div>

            <h1>Imagine it. Create it.</h1>

            <p>
              Your creative AI studio. Turn your ideas into
              extraordinary visuals through conversation.
            </p>

            <div className="suggestions">
              <span>✦ Product photography</span>
              <span>✦ Digital artwork</span>
              <span>✦ Cinematic videos</span>
            </div>
          </section>
        ) : (
          <section className="chat-messages">
            {messages.map((message) => (
              <div key={message.id} className="message-wrapper">
                <ChatMessage
                  role={message.role}
                  content={message.content}
                  imageUrl={message.imageUrl}
                  videoUrl={message.videoUrl}
                  enhancedPrompt={message.enhancedPrompt}
                />

                {message.approval && (
                  <div className="approval-card">
                    <div className="approval-heading">
                      <Sparkles size={18} />
                      <strong>
                        {message.approval.mode === "video"
                          ? "Video generation approval required"
                          : "Image generation approval required"}
                      </strong>
                    </div>

                    <p>{message.approval.prompt}</p>

                    <div className="approval-actions">
                      <button
                        className="approve-button"
                        disabled={approvingMessageId !== null}
                        onClick={() =>
                          handleApproval(
                            message.id,
                            message.approval!,
                            "approve"
                          )
                        }
                      >
                        {approvingMessageId === message.id ? (
                          <Loader2 size={16} className="spin" />
                        ) : (
                          <Check size={16} />
                        )}
                        Approve
                      </button>

                      <button
                        className="reject-button"
                        disabled={approvingMessageId !== null}
                        onClick={() =>
                          handleApproval(
                            message.id,
                            message.approval!,
                            "reject"
                          )
                        }
                      >
                        <X size={16} />
                        Reject
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </section>
        )}

        <MessageInput onSend={handleSend} />
      </main>
    </div>
  );
}

export default App;
