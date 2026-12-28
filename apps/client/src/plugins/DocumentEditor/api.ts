import { hfetch } from "../../utils/FetchWrapper";
import type { HajkDocument } from "./chapters";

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
  const response: Response = await hfetch(`${base}${path}`, init);
  if (!response.ok) throw new ApiError(response.status);
  return response;
}

const json = (body: unknown): RequestInit => ({
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

const docPath = (folder: string, name: string) =>
  [folder, name].filter(Boolean).map(encodeURIComponent).join("/");

export const login = (password: string) =>
  request("/admin-auth/login", json({ password }));

export const listDocuments = async (folder: string): Promise<string[]> =>
  (
    await request(
      `/informative/list${folder ? `/${encodeURIComponent(folder)}` : ""}`
    )
  ).json();

export const listFolders = async (): Promise<string[]> =>
  (await request("/informative/folderlist")).json();

export const loadDocument = async (
  folder: string,
  name: string
): Promise<HajkDocument> =>
  (
    await request(`/informative/load/${docPath(folder, name)}`, {
      cache: "no-store",
    })
  ).json();

export const saveDocument = (folder: string, name: string, doc: HajkDocument) =>
  request(`/informative/save/${docPath(folder, name)}`, {
    ...json(doc),
    method: "PUT",
  });

export const createDocument = (
  folderName: string,
  documentName: string,
  mapName: string
) =>
  // The create endpoint expects JSON sent as plain text.
  request("/informative/create", {
    method: "POST",
    headers: { "Content-Type": "text/plain" },
    body: JSON.stringify({ documentName, mapName, folderName }),
  });

/** A saved but unpublished version of a document. */
export interface Draft {
  /** Fingerprint of the published version that the draft started from. */
  base: string;
  document: HajkDocument;
}

export const loadDraft = async (
  folder: string,
  name: string
): Promise<Draft | null> =>
  (
    await (
      await request(`/informative/draft/${docPath(folder, name)}`, {
        cache: "no-store",
      })
    ).json()
  ).draft;

export const saveDraft = (folder: string, name: string, draft: Draft) =>
  request(`/informative/draft/${docPath(folder, name)}`, {
    ...json(draft),
    method: "PUT",
  });

export const deleteDraft = (folder: string, name: string) =>
  request(`/informative/draft/${docPath(folder, name)}`, { method: "DELETE" });
