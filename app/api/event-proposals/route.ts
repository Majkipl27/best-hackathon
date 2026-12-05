import { requireUser } from "@/lib/auth";
import { events } from "@/lib/contracts";
import { handle, ok, parseBody } from "@/lib/http";

/** „Zaproponuj wydarzenie”. STUB. */
export const POST = handle(async (req) => {
  await requireUser(req);
  const body = await parseBody(req, events.eventProposalBody);
  return ok(
    events.eventProposalData,
    {
      id: crypto.randomUUID(),
      text: body.text,
      category: body.category ?? null,
      canLead: body.canLead,
      status: "new",
      createdAt: new Date().toISOString(),
    },
    { status: 201 },
  );
});
