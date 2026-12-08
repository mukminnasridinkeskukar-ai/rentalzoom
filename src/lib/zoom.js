import { db } from "./db";

/**
 * Integrasi Zoom Server-to-Server OAuth (opsional).
 * Jika credentials belum dikonfigurasi -> kembalikan null dan gunakan mode manual.
 */
export async function zoomApiConfigured() {
  const acc = await db.zoomAccount.findFirst({ where: { status: "ACTIVE" } });
  if (!acc || !acc.apiEnabled || !acc.apiAccountId || !acc.apiClientId || !acc.apiClientSecret) return null;
  return acc;
}

async function getAccessToken(acc) {
  const creds = Buffer.from(`${acc.apiClientId}:${acc.apiClientSecret}`).toString("base64");
  const res = await fetch(
    `https://zoom.us/oauth/token?grant_type=account_credentials&account_id=${encodeURIComponent(acc.apiAccountId)}`,
    {
      method: "POST",
      headers: { Authorization: `Basic ${creds}` },
    }
  );
  if (!res.ok) throw new Error("Zoom OAuth gagal: " + res.status);
  const json = await res.json();
  return json.access_token;
}

/** Coba buat meeting via Zoom API. Mengembalikan null jika API tidak dikonfigurasi. */
export async function createZoomMeetingApi({ topic, startAt, durationMinutes, timezone = "Asia/Jakarta" }) {
  const acc = await zoomApiConfigured();
  if (!acc) return null;
  try {
    const token = await getAccessToken(acc);
    const res = await fetch(`https://api.zoom.us/v2/users/me/meetings`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        topic,
        type: 2,
        start_time: new Date(startAt).toISOString(),
        duration: durationMinutes,
        timezone,
        settings: { join_before_host: true, waiting_room: true, mute_upon_entry: true },
      }),
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) throw new Error("Zoom API error " + res.status);
    const m = await res.json();
    return {
      source: "ZOOM_API",
      meetingId: String(m.id || ""),
      passcode: m.password || m.passcode || "",
      joinUrl: m.join_url || "",
      hostInfo: acc.email,
    };
  } catch (e) {
    console.error("Zoom API fallback ke manual:", e.message);
    return null;
  }
}
