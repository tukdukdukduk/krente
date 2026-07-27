import { getIdbItem, setIdbItem } from "./idbStorage";

const OUTBOX_KEY = "centralee.mutation-outbox.v1";

export function isReplayableMutation(path: string) {
  return !path.startsWith("/v1/billing/");
}

export type MutationOutboxRecord = {
  id: string;
  method: "POST" | "PATCH" | "DELETE";
  path: string;
  body?: unknown;
  idempotencyKey: string;
  authenticated: boolean;
  createdAt: string;
  attempts: number;
};

let operation = Promise.resolve();

function notify(count: number, savedLocally = false) {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("centralee:sync-state", {
      detail: { pendingCount: count, savedLocally }
    }));
  }
}

async function readOutbox() {
  return (await getIdbItem<MutationOutboxRecord[]>(OUTBOX_KEY)) ?? [];
}

function mutateOutbox(update: (records: MutationOutboxRecord[]) => MutationOutboxRecord[], savedLocally = false) {
  let result: MutationOutboxRecord[] = [];
  const next = operation.then(async () => {
    result = update(await readOutbox());
    await setIdbItem(OUTBOX_KEY, result);
    notify(result.length, savedLocally);
  });
  operation = next.catch(() => undefined);
  return next.then(() => result);
}

export async function queueMutation(record: MutationOutboxRecord) {
  await mutateOutbox(
    (records) => records.some((item) => item.id === record.id) ? records : [...records, record],
    true
  );
}

export async function completeQueuedMutation(id: string) {
  await mutateOutbox((records) => records.filter((record) => record.id !== id));
}

export async function incrementQueuedMutation(id: string) {
  await mutateOutbox((records) => records.map((record) => record.id === id ? { ...record, attempts: record.attempts + 1 } : record));
}

export async function listQueuedMutations() {
  await operation;
  const records = await readOutbox();
  notify(records.length);
  return records;
}

export async function queuedMutationCount() {
  return (await listQueuedMutations()).length;
}
