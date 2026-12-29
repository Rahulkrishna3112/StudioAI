import { User, Sparkles, ChevronDown } from "lucide-react";

interface ChatMessageProps {
  role: "user" | "assistant";
  content: string;
  imageUrl?: string;
  videoUrl?: string;
  enhancedPrompt?: string;
}

function ChatMessage({
  role,
  content,
  imageUrl,
  videoUrl,
  enhancedPrompt,
}: ChatMessageProps) {
  const isUser = role === "user";

  return (
    <div className={`message-row ${isUser ? "user-row" : "assistant-row"}`}>
      <div className={`message-avatar ${isUser ? "user-avatar" : "ai-avatar"}`}>
        {isUser ? <User size={17} /> : <Sparkles size={17} />}
      </div>

      <div className="message-content">
        <div className="message-author">
          {isUser ? "You" : "StudioAI"}
        </div>

        <p>{content}</p>

        {enhancedPrompt && (
          <details className="enhanced-prompt">
            <summary>
              <Sparkles size={15} />
              View enhanced prompt
              <ChevronDown size={15} />
            </summary>

            <div className="enhanced-prompt-text">
              {enhancedPrompt}
            </div>
          </details>
        )}

        {imageUrl && (
          <div className="generated-image">
            <img
              src={imageUrl}
              alt="Generated creative result"
              loading="lazy"
            />
          </div>
        )}

        {videoUrl && (
          <div className="generated-video">
            <video
              src={videoUrl}
              controls
              playsInline
              preload="metadata"
              style={{
                width: "100%",
                maxWidth: "640px",
                borderRadius: "12px",
                display: "block",
              }}
            >
              Your browser does not support video playback.
            </video>
          </div>
        )}
      </div>
    </div>
  );
}

export default ChatMessage;
