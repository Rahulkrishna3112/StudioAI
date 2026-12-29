import { useRef, useState } from "react";
import {
  ArrowUp,
  Image,
  Video,
  Paperclip,
  X,
  Sparkles,
} from "lucide-react";

interface MessageInputProps {
  onSend: (prompt: string, mode: "image" | "video", file: File | null) => void;
}

function MessageInput({ onSend }: MessageInputProps) {
  const [prompt, setPrompt] = useState("");
  const [mode, setMode] = useState<"image" | "video">("image");
  const [file, setFile] = useState<File | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSend = () => {
    if (!prompt.trim() && !file) return;

    onSend(prompt.trim(), mode, file);
    setPrompt("");
    setFile(null);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  return (
    <div className="composer">
      <div className="composer-top">
        <Sparkles size={16} color="#b99aff" />
        <span>Describe your creative vision</span>
      </div>

      <textarea
        placeholder="Imagine something extraordinary..."
        value={prompt}
        onChange={(e) => setPrompt(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            handleSend();
          }
        }}
        rows={3}
      />

      {file && (
        <div className="file-preview">
          <span>{file.name}</span>
          <button onClick={() => setFile(null)} aria-label="Remove attachment">
            <X size={16} />
          </button>
        </div>
      )}

      <div className="composer-bottom">
        <div className="composer-tools">
          <button
            className={`mode-button ${mode === "image" ? "selected" : ""}`}
            onClick={() => setMode("image")}
          >
            <Image size={16} />
            Image
          </button>

          <button
            className={`mode-button ${mode === "video" ? "selected" : ""}`}
            onClick={() => setMode("video")}
          >
            <Video size={16} />
            Video
          </button>

          <button
            className="attach-button"
            onClick={() => fileInputRef.current?.click()}
            aria-label="Attach image or video"
          >
            <Paperclip size={17} />
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,video/*"
            hidden
            onChange={(e) => setFile(e.target.files?.[0] || null)}
          />
        </div>

        <button
          className="send-button"
          onClick={handleSend}
          disabled={!prompt.trim() && !file}
          aria-label="Send prompt"
        >
          <ArrowUp size={19} />
        </button>
      </div>
    </div>
  );
}

export default MessageInput;
