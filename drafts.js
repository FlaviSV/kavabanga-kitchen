import { z } from "zod";
import { id, valid } from "./common.js";
import { attachment } from "./production.js";

const field = z.string().max(1500);
const entry = z.string().max(120);
const fields = z.object(
  Object.fromEntries(
    [
      "customer",
      "contact",
      "socialNetwork",
      "socialHandle",
      "channel",
      "due",
      "time",
      "location",
      "address",
      "recipient",
      "note",
      "private",
      "paymentAmount",
      "paymentDate",
      "reason",
    ].map((key) => [key, field.optional()]),
  ),
);
const body = z.object({
  fields,
  lines: z
    .array(
      z.object({
        key: z.uuid(),
        line: id.optional(),
        kind: z.enum(["Торт", "Продукт"]),
        title: entry,
        item: entry,
        kg: entry,
        qty: entry,
        design: field,
        photos: z.array(z.uuid()).max(30),
        unit_weight: entry,
      }),
    )
    .min(1)
    .max(100),
  source: id.optional(),
  sourceRevision: id.optional(),
  guest: id.optional(),
  mode: z.enum(["legacy", "pending", "transfer", "cash", "cashPaid", "barter"]),
  delivery: z.boolean(),
  skipGuest: z.boolean(),
  createGuest: z.boolean().optional(),
  guestBirth: z.union([z.literal(""), z.iso.date()]).optional(),
  manualPrice: z.boolean().optional(),
  price: entry,
  manual: entry.nullable(),
});

export async function readDraft(q, owner, draft) {
  const [record] = await q(
    "select id,revision,data from order_drafts where id=$1 and owner=$2",
    z.uuid().parse(draft),
    owner,
  );
  valid(record, "Черновик не найден");
  return record;
}

export async function removeDraft(q, owner, draft) {
  await q(
    "delete from order_draft_photos where draft=$1 and owner=$2",
    draft,
    owner,
  );
  await q("delete from order_drafts where id=$1 and owner=$2", draft, owner);
}

export async function draftCommand(q, owner, action, input) {
  if (action === "orderDraft") return readDraft(q, owner, input.id);
  const draft = z.uuid().parse(input.id);
  if (action === "deleteOrderDraft") {
    const revision = id.parse(input.revision);
    const record = await readDraft(q, owner, draft);
    valid(
      record.revision === revision,
      "Черновик изменён в другом окне. Обновите список.",
    );
    await removeDraft(q, owner, draft);
    return { ok: true };
  }
  if (action === "orderDraftPhoto") {
    const token = z.uuid().parse(input.token);
    const photo = attachment(input.data);
    valid(
      photo.mime?.startsWith("image/") && photo.data.length <= 8 * 1024 * 1024,
      "Фото должно быть JPEG или PNG до 8 МБ",
    );
    await q(
      `delete from order_draft_photos p where p.created_at < now()-interval '1 day'
      and not exists(select 1 from order_drafts d where d.id=p.draft and d.owner=p.owner)`,
    );
    await q(
      "insert into order_draft_photos(draft,owner,token,mime,data) values($1,$2,$3,$4,$5) on conflict do nothing",
      draft,
      owner,
      token,
      photo.mime,
      photo.data,
    );
    return { ok: true };
  }
  const rev = z.number().int().nonnegative().parse(input.revision);
  const data = body.parse(input.data);
  const photos = data.lines.flatMap((line) => line.photos);
  valid(new Set(photos).size === photos.length, "Фото повторяется в черновике");
  const tokens = JSON.stringify(photos);
  if (photos.length) {
    const [available] = await q(
      "select count(*)::int as n from order_draft_photos where draft=$1 and owner=$2 and token in (select value::uuid from jsonb_array_elements_text($3::jsonb))",
      draft,
      owner,
      tokens,
    );
    valid(available.n === photos.length, "Не все фото загрузились");
  }
  const args = [draft, owner, JSON.stringify(data)];
  const [saved] = rev
    ? await q(
        "update order_drafts set revision=revision+1,updated_at=now(),data=$3 where id=$1 and owner=$2 and revision=$4 returning id,revision",
        ...args,
        rev,
      )
    : await q(
        "insert into order_drafts(id,owner,data) values($1,$2,$3) on conflict do nothing returning id,revision",
        ...args,
      );
  valid(saved, "Черновик изменён в другом окне. Откройте свежую версию.");
  await q(
    "delete from order_draft_photos where draft=$1 and owner=$2 and token not in (select value::uuid from jsonb_array_elements_text($3::jsonb))",
    draft,
    owner,
    tokens,
  );
  return saved;
}
