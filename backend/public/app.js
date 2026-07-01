const state = {
  token: localStorage.getItem("forumToken"),
  user: JSON.parse(localStorage.getItem("forumUser") || "null"),
  posts: [],
  searchTerm: "",
  selectedPost: null,
  comments: [],
  authMode: "login",
};

const els = {
  loginTab: document.getElementById("loginTab"),
  registerTab: document.getElementById("registerTab"),
  authForm: document.getElementById("authForm"),
  nameField: document.getElementById("nameField"),
  nameInput: document.getElementById("nameInput"),
  emailInput: document.getElementById("emailInput"),
  passwordInput: document.getElementById("passwordInput"),
  authButton: document.getElementById("authButton"),
  userPanel: document.getElementById("userPanel"),
  currentUserName: document.getElementById("currentUserName"),
  currentUserEmail: document.getElementById("currentUserEmail"),
  logoutButton: document.getElementById("logoutButton"),
  refreshButton: document.getElementById("refreshButton"),
  searchInput: document.getElementById("searchInput"),
  postForm: document.getElementById("postForm"),
  postTitle: document.getElementById("postTitle"),
  postContent: document.getElementById("postContent"),
  postMedia: document.getElementById("postMedia"),
  composerHint: document.getElementById("composerHint"),
  message: document.getElementById("message"),
  postsList: document.getElementById("postsList"),
  detailEmpty: document.getElementById("detailEmpty"),
  detailContent: document.getElementById("detailContent"),
  closeDetailButton: document.getElementById("closeDetailButton"),
  detailAuthor: document.getElementById("detailAuthor"),
  detailTitle: document.getElementById("detailTitle"),
  detailBody: document.getElementById("detailBody"),
  detailMedia: document.getElementById("detailMedia"),
  detailReactions: document.getElementById("detailReactions"),
  ownerActions: document.getElementById("ownerActions"),
  editPostButton: document.getElementById("editPostButton"),
  deletePostButton: document.getElementById("deletePostButton"),
  commentForm: document.getElementById("commentForm"),
  commentContent: document.getElementById("commentContent"),
  commentsList: document.getElementById("commentsList"),
  commentCount: document.getElementById("commentCount"),
  editModal: document.getElementById("editModal"),
  editForm: document.getElementById("editForm"),
  editTitle: document.getElementById("editTitle"),
  editContent: document.getElementById("editContent"),
  editMedia: document.getElementById("editMedia"),
  cancelEditButton: document.getElementById("cancelEditButton"),
};

const request = async (path, options = {}) => {
  const isFormData = options.body instanceof FormData;
  const headers = isFormData
    ? { ...(options.headers || {}) }
    : {
        "Content-Type": "application/json",
        ...(options.headers || {}),
      };

  if (state.token) {
    headers.Authorization = `Bearer ${state.token}`;
  }

  const response = await fetch(path, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || "Something went wrong");
  }

  return data;
};

const showMessage = (text, type = "error") => {
  els.message.textContent = text;
  els.message.className = `message ${type === "success" ? "success" : ""}`;
  window.setTimeout(() => {
    els.message.classList.add("hidden");
  }, 3500);
};

const formatDate = (value) => {
  if (!value) return "";
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
};

const getAuthorName = (item) => item.author?.name || "Unknown user";
const getAuthorId = (item) => item.author?._id || item.author?.id || item.author;
const isOwner = (item) => state.user && getAuthorId(item) === state.user.id;
const getIds = (items = []) => items.map((item) => item?._id || item?.id || item?.toString?.() || item);
const hasReacted = (post, type) => {
  if (!state.user) return false;
  return getIds(post[type]).includes(state.user.id);
};
const renderMedia = (post, className = "post-media") => {
  if (!post.media?.url) return "";

  if (post.media.type === "video") {
    return `<video class="${className}" src="${post.media.url}" controls preload="metadata"></video>`;
  }

  return `<img class="${className}" src="${post.media.url}" alt="${escapeHtml(post.media.originalName || post.title)}" loading="lazy" />`;
};

const setAuthMode = (mode) => {
  state.authMode = mode;
  els.loginTab.classList.toggle("active", mode === "login");
  els.registerTab.classList.toggle("active", mode === "register");
  els.nameField.classList.toggle("hidden", mode === "login");
  els.authButton.textContent = mode === "login" ? "Login" : "Create Account";
  els.passwordInput.autocomplete = mode === "login" ? "current-password" : "new-password";
};

const renderAuth = () => {
  const signedIn = Boolean(state.user && state.token);
  els.userPanel.classList.toggle("hidden", !signedIn);
  els.currentUserName.textContent = state.user?.name || "";
  els.currentUserEmail.textContent = state.user?.email || "";
  els.composerHint.textContent = signedIn ? "Ready to publish." : "Login to create a post.";
  els.postTitle.disabled = !signedIn;
  els.postContent.disabled = !signedIn;
  els.postMedia.disabled = !signedIn;
  els.commentContent.disabled = !signedIn;
};

