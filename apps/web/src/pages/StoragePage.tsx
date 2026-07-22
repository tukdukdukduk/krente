import { useEffect, useMemo, useRef, useState } from "react";
import { File, FileImage, FileSpreadsheet, FileText, HardDrive, Pencil, Search, Trash2, Upload, CheckCircle2 } from "lucide-react";
import { useAuth } from "../auth/AuthProvider";
import { authorizeGoogleDrive, storedGoogleDriveAccessToken } from "../auth/authActions";
import { apiGet, apiPost } from "../lib/apiClient";
import { createGoogleDriveFolder, deleteGoogleDriveFile, getGoogleDriveFile, listGoogleDriveFolderFiles, renameGoogleDriveFile, type GoogleDriveFolderFile, uploadToGoogleDrive } from "../lib/googleDrive";

type UploadItem = { id: string; name: string; progress: number; done: boolean };

function UploadProgressPanel({ items }: { items: UploadItem[] }) {
  const [visible, setVisible] = useState(true);
  const allDone = items.length > 0 && items.every((f) => f.done);

  useEffect(() => {
    if (!allDone) { setVisible(true); return; }
    const t = setTimeout(() => setVisible(false), 2200);
    return () => clearTimeout(t);
  }, [allDone]);

  if (!visible || items.length === 0) return null;

  return (
    <div
      className="fixed bottom-5 right-5 z-50 w-72 overflow-hidden rounded-xl border border-border bg-card shadow-2xl"
      style={{ animation: allDone ? "fadeOutDown 0.4s ease 1.8s forwards" : undefined }}
    >
      <div className="flex items-center justify-between border-b border-border px-4 py-2.5">
        <span className="text-xs font-semibold text-foreground">
          {allDone ? "Upload complete" : `Uploading ${items.filter((f) => !f.done).length} file${items.filter((f) => !f.done).length === 1 ? "" : "s"}…`}
        </span>
        {allDone && <CheckCircle2 className="h-4 w-4 text-green-500" />}
      </div>
      <ul className="max-h-56 divide-y divide-border overflow-y-auto">
        {items.map((item) => (
          <li key={item.id} className="px-4 py-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="min-w-0 flex-1 truncate text-xs font-medium text-foreground">{item.name}</span>
              <span className="shrink-0 text-xs tabular-nums text-muted-foreground">{item.done ? "100%" : `${item.progress}%`}</span>
            </div>
            <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-primary transition-all duration-150"
                style={{ width: `${item.done ? 100 : item.progress}%` }}
              />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function fileIcon(mimeType: string) {
  if (mimeType.startsWith("image/")) return FileImage;
  if (mimeType.includes("spreadsheet") || mimeType.includes("excel") || mimeType === "text/csv") return FileSpreadsheet;
  if (mimeType.includes("document") || mimeType.includes("pdf") || mimeType.startsWith("text/")) return FileText;
  return File;
}

function fileSize(size?: string) {
  const bytes = Number(size);
  if (!Number.isFinite(bytes) || !bytes) return "Google file";
  return bytes < 1024 * 1024 ? `${Math.ceil(bytes / 1024)} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export function StoragePage() {
  const { token, firebaseUser } = useAuth();
  const inputRef = useRef<HTMLInputElement>(null);
  const [accessToken, setAccessToken] = useState("");
  const [folderId, setFolderId] = useState("");
  const [files, setFiles] = useState<GoogleDriveFolderFile[]>([]);
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  const [isConnecting, setIsConnecting] = useState(false);
  const [uploadItems, setUploadItems] = useState<UploadItem[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");
  const hasGoogleSignIn = firebaseUser?.providerData.some((provider) => provider.providerId === "google.com") ?? false;

  const visibleFiles = useMemo(() => files.filter((file) => file.name.toLowerCase().includes(query.trim().toLowerCase())), [files, query]);

  useEffect(() => {
    if (!token) return;
    apiGet<{ id: string } | null>("/v1/integrations/google-drive/folder", token).then((folder) => setFolderId(folder?.id ?? "")).catch(() => {});
  }, [token]);

  useEffect(() => {
    const storedAccessToken = storedGoogleDriveAccessToken();
    if (storedAccessToken) setAccessToken(storedAccessToken);
  }, []);

  useEffect(() => {
    if (!accessToken || !folderId) return;
    listGoogleDriveFolderFiles(accessToken, folderId).then(setFiles).catch(() => setError("Your Google Drive session has expired. Connect Google Drive again to continue."));
  }, [accessToken, folderId]);

  async function connect() {
    if (!token) return;
    setIsConnecting(true);
    setError("");
    try {
      const nextAccessToken = await authorizeGoogleDrive();
      setAccessToken(nextAccessToken);
      let nextFolderId = folderId;
      if (nextFolderId) {
        try { await getGoogleDriveFile(nextAccessToken, nextFolderId); } catch { nextFolderId = ""; }
      }
      if (!nextFolderId) {
        const folder = await createGoogleDriveFolder(nextAccessToken, "Centralee");
        await apiPost("/v1/integrations/google-drive/folder", { id: folder.id }, token);
        nextFolderId = folder.id;
        setFolderId(nextFolderId);
      }
      setFiles(await listGoogleDriveFolderFiles(nextAccessToken, nextFolderId));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not connect Google Drive.");
    } finally {
      setIsConnecting(false);
    }
  }

  async function upload(event: React.ChangeEvent<HTMLInputElement>) {
    const selected = Array.from(event.target.files ?? []);
    if (!accessToken || !folderId || !selected.length) return;
    // Seed progress panel with one entry per file
    const items: UploadItem[] = selected.map((f) => ({ id: crypto.randomUUID(), name: f.name, progress: 0, done: false }));
    setUploadItems(items);
    setError("");
    try {
      const uploaded = [] as GoogleDriveFolderFile[];
      for (let i = 0; i < selected.length; i++) {
        const itemId = items[i].id;
        const result = await uploadToGoogleDrive(accessToken, folderId, selected[i], (pct) => {
          setUploadItems((prev) => prev.map((it) => it.id === itemId ? { ...it, progress: pct } : it));
        });
        uploaded.push(result);
        setUploadItems((prev) => prev.map((it) => it.id === itemId ? { ...it, progress: 100, done: true } : it));
      }
      setFiles((current) => [...uploaded, ...current]);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not upload the selected files.");
    } finally {
      event.target.value = "";
    }
  }

  async function saveRename(file: GoogleDriveFolderFile) {
    const name = editingName.trim();
    if (!accessToken || !name || name === file.name) { setEditingId(null); return; }
    try {
      const renamed = await renameGoogleDriveFile(accessToken, file.id, name);
      setFiles((current) => current.map((item) => item.id === file.id ? renamed : item));
      setEditingId(null);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not rename this file."); }
  }

  async function remove(file: GoogleDriveFolderFile) {
    if (!accessToken || !window.confirm(`Remove ${file.name} from Google Drive?`)) return;
    try {
      await deleteGoogleDriveFile(accessToken, file.id);
      setFiles((current) => current.filter((item) => item.id !== file.id));
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not remove this file."); }
  }

  return <section className="space-y-6 pb-12">
    <div className="flex flex-col gap-4 border-b border-border/60 pb-6 sm:flex-row sm:items-end sm:justify-between">
      <div><div className="flex items-center gap-2 text-xs font-semibold text-primary"><HardDrive className="h-3.5 w-3.5" /> Google Drive</div><h2 className="mt-2 text-3xl font-bold tracking-tight text-foreground">Storage</h2><p className="mt-1 text-sm text-muted-foreground">Your Centralee folder, kept in your own Google Drive.</p></div>
      {hasGoogleSignIn && <div className="flex gap-2"><button type="button" onClick={() => void connect()} disabled={isConnecting} className="rounded-lg border border-border bg-card px-4 py-2.5 text-sm font-semibold text-foreground disabled:opacity-60">{isConnecting ? "Connecting…" : accessToken ? "Refresh files" : "Connect Google Drive"}</button><button type="button" onClick={() => inputRef.current?.click()} disabled={!accessToken || (uploadItems.length > 0 && !uploadItems.every((f) => f.done))} className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground disabled:opacity-60"><Upload className="h-4 w-4" />{(uploadItems.length > 0 && !uploadItems.every((f) => f.done)) ? "Uploading…" : "Upload files"}</button></div>}
    </div>
    <input ref={inputRef} type="file" multiple className="hidden" onChange={upload} />
    {error && <p className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">{error}</p>}
    {accessToken && <div className="flex items-center gap-3 border-b border-border pb-4"><div className="relative max-w-md flex-1"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search this folder" className="w-full pl-9 pr-3 py-2 text-sm" /></div><span className="text-xs text-muted-foreground">{visibleFiles.length} file{visibleFiles.length === 1 ? "" : "s"}</span></div>}
    {!hasGoogleSignIn ? <div className="grid min-h-72 place-items-center border border-dashed border-border bg-card p-8 text-center"><div><HardDrive className="mx-auto h-8 w-8 text-primary" /><h3 className="mt-4 text-lg font-bold">Storage needs Google sign-in</h3><p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">Sign in with Google to activate your Centralee Drive folder. Email-only accounts cannot use Storage.</p></div></div> : !accessToken ? <div className="grid min-h-72 place-items-center border border-dashed border-border bg-card p-8 text-center"><div><HardDrive className="mx-auto h-8 w-8 text-primary" /><h3 className="mt-4 text-lg font-bold">Connect your Centralee folder</h3><p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">Your first connection activates the Centralee folder in Google Drive.</p></div></div> : <div className="overflow-hidden rounded-xl border border-border bg-card"><div className="divide-y divide-border">{visibleFiles.map((file) => { const Icon = fileIcon(file.mimeType); return <div key={file.id} className="flex items-center gap-3 px-4 py-3"><Icon className="h-5 w-5 shrink-0 text-primary" /><div className="min-w-0 flex-1">{editingId === file.id ? <input autoFocus value={editingName} onChange={(event) => setEditingName(event.target.value)} onBlur={() => void saveRename(file)} onKeyDown={(event) => { if (event.key === "Enter") void saveRename(file); if (event.key === "Escape") setEditingId(null); }} className="w-full text-sm font-semibold" /> : <button type="button" onClick={() => window.open(file.webViewLink, "_blank", "noopener,noreferrer")} className="block max-w-full truncate text-left text-sm font-semibold hover:text-primary">{file.name}</button>}<p className="mt-0.5 text-xs text-muted-foreground">{fileSize(file.size)}{file.modifiedTime ? ` · Updated ${new Date(file.modifiedTime).toLocaleDateString()}` : ""}</p></div><a href={file.webViewLink} target="_blank" rel="noreferrer" className="hidden rounded-md px-2 py-1.5 text-xs font-semibold text-primary hover:bg-primary/10 sm:block">Open</a><button type="button" onClick={() => { setEditingId(file.id); setEditingName(file.name); }} aria-label={`Rename ${file.name}`} className="rounded-md p-2 text-muted-foreground hover:bg-muted hover:text-foreground"><Pencil className="h-4 w-4" /></button><button type="button" onClick={() => void remove(file)} aria-label={`Remove ${file.name}`} className="rounded-md p-2 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"><Trash2 className="h-4 w-4" /></button></div>; })}</div>{!visibleFiles.length && <div className="grid min-h-56 place-items-center p-8 text-center"><div><FileText className="mx-auto h-8 w-8 text-muted-foreground" /><p className="mt-3 text-sm font-semibold">{query ? "No files match your search" : "This folder is empty"}</p><p className="mt-1 text-sm text-muted-foreground">{query ? "Try a different name." : "Upload images, PDFs, documents, spreadsheets, or any file you need for client work."}</p></div></div>}</div>}
    <UploadProgressPanel items={uploadItems} />
  </section>;
}
