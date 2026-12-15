// Rich text editor from malith's CreatePostForm: bold, italic, link, undo/redo and image upload.
import React, { useEffect, useRef, useState } from "react";
import { Box, IconButton, Tooltip, LinearProgress, Typography } from "@mui/material";
import FormatBoldIcon from "@mui/icons-material/FormatBold";
import FormatItalicIcon from "@mui/icons-material/FormatItalic";
import LinkIcon from "@mui/icons-material/Link";
import UndoIcon from "@mui/icons-material/Undo";
import RedoIcon from "@mui/icons-material/Redo";
import ImageIcon from "@mui/icons-material/Image";
import { uploadFile } from "../../utils/api";

export default function RichEditor({ initialHtml = "", onChange, placeholder = "Share something with the community..." }) {
  const ref = useRef(null);
  const fileRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (ref.current) ref.current.innerHTML = initialHtml;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const emit = () => onChange?.(ref.current?.innerHTML || "");
  const cmd = (c, v = null) => {
    ref.current?.focus();
    document.execCommand(c, false, v);
    emit();
  };
  const addLink = () => {
    const url = window.prompt("Link address (https://...)");
    if (url && /^https?:\/\//i.test(url)) cmd("createLink", url);
  };
  const onFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploading(true);
    setError("");
    try {
      const { url } = await uploadFile(file);
      ref.current?.focus();
      document.execCommand("insertHTML", false, `<img src="${url}" alt="" style="max-width:100%;border-radius:6px" />`);
      emit();
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  };

  return (
    <Box sx={{ border: "1px solid #ccc", borderRadius: 1 }}>
      <Box sx={{ display: "flex", gap: 0.5, borderBottom: "1px solid #eee", p: 0.5 }}>
        <Tooltip title="Bold"><IconButton size="small" onClick={() => cmd("bold")}><FormatBoldIcon /></IconButton></Tooltip>
        <Tooltip title="Italic"><IconButton size="small" onClick={() => cmd("italic")}><FormatItalicIcon /></IconButton></Tooltip>
        <Tooltip title="Link"><IconButton size="small" onClick={addLink}><LinkIcon /></IconButton></Tooltip>
        <Tooltip title="Undo"><IconButton size="small" onClick={() => cmd("undo")}><UndoIcon /></IconButton></Tooltip>
        <Tooltip title="Redo"><IconButton size="small" onClick={() => cmd("redo")}><RedoIcon /></IconButton></Tooltip>
        <Tooltip title="Add image"><IconButton size="small" onClick={() => fileRef.current?.click()}><ImageIcon /></IconButton></Tooltip>
        <input ref={fileRef} type="file" accept="image/*" hidden onChange={onFile} data-testid="editor-file" />
      </Box>
      {uploading && <LinearProgress />}
      <Box
        ref={ref}
        contentEditable
        suppressContentEditableWarning
        onInput={emit}
        data-placeholder={placeholder}
        aria-label="Post content"
        role="textbox"
        sx={{ minHeight: 120, p: 1.5, outline: "none", "&:empty:before": { content: "attr(data-placeholder)", color: "#999" } }}
      />
      {error && <Typography color="error" variant="body2" sx={{ p: 1 }}>{error}</Typography>}
    </Box>
  );
}
