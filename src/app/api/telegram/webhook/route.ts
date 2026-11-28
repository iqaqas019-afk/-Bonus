import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export async function POST(req: NextRequest) {
  try {
    const update = await req.json();
    const callbackQuery = update?.callback_query;

    if (!callbackQuery) {
      return NextResponse.json({ ok: true });
    }

    const botToken = process.env.TELEGRAM_BOT_TOKEN;
    const adminChatId = String(process.env.TELEGRAM_ADMIN_CHAT_ID || "");
    const fromId = String(callbackQuery?.from?.id || "");
    const data: string = callbackQuery?.data || "";
    const chatId = callbackQuery?.message?.chat?.id;
    const messageId = callbackQuery?.message?.message_id;
    const originalText: string = callbackQuery?.message?.text || "";

    if (!botToken) {
      return NextResponse.json({ ok: true });
    }

    if (adminChatId && fromId !== adminChatId) {
      await fetch(`https://api.telegram.org/bot${botToken}/answerCallbackQuery`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          callback_query_id: callbackQuery.id,
          text: "Bu əməliyyat yalnız Super Admin üçündür.",
          show_alert: true,
        }),
      });
      return NextResponse.json({ ok: true });
    }

    const [action, merchantId] = data.split(":");
    const nextStatus = action === "approve_merchant" ? "active" : "rejected";

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const supabaseKey =
      process.env.SUPABASE_SERVICE_ROLE_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    let dbUpdated = false;
    if (merchantId) {
      const { error } = await supabase
        .from("merchants")
        .update({ status: nextStatus, is_approved: nextStatus === "active" })
        .eq("id", merchantId);

      if (!error) {
        dbUpdated = true;
      }
    }

    const statusLabel =
      nextStatus === "active" ? "✅ TƏSDİQLƏNDİ" : "❌ İMTİNA EDİLDİ";

    await fetch(`https://api.telegram.org/bot${botToken}/answerCallbackQuery`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        callback_query_id: callbackQuery.id,
        text: dbUpdated ? `Status: ${statusLabel}` : `${statusLabel} (Bazanı yoxlayın)`,
      }),
    });

    if (chatId && messageId) {
      await fetch(`https://api.telegram.org/bot${botToken}/editMessageText`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: chatId,
          message_id: messageId,
          text: `${originalText}\n\n*Nəticə:* ${statusLabel}`,
          parse_mode: "Markdown",
        }),
      });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: "Webhook xətası", details: String(err) },
      { status: 500 }
    );
  }
}
