import { useEffect, useState } from "react";
import Button from "@mui/material/Button";
import MenuItem from "@mui/material/MenuItem";
import TextField from "@mui/material/TextField";
import { createStory, listStories } from "./api";

interface Props {
  value: string;
  map: string;
  onChange: (name: string) => void;
  onError: (error: unknown) => void;
}

/** Chooses or creates one of the map's stories. */
export default function StoryPicker({ value, map, onChange, onError }: Props) {
  const [stories, setStories] = useState<{ name: string; map: string }[]>([]);
  const [newName, setNewName] = useState("");

  useEffect(() => {
    listStories().then(setStories, onError);
  }, [value, onError]);

  const names = stories.filter((s) => s.map === map).map((s) => s.name);
  // Names are file names, shared by all maps.
  const valid =
    /^[A-Za-z0-9_-]+$/.test(newName) &&
    !stories.some((s) => s.name === newName);

  return (
    <>
      <TextField
        select
        size="small"
        label="Berättelse"
        value={names.includes(value) ? value : ""}
        onChange={(e) => onChange(e.target.value)}
        sx={{ minWidth: 200 }}
      >
        {names.map((name) => (
          <MenuItem key={name} value={name}>
            {name}
          </MenuItem>
        ))}
      </TextField>
      <TextField
        size="small"
        label="Ny berättelse"
        value={newName}
        onChange={(e) => setNewName(e.target.value)}
        error={newName !== "" && !valid}
        helperText={
          newName !== "" && !valid ? "A-Z, 0-9, - och _, ledigt namn" : ""
        }
      />
      {newName !== "" && (
        <Button
          disabled={!valid}
          onClick={() =>
            createStory(newName, map).then(() => {
              onChange(newName);
              setNewName("");
            }, onError)
          }
        >
          Skapa
        </Button>
      )}
    </>
  );
}
