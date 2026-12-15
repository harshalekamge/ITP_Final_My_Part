// Community Forum: posts and Q&A from the malith branch, now on real accounts.
import React, { useCallback, useEffect, useState } from "react";
import { Link as RouterLink } from "react-router-dom";
import DOMPurify from "dompurify";
import {
  Container, Tabs, Tab, Box, Button, Card, CardHeader, CardContent, CardActions, Avatar,
  Typography, IconButton, Menu, MenuItem, Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, Chip, Alert, Stack, ToggleButton, ToggleButtonGroup, Divider,
} from "@mui/material";
import MoreVertIcon from "@mui/icons-material/MoreVert";
import ThumbUpIcon from "@mui/icons-material/ThumbUp";
import ThumbUpOffAltIcon from "@mui/icons-material/ThumbUpOffAlt";
import ChatBubbleOutlineIcon from "@mui/icons-material/ChatBubbleOutline";
import ArrowUpwardIcon from "@mui/icons-material/ArrowUpward";
import ArrowDownwardIcon from "@mui/icons-material/ArrowDownward";
import PushPinIcon from "@mui/icons-material/PushPin";
import { useAuth } from "../../context/AuthContext";
import { api } from "../../utils/api";
import RichEditor from "./RichEditor";

const fmt = (d) => new Date(d).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
const avatar = (name) => <Avatar sx={{ bgcolor: "#2e7d32" }}>{(name || "?").charAt(0).toUpperCase()}</Avatar>;
const clean = (html) => DOMPurify.sanitize(html, { ADD_ATTR: ["target"] });

function OwnerMenu({ items }) {
  const [anchor, setAnchor] = useState(null);
  const shown = items.filter(Boolean);
  if (!shown.length) return null;
  return (
    <>
      <IconButton aria-label="More actions" onClick={(e) => setAnchor(e.currentTarget)}><MoreVertIcon /></IconButton>
      <Menu anchorEl={anchor} open={Boolean(anchor)} onClose={() => setAnchor(null)}>
        {shown.map((it) => (
          <MenuItem key={it.label} sx={it.danger ? { color: "error.main" } : undefined} onClick={() => { setAnchor(null); it.onClick(); }}>
            {it.label}
          </MenuItem>
        ))}
      </Menu>
    </>
  );
}

function PostEditorDialog({ open, initial, onClose, onSave, title }) {
  const [html, setHtml] = useState(initial || "");
  useEffect(() => setHtml(initial || ""), [initial, open]);
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>{title}</DialogTitle>
      <DialogContent>{open && <RichEditor initialHtml={initial || ""} onChange={setHtml} />}</DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button variant="contained" onClick={() => onSave(html)} disabled={!html.replace(/<[^>]*>/g, "").trim() && !html.includes("<img")}>Post</Button>
      </DialogActions>
    </Dialog>
  );
}

function PostCard({ post, loggedIn, onChanged, setError }) {
  const [editing, setEditing] = useState(false);
  const [showComments, setShowComments] = useState(false);
  const [comment, setComment] = useState("");
  const run = async (fn) => { try { await fn(); onChanged(); } catch (e) { setError(e.message); } };
  return (
    <Card sx={{ mb: 2 }} data-testid="post-card">
      <CardHeader
        avatar={avatar(post.author.name)}
        title={post.author.name}
        subheader={fmt(post.createdAt)}
        action={
          <OwnerMenu
            items={[
              post.canEdit && { label: "Edit", onClick: () => setEditing(true) },
              loggedIn && { label: post.flagged ? "Remove flag" : "Flag", onClick: () => run(() => api(`/forum/posts/${post._id}/flag`, { method: "POST" })) },
              post.canEdit && { label: "Delete", danger: true, onClick: () => window.confirm("Delete this post?") && run(() => api(`/forum/posts/${post._id}`, { method: "DELETE" })) },
            ]}
          />
        }
      />
      <CardContent sx={{ pt: 0 }}>
        <div className="forum-content" dangerouslySetInnerHTML={{ __html: clean(post.content) }} />
        {post.flagCount > 0 && <Chip size="small" color="warning" label={`Flagged ${post.flagCount}x`} sx={{ mt: 1 }} />}
      </CardContent>
      <CardActions>
        <Button size="small" startIcon={post.favorited ? <ThumbUpIcon /> : <ThumbUpOffAltIcon />} disabled={!loggedIn}
          onClick={() => run(() => api(`/forum/posts/${post._id}/favorite`, { method: "POST" }))}>
          {post.reactionCount}
        </Button>
        <Button size="small" startIcon={<ChatBubbleOutlineIcon />} onClick={() => setShowComments((s) => !s)}>
          {post.commentCount} comments
        </Button>
      </CardActions>
      {showComments && (
        <CardContent sx={{ bgcolor: "#f6f8f6" }}>
          {post.comments.length === 0 && <Typography variant="body2" color="text.secondary">No comments yet.</Typography>}
          {post.comments.map((c) => (
            <Box key={c._id} sx={{ mb: 1 }}>
              <Typography variant="body2"><strong>{c.author.name}</strong> {c.content}</Typography>
              <Typography variant="caption" color="text.secondary">{fmt(c.createdAt)}</Typography>
              {c.canDelete && <Button size="small" color="error" onClick={() => run(() => api(`/forum/posts/${post._id}/comments/${c._id}`, { method: "DELETE" }))}>Delete</Button>}
            </Box>
          ))}
          {loggedIn && (
            <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
              <TextField size="small" fullWidth placeholder="Write a comment" value={comment} onChange={(e) => setComment(e.target.value)} />
              <Button variant="contained" disabled={!comment.trim()} onClick={() => run(async () => { await api(`/forum/posts/${post._id}/comments`, { method: "POST", body: { content: comment } }); setComment(""); })}>Send</Button>
            </Stack>
          )}
        </CardContent>
      )}
      <PostEditorDialog open={editing} initial={post.content} title="Edit post" onClose={() => setEditing(false)}
        onSave={(html) => run(async () => { await api(`/forum/posts/${post._id}`, { method: "PUT", body: { content: html } }); setEditing(false); })} />
    </Card>
  );
}

