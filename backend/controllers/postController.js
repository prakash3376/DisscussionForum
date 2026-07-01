const Post = require("../models/Post");
const Comment = require("../models/Comment");
const mongoose = require("mongoose");

const isValidPostId = (id) => mongoose.Types.ObjectId.isValid(id);

const populatePost = (query) => query.populate("author", "name email");

const getMediaFromFile = (file) => {
  if (!file) return undefined;

  return {
    url: `/uploads/${file.filename}`,
    type: file.mimetype.startsWith("video/") ? "video" : "image",
    filename: file.filename,
    originalName: file.originalname,
  };
};

exports.createPost = async (req, res) => {
  try {
    const { title, content } = req.body;

    if (!title || !content) {
      return res.status(400).json({
        message: "Please provide title and content",
      });
    }

    const post = await Post.create({
      title,
      content,
      author: req.user.id,
      media: getMediaFromFile(req.file),
    });

    res.status(201).json(post);

  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

exports.getPosts = async (req, res) => {
  try {
    const { search } = req.query;
    const filter = search
      ? {
          $or: [
            { title: { $regex: search, $options: "i" } },
            { content: { $regex: search, $options: "i" } },
          ],
        }
      : {};

    const posts = await Post.find(filter)
      .populate("author", "name email")
      .sort({ createdAt: -1 });

    res.json(posts);
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

exports.getPostById = async (req, res) => {
  try {
    if (!isValidPostId(req.params.id)) {
      return res.status(400).json({
        message: "Invalid post id",
      });
    }

    const post = await populatePost(Post.findById(req.params.id));

    if (!post) {
      return res.status(404).json({
        message: "Post not found",
      });
    }

    res.json(post);

  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

exports.reactToPost = async (req, res) => {
  try {
    const { id } = req.params;
    const { type } = req.body;

    if (!isValidPostId(id)) {
      return res.status(400).json({
        message: "Invalid post id",
      });
    }

    if (!["like", "dislike"].includes(type)) {
      return res.status(400).json({
        message: "Reaction type must be like or dislike",
      });
    }

    const post = await Post.findById(id);

    if (!post) {
      return res.status(404).json({
        message: "Post not found",
      });
    }

    const userId = req.user.id;
    const alreadyLiked = post.likes.some((like) => like.toString() === userId);
    const alreadyDisliked = post.dislikes.some((dislike) => dislike.toString() === userId);

    post.likes = post.likes.filter((like) => like.toString() !== userId);
    post.dislikes = post.dislikes.filter((dislike) => dislike.toString() !== userId);

    if (type === "like" && !alreadyLiked) {
      post.likes.push(userId);
    }

    if (type === "dislike" && !alreadyDisliked) {
      post.dislikes.push(userId);
    }

    await post.save();

    const updatedPost = await populatePost(Post.findById(id));

    res.json(updatedPost);
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

exports.updatePost = async (req, res) => {
  try {
    const { title, content } = req.body;
    const media = getMediaFromFile(req.file);

    if (!isValidPostId(req.params.id)) {
      return res.status(400).json({
        message: "Invalid post id",
      });
    }

    if (!title && !content && !media) {
      return res.status(400).json({
        message: "Please provide title, content, or media to update",
      });
    }

    const post = await Post.findById(req.params.id);

    if (!post) {
      return res.status(404).json({
        message: "Post not found",
      });
    }

    if (post.author.toString() !== req.user.id) {
      return res.status(403).json({
        message: "Not authorized to update this post",
      });
    }

    if (title) post.title = title;
    if (content) post.content = content;
    if (media) post.media = media;

    const updatedPost = await post.save();

    res.json(updatedPost);
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

exports.deletePost = async (req, res) => {
  try {
    if (!isValidPostId(req.params.id)) {
      return res.status(400).json({
        message: "Invalid post id",
      });
    }

    const post = await Post.findById(req.params.id);

    if (!post) {
      return res.status(404).json({
        message: "Post not found",
      });
    }

    if (post.author.toString() !== req.user.id) {
      return res.status(403).json({
        message: "Not authorized to delete this post",
      });
    }

    await post.deleteOne();
    await Comment.deleteMany({ post: req.params.id });

    res.json({
      message: "Post deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};