const renderPosts = () => {
  if (!state.posts.length) {
    els.postsList.innerHTML = `<div class="post-card"><h3>No posts yet</h3><p>Start the first discussion after logging in.</p></div>`;
    return;
  }

  els.postsList.innerHTML = state.posts.map((post) => `
    <button class="post-card" type="button" data-post-id="${post._id}">
      <div class="post-meta">
        <span>${getAuthorName(post)}</span>
        <span>${formatDate(post.createdAt)}</span>
        <span>${post.likes?.length || 0} likes</span>
        <span>${post.dislikes?.length || 0} dislikes</span>
      </div>
      <h3>${escapeHtml(post.title)}</h3>
      <p>${escapeHtml(post.content).slice(0, 180)}${post.content.length > 180 ? "..." : ""}</p>
      ${renderMedia(post, "post-card-media")}
    </button>
  `).join("");
};

const renderDetail = () => {
  const post = state.selectedPost;
  const hasPost = Boolean(post);

  els.detailEmpty.classList.toggle("hidden", hasPost);
  els.detailContent.classList.toggle("hidden", !hasPost);

  if (!post) return;

  els.detailAuthor.textContent = `${getAuthorName(post)} - ${formatDate(post.createdAt)}`;
  els.detailTitle.textContent = post.title;
  els.detailBody.textContent = post.content;
  els.detailMedia.innerHTML = renderMedia(post, "detail-media-item");
  els.detailReactions.innerHTML = `
    <button class="reaction-button ${hasReacted(post, "likes") ? "active" : ""}" type="button" data-reaction="like">
      <span>Like</span>
      <strong>${post.likes?.length || 0}</strong>
    </button>
    <button class="reaction-button ${hasReacted(post, "dislikes") ? "active dislike" : ""}" type="button" data-reaction="dislike">
      <span>Dislike</span>
      <strong>${post.dislikes?.length || 0}</strong>
    </button>
  `;
  els.ownerActions.classList.toggle("hidden", !isOwner(post));
  els.commentForm.classList.toggle("hidden", !state.token);
  renderComments();
};

const renderComments = () => {
  els.commentCount.textContent = state.comments.length;

  if (!state.comments.length) {
    els.commentsList.innerHTML = `<div class="comment"><div class="comment-meta">No comments yet</div><p>Be the first to reply.</p></div>`;
    return;
  }

  els.commentsList.innerHTML = state.comments.map((comment) => `
    <div class="comment">
      <div class="comment-top">
        <div class="comment-meta">
          <span>${getAuthorName(comment)}</span>
          <span>${formatDate(comment.createdAt)}</span>
        </div>
        ${isOwner(comment) ? `<button class="ghost-button" type="button" data-comment-id="${comment._id}">Delete</button>` : ""}
      </div>
      <p>${escapeHtml(comment.content)}</p>
    </div>
  `).join("");
};

const escapeHtml = (value) => {
  const div = document.createElement("div");
  div.textContent = value || "";
  return div.innerHTML;
};

const loadPosts = async () => {
  const query = state.searchTerm ? `?search=${encodeURIComponent(state.searchTerm)}` : "";
  state.posts = await request(`/api/posts${query}`);
  renderPosts();

  if (state.selectedPost) {
    const updatedPost = state.posts.find((post) => post._id === state.selectedPost._id);
    state.selectedPost = updatedPost || null;
    renderDetail();
  }
};

const reactToSelectedPost = async (type) => {
  if (!state.token) {
    showMessage("Please login to like or dislike a post.");
    return;
  }

  if (!state.selectedPost) return;

  state.selectedPost = await request(`/api/posts/${state.selectedPost._id}/react`, {
    method: "POST",
    body: JSON.stringify({ type }),
  });

  state.posts = state.posts.map((post) =>
    post._id === state.selectedPost._id ? state.selectedPost : post
  );

  renderPosts();
  renderDetail();
};

const openPost = async (postId) => {
  state.selectedPost = await request(`/api/posts/${postId}`);
  state.comments = await request(`/api/posts/${postId}/comments`);
  renderDetail();
};

els.loginTab.addEventListener("click", () => setAuthMode("login"));
els.registerTab.addEventListener("click", () => setAuthMode("register"));

