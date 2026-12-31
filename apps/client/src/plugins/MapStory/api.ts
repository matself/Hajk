import { hfetch } from "../../utils/FetchWrapper";
import type { Story } from "./story";

export class ApiError extends Error {
  constructor(public status: number) {
    super(`HTTP ${status}`);
  }
}

let base = "";

export const setApiBase = (url: string) => {
  base = url.replace(/\/$/, "");
};

async function request(path: string, init?: RequestInit) {
  const response: Response = await hfetch(`${base}${path}`, {
    cache: "no-store",
    ...init,
  });
  if (!response.ok) throw new ApiError(response.status);
  return response.json();
}

const send = (method: string, body: unknown): RequestInit => ({
  method,
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

const story = (action: string, name: string) =>
  `/stories/${action}/${encodeURIComponent(name)}`;

export const login = async (password: string) => {
  const response: Response = await hfetch(
    `${base}/admin-auth/login`,
    send("POST", { password })
  );
  if (!response.ok) throw new ApiError(response.status);
};

export const listStories = (): Promise<{ name: string; map: string }[]> =>
  request("/stories/list");

export const createStory = (name: string, map: string) =>
  request("/stories/create", send("POST", { name, map }));

export const loadStory = (name: string): Promise<Story> =>
  request(story("load", name));

export const saveStory = (name: string, content: Story) =>
  request(story("save", name), send("PUT", content));

/** Where an uploaded image is served. */
export const imageUrl = (file: string) =>
  /^stories\/[\w-]+\/[\w-]+\.jpg$/.test(file) ? `${base}/Upload/${file}` : "";

export const uploadImage = async (name: string, image: Blob) =>
  (
    await request(story("image", name), {
      method: "POST",
      headers: { "Content-Type": "image/jpeg" },
      body: image,
    })
  ).file as string;

/** A saved but unpublished version of a story. */
export interface Draft {
  /** Fingerprint of the published version that the draft started from. */
  base: string;
  story: Story;
}

export const loadDraft = async (name: string): Promise<Draft | null> =>
  (await request(story("draft", name))).draft;

export const saveDraft = (name: string, draft: Draft) =>
  request(story("draft", name), send("PUT", draft));

export const deleteDraft = (name: string) =>
  request(story("draft", name), { method: "DELETE" });
