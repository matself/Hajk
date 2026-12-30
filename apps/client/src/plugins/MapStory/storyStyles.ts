import type { SxProps, Theme } from "@mui/material/styles";

export const storyStyles = (following: boolean): SxProps<Theme> => ({
  flex: 1,
  overflow: "auto",
  px: 3,
  py: 2,
  // Room after the text, so that short chapters at the end can be scrolled up
  // to the line where the map follows them.
  containerType: "size",
  "&::after": following
    ? { content: '""', display: "block", height: "70cqh" }
    : undefined,
  // Hajk turns text selection off in places.
  userSelect: "text",
  "& .chapter-text": { outline: "none", overflowWrap: "break-word" },
  "& [contenteditable=true]": {
    minHeight: 48,
    borderLeft: "3px solid",
    borderColor: "divider",
    pl: 1,
  },
  "& [contenteditable=true]:focus": { borderColor: "primary.main" },
  "& figure": { m: 0, mb: 2 },
  "& blockquote": {
    m: 0,
    mb: 2,
    px: 2,
    py: 0.5,
    bgcolor: "action.hover",
    borderRadius: 1,
  },
  "& a": { color: "info.main", cursor: "pointer" },
  "& a[data-view]": { textDecoration: "underline dotted" },
});
