import type { HajkDocument } from "./chapters";

export class ApiError extends Error {
  constructor(public status: number) {
    super(`HTTP ${status}`);
  }
}

let base: Promise<string> | undefined;

// Same setting as the map client. The admin session cookie is only sent when the
// editor and the API share an origin, so fall back to a relative path.
const apiBase = () =>
  (base ??= fetch("appConfig.json")
    .then((r) => r.json())
    .then((c) => (c.mapserviceBase || "/api/v2").replace(/\/$/, ""))
    .catch(() => "/api/v2"));

async function request(path: string, init?: RequestInit) {
  const response = await fetch(`${await apiBase()}${path}`, init);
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

export const listMaps = async (): Promise<string[]> =>
  (await request("/mapconfig/list")).json();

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
