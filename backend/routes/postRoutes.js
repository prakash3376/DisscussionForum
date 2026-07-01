const express = require("express");
const router = express.Router();

const protect = require("../middleware/authMiddleware");
const upload = require("../middleware/uploadMiddleware");

const {
  createPost,
  getPosts,
  getPostById,
  updatePost,
  deletePost,
  reactToPost,
} = require("../controllers/postController");
const {
  addComment,
  getCommentsByPost,
} = require("../controllers/commentController");

const uploadPostMedia = (req, res, next) => {
  upload.single("media")(req, res, (error) => {
    if (error) {
      return res.status(400).json({
        message: error.message,
      });
    }

    next();
  });
};

router.get("/", getPosts);
router.get("/:id", getPostById);
router.post("/", protect, uploadPostMedia, createPost);
router.put("/:id", protect, uploadPostMedia, updatePost);
router.delete("/:id", protect, deletePost);
router.post("/:id/react", protect, reactToPost);
router.get("/:postId/comments", getCommentsByPost);
router.post("/:postId/comments", protect, addComment);

module.exports = router;