els.authForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  try {
    const body = {
      email: els.emailInput.value.trim(),
      password: els.passwordInput.value,
    };

    if (state.authMode === "register") {
      body.name = els.nameInput.value.trim();
    }

    const endpoint = state.authMode === "login" ? "/api/auth/login" : "/api/auth/register";
    const data = await request(endpoint, {
      method: "POST",
      body: JSON.stringify(body),
    });

    if (state.authMode === "register") {
      showMessage("Account created. Login with your new account.", "success");
      setAuthMode("login");
      els.passwordInput.value = "";
      return;
    }

    state.token = data.token;
    state.user = data.user;
    localStorage.setItem("forumToken", state.token);
    localStorage.setItem("forumUser", JSON.stringify(state.user));
    els.authForm.reset();
    renderAuth();
    renderDetail();
    showMessage("Logged in successfully.", "success");
  } catch (error) {
    showMessage(error.message);
  }
});

els.logoutButton.addEventListener("click", () => {
  state.token = null;
  state.user = null;
  localStorage.removeItem("forumToken");
  localStorage.removeItem("forumUser");
  renderAuth();
  renderDetail();
  showMessage("Logged out.", "success");
});

els.refreshButton.addEventListener("click", async () => {
  try {
    await loadPosts();
    showMessage("Feed refreshed.", "success");
  } catch (error) {
    showMessage(error.message);
  }
});

els.searchInput.addEventListener("input", async () => {
  state.searchTerm = els.searchInput.value.trim();

  try {
    await loadPosts();
  } catch (error) {
    showMessage(error.message);
  }
});

els.postForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  if (!state.token) {
    showMessage("Please login to create a post.");
    return;
  }

  try {
    const formData = new FormData();
    formData.append("title", els.postTitle.value.trim());
    formData.append("content", els.postContent.value.trim());

    if (els.postMedia.files[0]) {
      formData.append("media", els.postMedia.files[0]);
    }

    await request("/api/posts", {
      method: "POST",
      body: formData,
    });

    els.postForm.reset();
    await loadPosts();
    showMessage("Post published.", "success");
  } catch (error) {
    showMessage(error.message);
  }
});

els.postsList.addEventListener("click", async (event) => {
  const card = event.target.closest("[data-post-id]");
  if (!card) return;

  try {
    await openPost(card.dataset.postId);
  } catch (error) {
    showMessage(error.message);
  }
});

els.closeDetailButton.addEventListener("click", () => {
  state.selectedPost = null;
  state.comments = [];
  renderDetail();
});

els.detailReactions.addEventListener("click", async (event) => {
  const button = event.target.closest("[data-reaction]");
  if (!button) return;

  try {
    await reactToSelectedPost(button.dataset.reaction);
  } catch (error) {
    showMessage(error.message);
  }
});

els.commentForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  if (!state.selectedPost) return;

  try {
    await request(`/api/posts/${state.selectedPost._id}/comments`, {
      method: "POST",
      body: JSON.stringify({
        content: els.commentContent.value.trim(),
      }),
    });

    els.commentContent.value = "";
    await openPost(state.selectedPost._id);
    showMessage("Comment added.", "success");
  } catch (error) {
    showMessage(error.message);
  }
});

els.commentsList.addEventListener("click", async (event) => {
  const button = event.target.closest("[data-comment-id]");
  if (!button) return;

  try {
    await request(`/api/comments/${button.dataset.commentId}`, {
      method: "DELETE",
    });
    await openPost(state.selectedPost._id);
    showMessage("Comment deleted.", "success");
  } catch (error) {
    showMessage(error.message);
  }
});

els.editPostButton.addEventListener("click", () => {
  if (!state.selectedPost) return;
  els.editTitle.value = state.selectedPost.title;
  els.editContent.value = state.selectedPost.content;
  els.editMedia.value = "";
  els.editModal.classList.remove("hidden");
});

els.cancelEditButton.addEventListener("click", () => {
  els.editModal.classList.add("hidden");
});

els.editForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  try {
    const formData = new FormData();
    formData.append("title", els.editTitle.value.trim());
    formData.append("content", els.editContent.value.trim());

    if (els.editMedia.files[0]) {
      formData.append("media", els.editMedia.files[0]);
    }

    await request(`/api/posts/${state.selectedPost._id}`, {
      method: "PUT",
      body: formData,
    });

    els.editModal.classList.add("hidden");
    await loadPosts();
    await openPost(state.selectedPost._id);
    showMessage("Post updated.", "success");
  } catch (error) {
    showMessage(error.message);
  }
});

els.deletePostButton.addEventListener("click", async () => {
  if (!state.selectedPost) return;

  const shouldDelete = window.confirm("Delete this post?");
  if (!shouldDelete) return;

  try {
    await request(`/api/posts/${state.selectedPost._id}`, {
      method: "DELETE",
    });
    state.selectedPost = null;
    state.comments = [];
    await loadPosts();
    renderDetail();
    showMessage("Post deleted.", "success");
  } catch (error) {
    showMessage(error.message);
  }
});

const init = async () => {
  setAuthMode("login");
  renderAuth();
  renderDetail();

  try {
    await loadPosts();
  } catch (error) {
    showMessage(error.message);
  }
};

init();
