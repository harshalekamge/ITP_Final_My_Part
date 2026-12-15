// Community forum (malith branch), rebuilt on the shared login instead of a hard-coded user id.
import express from "express";
import mongoose from "mongoose";
import userAuth from "../middleware/userAuth.js";
import { requireAdmin, optionalAuth } from "../middleware/roles.js";
import { Post, Question, Vote } from "../models/forumModels.js";

const router = express.Router();
const valid = (id) => mongoose.isValidObjectId(id);
const isOwnerOrAdmin = (user, authorId) =>
  user && (user.role === "admin" || String(authorId?._id || authorId) === String(user._id));
const authorOut = (a) => (a ? { _id: a._id, name: a.name } : { _id: null, name: "Deleted user" });

const postOut = (p, user) => ({
  _id: p._id,
  content: p.content,
  attachment: p.attachment,
  author: authorOut(p.author),
  createdAt: p.createdAt,
  updatedAt: p.updatedAt,
  comments: (p.comments || []).map((c) => ({
    _id: c._id,
    content: c.content,
    author: authorOut(c.author),
    createdAt: c.createdAt,
    canDelete: isOwnerOrAdmin(user, c.author),
  })),
  commentCount: (p.comments || []).length,
  reactionCount: (p.favoritedBy || []).length,
  favorited: user ? p.favoritedBy.some((id) => String(id) === String(user._id)) : false,
  flagCount: user?.role === "admin" ? (p.flaggedBy || []).length : undefined,
  flagged: user ? p.flaggedBy.some((id) => String(id) === String(user._id)) : false,
  canEdit: isOwnerOrAdmin(user, p.author),
});

// ----- Posts -----
router.get("/posts", optionalAuth, async (req, res) => {
  const posts = await Post.find()
    .sort({ createdAt: -1 })
    .populate("author", "name")
    .populate("comments.author", "name");
  return res.json({ success: true, posts: posts.map((p) => postOut(p, req.user)) });
});
router.post("/posts", userAuth, async (req, res) => {
  const content = (req.body.content || "").trim();
  if (!content) return res.status(400).json({ success: false, message: "Write something first." });
  const post = await Post.create({ content, attachment: req.body.attachment || "", author: req.user._id });
  await post.populate("author", "name");
  return res.status(201).json({ success: true, post: postOut(post, req.user) });
});
router.put("/posts/:id", userAuth, async (req, res) => {
  if (!valid(req.params.id)) return res.status(400).json({ success: false, message: "Invalid post id." });
  const post = await Post.findById(req.params.id);
  if (!post) return res.status(404).json({ success: false, message: "Post not found." });
  if (!isOwnerOrAdmin(req.user, post.author)) return res.status(403).json({ success: false, message: "You can only edit your own posts." });
  const content = (req.body.content || "").trim();
  if (!content) return res.status(400).json({ success: false, message: "Content is required." });
  post.content = content;
  if (req.body.attachment !== undefined) post.attachment = req.body.attachment;
  await post.save();
  return res.json({ success: true, message: "Post updated." });
});
router.delete("/posts/:id", userAuth, async (req, res) => {
  if (!valid(req.params.id)) return res.status(400).json({ success: false, message: "Invalid post id." });
  const post = await Post.findById(req.params.id);
  if (!post) return res.status(404).json({ success: false, message: "Post not found." });
  if (!isOwnerOrAdmin(req.user, post.author)) return res.status(403).json({ success: false, message: "You can only delete your own posts." });
  await post.deleteOne();
  return res.json({ success: true, message: "Post deleted." });
});
const toggleIn = (arr, id) => {
  const i = arr.findIndex((x) => String(x) === String(id));
  if (i >= 0) arr.splice(i, 1);
  else arr.push(id);
  return i < 0;
};
router.post("/posts/:id/favorite", userAuth, async (req, res) => {
  if (!valid(req.params.id)) return res.status(400).json({ success: false, message: "Invalid post id." });
  const post = await Post.findById(req.params.id);
  if (!post) return res.status(404).json({ success: false, message: "Post not found." });
  const favorited = toggleIn(post.favoritedBy, req.user._id);
  await post.save();
  return res.json({ success: true, favorited, reactionCount: post.favoritedBy.length });
});
router.post("/posts/:id/flag", userAuth, async (req, res) => {
  if (!valid(req.params.id)) return res.status(400).json({ success: false, message: "Invalid post id." });
  const post = await Post.findById(req.params.id);
  if (!post) return res.status(404).json({ success: false, message: "Post not found." });
  const flagged = toggleIn(post.flaggedBy, req.user._id);
  await post.save();
  return res.json({ success: true, flagged });
});
router.post("/posts/:id/comments", userAuth, async (req, res) => {
  if (!valid(req.params.id)) return res.status(400).json({ success: false, message: "Invalid post id." });
  const content = (req.body.content || "").trim();
  if (!content) return res.status(400).json({ success: false, message: "Comment is empty." });
  const post = await Post.findById(req.params.id);
  if (!post) return res.status(404).json({ success: false, message: "Post not found." });
  post.comments.push({ content, author: req.user._id });
  await post.save();
  return res.status(201).json({ success: true, message: "Comment added." });
});
router.delete("/posts/:id/comments/:commentId", userAuth, async (req, res) => {
  const post = valid(req.params.id) ? await Post.findById(req.params.id) : null;
  const comment = post?.comments.id(req.params.commentId);
  if (!comment) return res.status(404).json({ success: false, message: "Comment not found." });
  if (!isOwnerOrAdmin(req.user, comment.author)) return res.status(403).json({ success: false, message: "Not allowed." });
  comment.deleteOne();
  await post.save();
  return res.json({ success: true, message: "Comment deleted." });
});

