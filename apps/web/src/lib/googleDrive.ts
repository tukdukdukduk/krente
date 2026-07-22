export type GoogleDriveFile = {
  id: string;
  name: string;
  mimeType: string;
  webViewLink: string;
  size?: string;
};

export type GoogleDriveFileRecord = GoogleDriveFile & {
  uploadedAt: string;
  projectId?: string;
  kind: "general" | "projects_root" | "project_folder" | "deliverable";
};

export type GoogleDriveImportFile = GoogleDriveFile & { modifiedTime?: string };
export type GoogleDriveFolderFile = GoogleDriveFile & { modifiedTime?: string };

export type ImportedLead = {
  title: string;
  contactName?: string;
  email?: string;
  phone?: string;
  value: number;
  notes?: string;
  leadStatus: "new" | "contacted" | "qualified" | "proposal_sent" | "closed" | "lost";
};

export async function driveResponse<T>(response: Response, fallback: string) {
  if (response.ok) return response.json() as Promise<T>;
  const body = await response.json().catch(() => null) as { error?: { message?: string } } | null;
  throw new Error(body?.error?.message ?? fallback);
}

export async function getGoogleDriveFile(accessToken: string, fileId: string) {
  const response = await fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?fields=id,name,mimeType,webViewLink,size,trashed`,
    { headers: { authorization: `Bearer ${accessToken}` } }
  );
  return driveResponse<GoogleDriveFile & { trashed?: boolean }>(
    response,
    "Could not find this item in Google Drive."
  );
}

export async function listGoogleDriveFolderFiles(accessToken: string, folderId: string) {
  const response = await fetch(
    `https://www.googleapis.com/drive/v3/files?${new URLSearchParams({ q: `'${folderId.replaceAll("'", "\\'")}' in parents and trashed = false`, orderBy: "modifiedTime desc", pageSize: "100", fields: "files(id,name,mimeType,webViewLink,size,modifiedTime)" })}`,
    { headers: { authorization: `Bearer ${accessToken}` } }
  );
  return driveResponse<{ files: GoogleDriveFolderFile[] }>(response, "Could not load your Centralee files.").then(({ files }) => files);
}

export async function renameGoogleDriveFile(accessToken: string, fileId: string, name: string) {
  const response = await fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?fields=id,name,mimeType,webViewLink,size,modifiedTime`,
    { method: "PATCH", headers: { authorization: `Bearer ${accessToken}`, "content-type": "application/json" }, body: JSON.stringify({ name }) }
  );
  return driveResponse<GoogleDriveFolderFile>(response, "Could not rename this file.");
}

export async function deleteGoogleDriveFile(accessToken: string, fileId: string) {
  const response = await fetch(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}`, { method: "DELETE", headers: { authorization: `Bearer ${accessToken}` } });
  if (!response.ok) throw new Error("Could not remove this file.");
}

export async function findGoogleDriveImportFiles(accessToken: string, search = "") {
  const query = [
    "trashed = false",
    "(mimeType = 'application/vnd.google-apps.spreadsheet' or mimeType = 'application/vnd.google-apps.document' or mimeType = 'text/csv')",
    ...(search.trim() ? [`name contains '${search.trim().replaceAll("'", "\\'")}'`] : [])
  ].join(" and ");
  const response = await fetch(
    `https://www.googleapis.com/drive/v3/files?${new URLSearchParams({ q: query, orderBy: "modifiedTime desc", pageSize: "100", fields: "files(id,name,mimeType,webViewLink,size,modifiedTime)" })}`,
    { headers: { authorization: `Bearer ${accessToken}` } }
  );
  return driveResponse<{ files: GoogleDriveImportFile[] }>(response, "Could not load Google Drive files.").then(({ files }) => files);
}

export async function readGoogleDriveImportFile(accessToken: string, file: GoogleDriveImportFile) {
  const isSheet = file.mimeType === "application/vnd.google-apps.spreadsheet";
  const isDoc = file.mimeType === "application/vnd.google-apps.document";
  const url = isSheet
    ? `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(file.id)}/export?mimeType=text/csv`
    : isDoc
      ? `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(file.id)}/export?mimeType=text/plain`
      : `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(file.id)}?alt=media`;
  const response = await fetch(url, { headers: { authorization: `Bearer ${accessToken}` } });
  if (!response.ok) throw new Error("Could not read this Google Drive file.");
  return response.text();
}

function csvRows(text: string) {
  const rows: string[][] = [];
  const delimiter = text.split(/\r?\n/, 1)[0]?.includes("\t") ? "\t" : ",";
  let row: string[] = [], value = "", quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    if (char === '"' && quoted && text[i + 1] === '"') { value += char; i += 1; }
    else if (char === '"') quoted = !quoted;
    else if (char === delimiter && !quoted) { row.push(value.trim()); value = ""; }
    else if ((char === "\n" || char === "\r") && !quoted) {
      if (char === "\r" && text[i + 1] === "\n") i += 1;
      row.push(value.trim());
      if (row.some(Boolean)) rows.push(row);
      row = []; value = "";
    } else value += char;
  }
  row.push(value.trim());
  if (row.some(Boolean)) rows.push(row);
  return rows;
}

