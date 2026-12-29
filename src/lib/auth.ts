import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { headers } from "next/headers";
import { getDb, hasDatabaseConfigured } from "@/db";
import * as schema from "@/db/schema";

export function isGoogleOAuthConfigured(): boolean {
  return Boolean(
    process.env.GOOGLE_CLIENT_ID?.trim() && process.env.GOOGLE_CLIENT_SECRET?.trim()
  );
}

function createAuth() {
  const db = getDb();
  const baseURL =
    process.env.BETTER_AUTH_URL ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : undefined);

  const googleEnabled = isGoogleOAuthConfigured();

  return betterAuth({
    database: drizzleAdapter(db, {
      provider: "pg",
      schema,
    }),
    secret: process.env.BETTER_AUTH_SECRET,
    ...(baseURL ? { baseURL } : {}),
    trustedOrigins: [
      ...(baseURL ? [baseURL] : []),
      "http://localhost:3000",
      "http://127.0.0.1:3000",
      "http://127.0.0.1:3421",
      "http://127.0.0.1:3429",
      "https://agents-house.vercel.app",
      "https://*.vercel.app",
    ],
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 6,
      autoSignIn: true,
    },
    ...(googleEnabled
      ? {
          socialProviders: {
            google: {
              clientId: process.env.GOOGLE_CLIENT_ID!.trim(),
              clientSecret: process.env.GOOGLE_CLIENT_SECRET!.trim(),
              prompt: "select_account",
            },
          },
        }
      : {}),
    user: {
      additionalFields: {
        organization: {
          type: "string",
          required: false,
          defaultValue: "Minha Equipe",
        },
        role: {
          type: "string",
          required: false,
          defaultValue: "Coordenador",
        },
      },
    },
    session: {
      cookieCache: {
        enabled: true,
        maxAge: 5 * 60,
      },
    },
    plugins: [nextCookies()],
  });
}

let _auth: ReturnType<typeof createAuth> | null = null;

export function getAuth() {
  if (!_auth) {
    _auth = createAuth();
  }
  return _auth;
}

export async function getServerSession() {
  if (!hasDatabaseConfigured()) return null;
  try {
    const auth = getAuth();
    return await auth.api.getSession({
      headers: await headers(),
    });
  } catch {
    return null;
  }
}