import { useState } from "react";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import { ApiError, login } from "./api";

/** For installations that use ADMIN_PASSWORD_HASH. */
export default function Login({ onDone }: { onDone: () => void }) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  return (
    <Stack
      component="form"
      spacing={2}
      sx={{ maxWidth: 320, mx: "auto", mt: 10, px: 2 }}
      onSubmit={(event) => {
        event.preventDefault();
        setError("");
        login(password).then(onDone, (e) =>
          setError(
            e instanceof ApiError && e.status === 429
              ? "För många försök, vänta en stund."
              : "Inloggningen misslyckades."
          )
        );
      }}
    >
      <TextField
        type="password"
        label="Lösenord för admin"
        autoComplete="current-password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        required
      />
      {error && <Alert severity="error">{error}</Alert>}
      <Button type="submit" variant="contained">
        Logga in
      </Button>
    </Stack>
  );
}
