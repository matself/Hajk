import { useEffect, useState } from "react";
import Button from "@mui/material/Button";
import MenuItem from "@mui/material/MenuItem";
import TextField from "@mui/material/TextField";
import { createDocument, listDocuments, listFolders, listMaps } from "./api";

export interface DocumentRef {
  folder: string;
  name: string;
}

interface Props {
  value: DocumentRef;
  onChange: (value: DocumentRef) => void;
  onError: (error: unknown) => void;
}

export default function DocumentPicker({ value, onChange, onError }: Props) {
  const [folders, setFolders] = useState<string[]>([]);
  const [maps, setMaps] = useState<string[]>([]);
  const [names, setNames] = useState<string[]>([]);
  const [newName, setNewName] = useState("");
  const [map, setMap] = useState("");
  const { folder, name } = value;

  useEffect(() => {
    listFolders().then(setFolders, onError);
    listMaps().then(setMaps, onError);
  }, [onError]);

  useEffect(() => {
    listDocuments(folder).then(setNames, onError);
  }, [folder, name, onError]);

  const select = (
    label: string,
    current: string,
    options: string[],
    onPick: (v: string) => void,
    emptyLabel?: string
  ) => (
    <TextField
      select
      size="small"
      label={label}
      value={options.includes(current) ? current : ""}
      onChange={(e) => onPick(e.target.value)}
      sx={{ minWidth: 160 }}
    >
      {emptyLabel && <MenuItem value="">{emptyLabel}</MenuItem>}
      {options.map((option) => (
        <MenuItem key={option} value={option}>
          {option}
        </MenuItem>
      ))}
    </TextField>
  );

  const validName = /^[A-Za-z0-9_]+$/.test(newName) && !names.includes(newName);

  return (
    <>
      {folders.length > 0 &&
        select(
          "Mapp",
          folder,
          folders,
          (f) => onChange({ folder: f, name: "" }),
          "(ingen mapp)"
        )}
      {select("Dokument", name, names, (n) => onChange({ folder, name: n }))}
      <TextField
        size="small"
        label="Nytt dokument"
        value={newName}
        onChange={(e) => setNewName(e.target.value)}
        error={newName !== "" && !validName}
        helperText={
          newName !== "" && !validName ? "A-Z, 0-9, _ och ledigt namn" : ""
        }
      />
      {newName !== "" && select("Karta", map, maps, setMap)}
      {newName !== "" && (
        <Button
          disabled={!validName || !map}
          onClick={() =>
            createDocument(folder, newName, map).then(() => {
              onChange({ folder, name: newName });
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
