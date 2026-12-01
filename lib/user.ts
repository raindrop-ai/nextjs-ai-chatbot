import { cookies } from "next/headers";

const COOKIE_NAME = "anonymous_user_id";
const ONE_YEAR_IN_SECONDS = 60 * 60 * 24 * 365;

// Raindrop creates an event only when a call has a user id. This app has no
// sign-in, so each browser gets a random id kept in a cookie. In your own app,
// use the signed-in user's id instead.
export async function getUserId(): Promise<string> {
  const cookieStore = await cookies();
  const existing = cookieStore.get(COOKIE_NAME)?.value;
  if (existing && /^anon_[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(existing)) {
    return existing;
  }

  const userId = `anon_${crypto.randomUUID()}`;
  cookieStore.set(COOKIE_NAME, userId, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: ONE_YEAR_IN_SECONDS,
  });
  return userId;
}
