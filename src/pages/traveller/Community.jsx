import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/useAuth";
import MediaUpload from "../../components/MediaUpload";
import { apiRequest } from "../../lib/api";

function Community() {
  const { user, isAuthenticated } = useAuth();
  const [posts, setPosts] = useState([]);
  const [form, setForm] = useState({ destination: "", text: "", mediaUrl: "", mediaType: "image" });
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const loadPosts = async () => {
    const data = await apiRequest("/community");
    setPosts(data.posts);
  };

  useEffect(() => {
    let active = true;
    apiRequest("/community")
      .then((data) => {
        if (active) setPosts(data.posts);
      })
      .catch((requestError) => {
        if (active) setError(requestError.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const publish = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await apiRequest("/community", { method: "POST", body: form });
      setForm({ destination: "", text: "", mediaUrl: "", mediaType: "image" });
      await loadPosts();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  };

  const removePost = async (postId) => {
    setError("");
    try {
      await apiRequest(`/community/${postId}`, { method: "DELETE" });
      setPosts((current) => current.filter((post) => post._id !== postId));
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  return (
    <main className="community-page">
      <header className="community-hero">
        <div className="community-container">
          <span className="page-label">TRAVELMATE COMMUNITY</span>
          <h1>Stories from the road.</h1>
          <p>Share a place you loved and learn from other travellers’ experiences.</p>
        </div>
      </header>
      <div className="community-container community-layout">
        {error && <p className="form-error" role="alert">{error}</p>}
        {isAuthenticated ? (
          <form className="community-compose" onSubmit={publish}>
            <h2>Share your experience</h2>
            <label>
              Destination
              <input value={form.destination} onChange={(event) => setForm({ ...form, destination: event.target.value })} maxLength="120" required placeholder="Where did you go?" />
            </label>
            <label>
              Your story
              <textarea value={form.text} onChange={(event) => setForm({ ...form, text: event.target.value })} maxLength="2000" rows="4" required placeholder="What should other travellers know?" />
            </label>
            <label>
              Media type
              <select value={form.mediaType} onChange={(event) => setForm({ ...form, mediaType: event.target.value, mediaUrl: "" })}>
                <option value="image">Photo</option>
                <option value="video">Video</option>
              </select>
            </label>
            <div className="community-media-field">
              <span>{form.mediaType === "image" ? "Upload a photo (optional)" : "Upload a video (optional)"}</span>
              <MediaUpload mediaType={form.mediaType} value={form.mediaUrl} onChange={(mediaUrl) => setForm({ ...form, mediaUrl })} />
            </div>
            <label>
              Or use a public {form.mediaType === "image" ? "photo" : "video"} URL
              <input type="url" value={form.mediaUrl} onChange={(event) => setForm({ ...form, mediaUrl: event.target.value })} placeholder="https://…" />
            </label>
            <button type="submit" className="tm-button tm-button-primary" disabled={busy}>{busy ? "Publishing…" : "Publish story"}</button>
          </form>
        ) : (
          <div className="community-sign-in">
            <h2>Have a story to share?</h2>
            <p>Create an account or sign in to post your travel experience.</p>
            <Link to="/login" className="tm-button tm-button-primary">Sign in</Link>
          </div>
        )}

        <section className="community-feed">
          <div className="community-feed-heading">
            <div><h2>Traveller stories</h2><p>Real posts shared by the TravelMate community.</p></div>
          </div>
          {loading ? <p className="page-status">Loading community posts…</p> : posts.length === 0 ? (
            <div className="explore-empty">
              <h3>No stories have been shared yet</h3>
              <p>Be the first to share a helpful travel experience.</p>
            </div>
          ) : posts.map((post) => (
            <article className="community-post" key={post._id}>
              {post.mediaUrl && (post.mediaType === "video" ? (
                <video src={post.mediaUrl} controls preload="metadata" aria-label={`Travel video from ${post.destination}`} />
              ) : (
                <img src={post.mediaUrl} alt={`Travel experience in ${post.destination}`} loading="lazy" />
              ))}
              <div className="community-post-body">
                <div className="community-post-meta">
                  <strong>{post.author?.fullName || "TravelMate member"}</strong>
                  <span>{new Date(post.createdAt).toLocaleDateString()}</span>
                </div>
                <span className="community-destination">{post.destination}</span>
                <p>{post.text}</p>
                {user?.id === post.author?._id && (
                  <button type="button" className="community-delete" onClick={() => removePost(post._id)}>Delete your post</button>
                )}
              </div>
            </article>
          ))}
        </section>
      </div>
    </main>
  );
}

export default Community;
