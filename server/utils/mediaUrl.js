function isValidMediaUrl(value, mediaType = "image") {
  if (typeof value !== "string" || value.length > 2048) return false;
  if (!value) return true;

  if (value.startsWith("/uploads/")) {
    const extension = mediaType === "video" ? "mp4|webm" : "jpe?g|png|webp";
    return new RegExp(`^/uploads/[a-f0-9]{32}\\.(${extension})$`, "i").test(value);
  }

  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

module.exports = isValidMediaUrl;
