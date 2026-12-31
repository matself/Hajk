import Box from "@mui/material/Box";
import Dialog from "@mui/material/Dialog";
import IconButton from "@mui/material/IconButton";
import CloseIcon from "@mui/icons-material/Close";
import { imageUrl } from "./api";

export interface Enlarged {
  file: string;
  caption: string;
  source: string;
}

/** An image over the whole window. A click anywhere closes it. */
export default function LargeImage({
  image,
  onClose,
}: {
  image: Enlarged | null;
  onClose: () => void;
}) {
  return (
    <Dialog
      open={!!image}
      onClose={onClose}
      maxWidth={false}
      aria-label={image?.caption || "Bild"}
    >
      {image && (
        <Box component="figure" onClick={onClose} sx={{ m: 0 }}>
          <IconButton
            aria-label="Stäng"
            sx={{
              position: "absolute",
              top: 4,
              right: 4,
              bgcolor: "background.paper",
              "&:hover": { bgcolor: "background.paper" },
            }}
          >
            <CloseIcon />
          </IconButton>
          <Box
            component="img"
            src={imageUrl(image.file)}
            alt={image.caption}
            sx={{ display: "block", maxWidth: "90vw", maxHeight: "80vh" }}
          />
          {(image.caption || image.source) && (
            <Box component="figcaption" sx={{ p: 2, typography: "body1" }}>
              {image.caption}
              <Box sx={{ color: "text.secondary", typography: "body2" }}>
                {image.source}
              </Box>
            </Box>
          )}
        </Box>
      )}
    </Dialog>
  );
}