// ----- Questions & answers -----
const questionOut = (q, user, userVote = 0) => ({
  _id: q._id,
  title: q.title,
  content: q.content,
  author: authorOut(q.author),
  createdAt: q.createdAt,
  updatedAt: q.updatedAt,
  answers: (q.answers || []).map((a) => ({
    _id: a._id,
    content: a.content,
    author: authorOut(a.author),
    createdAt: a.createdAt,
    canDelete: isOwnerOrAdmin(user, a.author),
  })),
  answerCount: (q.answers || []).length,
  upvotes: q.upvotes,
  downvotes: q.downvotes,
  score: q.upvotes - q.downvotes,
  isPinned: q.isPinned,
  userVote,
  canEdit: isOwnerOrAdmin(user, q.author),
});

router.get("/questions", optionalAuth, async (req, res) => {
  const sort = req.query.sort === "top" ? { isPinned: -1, upvotes: -1 } : { isPinned: -1, updatedAt: -1 };
  const questions = await Question.find().sort(sort).populate("author", "name").populate("answers.author", "name");
  let votes = {};
  if (req.user) {
    const vs = await Vote.find({ userId: req.user._id, questionId: { $in: questions.map((q) => q._id) } });
    votes = Object.fromEntries(vs.map((v) => [String(v.questionId), v.vote]));
  }
  return res.json({
    success: true,
    questions: questions.map((q) => questionOut(q, req.user, votes[String(q._id)] || 0)),
  });
});
router.get("/questions/:id", optionalAuth, async (req, res) => {
  if (!valid(req.params.id)) return res.status(400).json({ success: false, message: "Invalid question id." });
  const q = await Question.findById(req.params.id).populate("author", "name").populate("answers.author", "name");
  if (!q) return res.status(404).json({ success: false, message: "Question not found." });
  const v = req.user ? await Vote.findOne({ userId: req.user._id, questionId: q._id }) : null;
  return res.json({ success: true, question: questionOut(q, req.user, v ? v.vote : 0) });
});
router.post("/questions", userAuth, async (req, res) => {
  const content = (req.body.content || "").trim();
  if (!content) return res.status(400).json({ success: false, message: "Describe your question." });
  const q = await Question.create({ title: (req.body.title || "").trim(), content, author: req.user._id });
  return res.status(201).json({ success: true, questionId: q._id });
});
router.put("/questions/:id", userAuth, async (req, res) => {
  const q = valid(req.params.id) ? await Question.findById(req.params.id) : null;
  if (!q) return res.status(404).json({ success: false, message: "Question not found." });
  if (!isOwnerOrAdmin(req.user, q.author)) return res.status(403).json({ success: false, message: "You can only edit your own questions." });
  if (req.body.title !== undefined) q.title = String(req.body.title).trim();
  if (req.body.content !== undefined) q.content = String(req.body.content).trim();
  if (!q.content) return res.status(400).json({ success: false, message: "Content is required." });
  await q.save();
  return res.json({ success: true, message: "Question updated." });
});
router.delete("/questions/:id", userAuth, async (req, res) => {
  const q = valid(req.params.id) ? await Question.findById(req.params.id) : null;
  if (!q) return res.status(404).json({ success: false, message: "Question not found." });
  if (!isOwnerOrAdmin(req.user, q.author)) return res.status(403).json({ success: false, message: "You can only delete your own questions." });
  await Vote.deleteMany({ questionId: q._id });
  await q.deleteOne();
  return res.json({ success: true, message: "Question deleted." });
});
router.post("/questions/:id/pin", userAuth, requireAdmin, async (req, res) => {
  const q = valid(req.params.id) ? await Question.findById(req.params.id) : null;
  if (!q) return res.status(404).json({ success: false, message: "Question not found." });
  q.isPinned = !q.isPinned;
  await q.save();
  return res.json({ success: true, isPinned: q.isPinned });
});
router.post("/questions/:id/answers", userAuth, async (req, res) => {
  const content = (req.body.content || "").trim();
  if (!content) return res.status(400).json({ success: false, message: "Answer is empty." });
  const q = valid(req.params.id) ? await Question.findById(req.params.id) : null;
  if (!q) return res.status(404).json({ success: false, message: "Question not found." });
  q.answers.push({ content, author: req.user._id });
  await q.save();
  return res.status(201).json({ success: true, message: "Answer added." });
});
router.delete("/questions/:id/answers/:answerId", userAuth, async (req, res) => {
  const q = valid(req.params.id) ? await Question.findById(req.params.id) : null;
  const a = q?.answers.id(req.params.answerId);
  if (!a) return res.status(404).json({ success: false, message: "Answer not found." });
  if (!isOwnerOrAdmin(req.user, a.author)) return res.status(403).json({ success: false, message: "Not allowed." });
  a.deleteOne();
  await q.save();
  return res.json({ success: true, message: "Answer deleted." });
});
// Vote logic kept from malith's vote.controller: same vote again removes it, opposite vote switches it.
router.post("/questions/:id/vote", userAuth, async (req, res) => {
  const voteType = Number(req.body.voteType);
  if (![1, -1].includes(voteType)) return res.status(400).json({ success: false, message: "voteType must be 1 or -1." });
  const q = valid(req.params.id) ? await Question.findById(req.params.id) : null;
  if (!q) return res.status(404).json({ success: false, message: "Question not found." });
  const existing = await Vote.findOne({ userId: req.user._id, questionId: q._id });
  let userVote = voteType;
  if (!existing) {
    await Vote.create({ userId: req.user._id, questionId: q._id, vote: voteType });
    if (voteType === 1) q.upvotes += 1;
    else q.downvotes += 1;
  } else if (existing.vote === voteType) {
    await existing.deleteOne();
    if (voteType === 1) q.upvotes -= 1;
    else q.downvotes -= 1;
    userVote = 0;
  } else {
    existing.vote = voteType;
    await existing.save();
    if (voteType === 1) { q.upvotes += 1; q.downvotes -= 1; } else { q.upvotes -= 1; q.downvotes += 1; }
  }
  await q.save();
  return res.json({ success: true, upvotes: q.upvotes, downvotes: q.downvotes, totalVotes: q.upvotes - q.downvotes, userVote });
});

export default router;