function QuestionDialog({ open, initial, onClose, onSave }) {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  useEffect(() => { setTitle(initial?.title || ""); setContent(initial?.content || ""); }, [initial, open]);
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>{initial ? "Edit question" : "Ask a question"}</DialogTitle>
      <DialogContent>
        <TextField label="Title" fullWidth margin="dense" value={title} onChange={(e) => setTitle(e.target.value)} />
        <TextField label="Question" fullWidth multiline rows={4} margin="dense" value={content} onChange={(e) => setContent(e.target.value)} />
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button variant="contained" disabled={!content.trim()} onClick={() => onSave({ title, content })}>Submit</Button>
      </DialogActions>
    </Dialog>
  );
}

function QuestionCard({ q, loggedIn, isAdmin, onChanged, setError }) {
  const [editing, setEditing] = useState(false);
  const [open, setOpen] = useState(false);
  const [answer, setAnswer] = useState("");
  const run = async (fn) => { try { await fn(); onChanged(); } catch (e) { setError(e.message); } };
  const vote = (v) => run(() => api(`/forum/questions/${q._id}/vote`, { method: "POST", body: { voteType: v } }));
  return (
    <Card sx={{ mb: 2, display: "flex" }} data-testid="question-card">
      <Box sx={{ display: "flex", flexDirection: "column", alignItems: "center", p: 1, minWidth: 56 }}>
        <IconButton aria-label="Upvote" disabled={!loggedIn} color={q.userVote === 1 ? "success" : "default"} onClick={() => vote(1)}><ArrowUpwardIcon /></IconButton>
        <Typography fontWeight={600} data-testid="question-score">{q.score}</Typography>
        <IconButton aria-label="Downvote" disabled={!loggedIn} color={q.userVote === -1 ? "error" : "default"} onClick={() => vote(-1)}><ArrowDownwardIcon /></IconButton>
      </Box>
      <Box sx={{ flex: 1 }}>
        <CardHeader
          avatar={avatar(q.author.name)}
          title={<>{q.isPinned && <Chip size="small" icon={<PushPinIcon />} label="Pinned" color="success" sx={{ mr: 1 }} />}{q.title || "Question"}</>}
          subheader={`${q.author.name} · ${fmt(q.createdAt)} · ${q.upvotes} up, ${q.downvotes} down`}
          action={
            <OwnerMenu items={[
              isAdmin && { label: q.isPinned ? "Unpin" : "Pin", onClick: () => run(() => api(`/forum/questions/${q._id}/pin`, { method: "POST" })) },
              q.canEdit && { label: "Edit", onClick: () => setEditing(true) },
              q.canEdit && { label: "Delete", danger: true, onClick: () => window.confirm("Delete this question?") && run(() => api(`/forum/questions/${q._id}`, { method: "DELETE" })) },
            ]} />
          }
        />
        <CardContent sx={{ pt: 0 }}><Typography sx={{ whiteSpace: "pre-wrap" }}>{q.content}</Typography></CardContent>
        <CardActions><Button size="small" onClick={() => setOpen((o) => !o)}>{q.answerCount} answers</Button></CardActions>
        {open && (
          <CardContent sx={{ bgcolor: "#f6f8f6" }}>
            {q.answers.map((a) => (
              <Box key={a._id} sx={{ mb: 1.5 }}>
                <Typography variant="body2" sx={{ whiteSpace: "pre-wrap" }}>{a.content}</Typography>
                <Typography variant="caption" color="text.secondary">{a.author.name} · {fmt(a.createdAt)}</Typography>
                {a.canDelete && <Button size="small" color="error" onClick={() => run(() => api(`/forum/questions/${q._id}/answers/${a._id}`, { method: "DELETE" }))}>Delete</Button>}
                <Divider sx={{ mt: 1 }} />
              </Box>
            ))}
            {loggedIn ? (
              <Stack direction="row" spacing={1}>
                <TextField size="small" fullWidth multiline placeholder="Write an answer" value={answer} onChange={(e) => setAnswer(e.target.value)} />
                <Button variant="contained" disabled={!answer.trim()} onClick={() => run(async () => { await api(`/forum/questions/${q._id}/answers`, { method: "POST", body: { content: answer } }); setAnswer(""); })}>Answer</Button>
              </Stack>
            ) : <Typography variant="body2"><RouterLink to="/login">Log in</RouterLink> to answer.</Typography>}
          </CardContent>
        )}
      </Box>
      <QuestionDialog open={editing} initial={q} onClose={() => setEditing(false)}
        onSave={(body) => run(async () => { await api(`/forum/questions/${q._id}`, { method: "PUT", body }); setEditing(false); })} />
    </Card>
  );
}

