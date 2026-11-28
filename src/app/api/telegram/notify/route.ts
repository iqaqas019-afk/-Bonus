import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { merchantId, merchantName, ownerName, phone, city, cashbackRate } = body;

    const botToken = process.env.TELEGRAM_BOT_TOKEN;
    const adminChatId = process.env.TELEGRAM_ADMIN_CHAT_ID;

    if (!botToken || !adminChatId) {
      return NextResponse.json(
        { error: "Telegram mühit dəyişənləri tapılmadı" },
        { status: 500 }
      );
    }

    const messageText = [
      "🆕 *Yeni Sahibkar / Mağaza Müraciəti*",
      "",
      `🏪 *Mağaza:* ${merchantName || "Qeyd edilməyib"}`,
      `👤 *Sahibkar:* ${ownerName || "Qeyd edilməyib"}`,
      `📞 *Telefon:* ${phone || "Qeyd edilməyib"}`,
      `📍 *Şəhər:* ${city || "Bakı"}`,
      `💸 *Kəsbək:* ${cashbackRate ?? 5}%`,
      `🆔 *ID:* \`${merchantId}\``,
    ].join("\n");

    const telegramRes = await fetch(
      `https://api.telegram.org/bot${botToken}/sendMessage`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: adminChatId,
          text: messageText,
          parse_mode: "Markdown",
          reply_markup: {
            inline_keyboard: [
              [
                {
                  text: "✅ Təsdiqlə",
                  callback_data: `approve_merchant:${merchantId}`,
                },
                {
                  text: "❌ İmtina et",
                  callback_data: `reject_merchant:${merchantId}`,
                },
              ],
            ],
          },
        }),
      }
    );

    const data = await telegramRes.json();

    if (!data.ok) {
      return NextResponse.json(
        { error: "Telegram göndəriş xətası", details: data },
        { status: 502 }
      );
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: "Server xətası", details: String(err) },
      { status: 500 }
    );
  }
}
