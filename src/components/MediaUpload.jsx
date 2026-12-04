import { useState } from "react";
import { apiRequest } from "../lib/api";

const acceptedTypes = {
  image: "image/jpeg,image/png,image/webp",
  video: "video/mp4,video/webm",
};
const MAX_FILE_SIZE = 20 * 1024 * 1024;

function MediaUpload({ mediaType = "image", value = "", onChange }) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  const upload = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (file.size > MAX_FILE_SIZE) {
      setError("Choose a file smaller than 20 MB.");
      return;
    }

    setUploading(true);
    setError("");
    try {
      const body = new FormData();
      body.append("file", file);
      const result = await apiRequest("/media", { method: "POST", body });
      onChange(result.mediaUrl);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="media-upload">
      <label className="media-upload-control">
        <span>{uploading ? "Uploading…" : `Upload ${mediaType === "video" ? "a video" : "a photo"}`}</span>
        <input
          type="file"
          accept={acceptedTypes[mediaType]}
          onChange={upload}
          disabled={uploading}
        />
      </label>
      <small>Saved on this TravelMate server. JPEG, PNG, WebP, MP4 or WebM, up to 20 MB.</small>
      {error && <span className="media-upload-error" role="alert">{error}</span>}
      {value && (mediaType === "video" ? (
        <video className="media-upload-preview" src={value} controls preload="metadata" />
      ) : (
        <img className="media-upload-preview" src={value} alt="Selected upload preview" />
      ))}
    </div>
  );
}

export default MediaUpload;
