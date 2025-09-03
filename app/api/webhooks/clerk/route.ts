import { WebhookEvent } from "@clerk/nextjs/server";
import { Webhook } from "svix";
import { db } from "@/lib/db";

export async function POST(req: Request) {
  const payload = await req.text();

  const svix_id = req.headers.get("svix-id") as string;
  const svix_timestamp = req.headers.get("svix-timestamp") as string;
  const svix_signature = req.headers.get("svix-signature") as string;

  if (!svix_id || !svix_timestamp || !svix_signature) {
    console.error("❌ Missing svix headers");
    return new Response("Missing svix headers", { status: 400 });
  }

  const wh = new Webhook(process.env.CLERK_WEBHOOK_SECRET || "");

  let evt: WebhookEvent;

  try {
    evt = wh.verify(payload, {
      "svix-id": svix_id,
      "svix-timestamp": svix_timestamp,
      "svix-signature": svix_signature,
    }) as WebhookEvent;
  } catch (err) {
    console.error("❌ Webhook verification failed:", err);
    return new Response("Invalid signature", { status: 400 });
  }

  try {
    if (evt.type === "user.created" || evt.type === "user.updated") {
      const { id, email_addresses, first_name, last_name, image_url } =
        evt.data;

      const email = email_addresses?.[0]?.email_address || "";
      const name = `${first_name ?? ""} ${last_name ?? ""}`.trim();

      console.log("🟢 Clerk Event:", {
        id,
        email,
        name,
        image_url,
      });

      const user = await db.user.upsert({
        where: { clerkUserId: id },
        update: {
          email,
          name,
          imageUrl: image_url,
        },
        create: {
          clerkUserId: id,
          email,
          name,
          imageUrl: image_url,
        },
      });

      console.log("✅ Synced to DB:", user);
    }
  } catch (err) {
    console.error("❌ Error writing to DB:", err);
    return new Response("DB error", { status: 500 });
  }

  return new Response("Webhook received", { status: 200 });
}