export default function ForumPage() {
  const { isLoggedIn, isAdmin } = useAuth();
  const [tab, setTab] = useState("posts");
  const [posts, setPosts] = useState([]);
  const [questions, setQuestions] = useState([]);
  const [sort, setSort] = useState("new");
  const [error, setError] = useState("");
  const [newPost, setNewPost] = useState(false);
  const [newQ, setNewQ] = useState(false);

  const load = useCallback(async () => {
    try {
      const [p, q] = await Promise.all([api("/forum/posts"), api(`/forum/questions?sort=${sort}`)]);
      setPosts(p.posts);
      setQuestions(q.questions);
    } catch (e) {
      setError(e.message);
    }
  }, [sort]);
  useEffect(() => { load(); }, [load, isLoggedIn]);

  return (
    <Container maxWidth="md" sx={{ py: 4 }}>
      <Typography variant="h4" gutterBottom>Community Forum</Typography>
      <Typography color="text.secondary" gutterBottom>Share ideas, ask questions and help each other cut plastic waste.</Typography>
      {error && <Alert severity="error" onClose={() => setError("")} sx={{ my: 2 }}>{error}</Alert>}
      {!isLoggedIn && <Alert severity="info" sx={{ my: 2 }}><RouterLink to="/login">Log in</RouterLink> to post, like, comment, ask and vote.</Alert>}
      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", borderBottom: 1, borderColor: "divider", mb: 2 }}>
        <Tabs value={tab} onChange={(e, v) => setTab(v)}>
          <Tab value="posts" label={`Posts (${posts.length})`} />
          <Tab value="questions" label={`Q&A (${questions.length})`} />
        </Tabs>
        {isLoggedIn && (tab === "posts"
          ? <Button variant="contained" onClick={() => setNewPost(true)}>New post</Button>
          : <Button variant="contained" onClick={() => setNewQ(true)}>Ask a question</Button>)}
      </Box>

      {tab === "posts" && (posts.length ? posts.map((p) => <PostCard key={p._id} post={p} loggedIn={isLoggedIn} onChanged={load} setError={setError} />)
        : <Typography color="text.secondary">No posts yet. Be the first to share something.</Typography>)}

      {tab === "questions" && (
        <>
          <ToggleButtonGroup size="small" exclusive value={sort} onChange={(e, v) => v && setSort(v)} sx={{ mb: 2 }}>
            <ToggleButton value="new">Newest</ToggleButton>
            <ToggleButton value="top">Top voted</ToggleButton>
          </ToggleButtonGroup>
          {questions.length ? questions.map((q) => <QuestionCard key={q._id} q={q} loggedIn={isLoggedIn} isAdmin={isAdmin} onChanged={load} setError={setError} />)
            : <Typography color="text.secondary">No questions yet.</Typography>}
        </>
      )}

      <PostEditorDialog open={newPost} title="Create a post" onClose={() => setNewPost(false)}
        onSave={async (html) => { try { await api("/forum/posts", { method: "POST", body: { content: html } }); setNewPost(false); load(); } catch (e) { setError(e.message); } }} />
      <QuestionDialog open={newQ} onClose={() => setNewQ(false)}
        onSave={async (body) => { try { await api("/forum/questions", { method: "POST", body }); setNewQ(false); load(); } catch (e) { setError(e.message); } }} />
    </Container>
  );
}