const headerAliases: Record<keyof Omit<ImportedLead, "value" | "leadStatus"> | "value" | "leadStatus", string[]> = {
  title: ["title", "lead", "opportunity", "company", "company name", "business"],
  contactName: ["contact", "contact name", "name", "full name", "client name"],
  email: ["email", "email address", "e-mail"],
  phone: ["phone", "phone number", "mobile", "mobile number", "telephone"],
  value: ["value", "deal value", "amount", "budget", "estimated value", "revenue"],
  notes: ["notes", "note", "details", "description", "comments"],
  leadStatus: ["status", "lead status", "stage"]
};

function cell(row: string[], headers: string[], name: keyof typeof headerAliases) {
  const index = headers.findIndex((header) => headerAliases[name].includes(header));
  return index < 0 ? "" : row[index] ?? "";
}

export function importLeadsFromText(text: string): ImportedLead[] {
  const rows = csvRows(text);
  if (rows.length < 2) return [];
  const headers = rows[0].map((header) => header.toLowerCase().replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim());
  const statuses: Record<string, ImportedLead["leadStatus"]> = { contacted: "contacted", qualified: "qualified", proposal: "proposal_sent", closed: "closed", won: "closed", lost: "lost" };
  const status = (value: string): ImportedLead["leadStatus"] => statuses[value.toLowerCase()] ?? "new";
  return rows.slice(1).map((row) => {
    const contactName = cell(row, headers, "contactName");
    const email = cell(row, headers, "email");
    const title = cell(row, headers, "title") || contactName || email;
    const value = Number(cell(row, headers, "value").replace(/[^0-9.]/g, "")) || 0;
    return { title, ...(contactName ? { contactName } : {}), ...(email ? { email } : {}), ...(cell(row, headers, "phone") ? { phone: cell(row, headers, "phone") } : {}), value, ...(cell(row, headers, "notes") ? { notes: cell(row, headers, "notes") } : {}), leadStatus: status(cell(row, headers, "leadStatus")) };
  }).filter((lead) => Boolean(lead.title));
}

export async function createGoogleDriveFolder(accessToken: string, name: string, parentId?: string) {
  const response = await fetch(
    "https://www.googleapis.com/drive/v3/files?fields=id,name,mimeType,webViewLink",
    {
      method: "POST",
      headers: {
        authorization: `Bearer ${accessToken}`,
        "content-type": "application/json"
      },
      body: JSON.stringify({
        name,
        mimeType: "application/vnd.google-apps.folder",
        ...(parentId ? { parents: [parentId] } : {})
      })
    }
  );
  const folder = await driveResponse<GoogleDriveFile>(
    response,
    `Could not create the ${name} folder in Google Drive.`
  );
  return {
    ...folder,
    webViewLink: folder.webViewLink || `https://drive.google.com/drive/folders/${folder.id}`
  };
}

export async function makeGoogleDriveFilePublic(accessToken: string, fileId: string) {
  const response = await fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}/permissions?supportsAllDrives=true`,
    {
      method: "POST",
      headers: {
        authorization: `Bearer ${accessToken}`,
        "content-type": "application/json"
      },
      body: JSON.stringify({
        type: "anyone",
        role: "reader",
        allowFileDiscovery: false
      })
    }
  );
  await driveResponse<{ id: string }>(
    response,
    "Could not make this Google Drive item available to people with the link."
  );
}

export async function uploadToGoogleDrive(
  accessToken: string,
  folderId: string,
  file: File,
  onProgress?: (percent: number) => void
): Promise<GoogleDriveFolderFile> {
  const boundary = `centralee_${crypto.randomUUID()}`;
  const body = new Blob([
    `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify({
      name: file.name,
      parents: [folderId]
    })}\r\n--${boundary}\r\nContent-Type: ${file.type || "application/octet-stream"}\r\n\r\n`,
    file,
    `\r\n--${boundary}--`
  ]);

  return new Promise<GoogleDriveFolderFile>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(
      "POST",
      "https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,mimeType,webViewLink,size,modifiedTime"
    );
    xhr.setRequestHeader("Authorization", `Bearer ${accessToken}`);
    xhr.setRequestHeader("Content-Type", `multipart/related; boundary=${boundary}`);

    if (onProgress) {
      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable) {
          onProgress(Math.round((event.loaded / event.total) * 100));
        }
      };
    }

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        let data: GoogleDriveFile;
        try {
          data = JSON.parse(xhr.responseText) as GoogleDriveFile;
        } catch {
          reject(new Error("Could not upload the file to Google Drive."));
          return;
        }
        resolve({
          ...data,
          webViewLink: data.webViewLink || `https://drive.google.com/open?id=${data.id}`
        });
      } else {
        let message = "Could not upload the file to Google Drive.";
        try {
          const err = JSON.parse(xhr.responseText) as { error?: { message?: string } };
          if (err?.error?.message) message = err.error.message;
        } catch { /* ignore */ }
        reject(new Error(message));
      }
    };

    xhr.onerror = () => reject(new Error("Could not upload the file to Google Drive."));
    xhr.onabort = () => reject(new Error("Upload was cancelled."));
    xhr.send(body);
  });
}
