import List from "@mui/material/List";
import ListItemButton from "@mui/material/ListItemButton";
import ListItemText from "@mui/material/ListItemText";
import type { Chapter, Path } from "./chapters";

interface Props {
  chapters: Chapter[];
  selected: Path;
  onSelect: (path: Path) => void;
  parent?: Path;
}

export default function ChapterTree({
  chapters,
  selected,
  onSelect,
  parent = [],
}: Props) {
  return (
    <List dense disablePadding>
      {chapters.map((chapter, index) => {
        const path = [...parent, index];
        return (
          <li key={chapter.headerIdentifier || index}>
            <ListItemButton
              selected={path.join() === selected.join()}
              sx={{ pl: 2 * path.length }}
              onClick={() => onSelect(path)}
            >
              <ListItemText primary={chapter.header || "(utan rubrik)"} />
            </ListItemButton>
            {chapter.chapters && chapter.chapters.length > 0 && (
              <ChapterTree
                chapters={chapter.chapters}
                selected={selected}
                onSelect={onSelect}
                parent={path}
              />
            )}
          </li>
        );
      })}
    </List>
  );
}
