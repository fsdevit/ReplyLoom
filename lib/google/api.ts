import "server-only";

import { z } from "zod";
import { decryptGoogleRefreshToken, refreshGoogleAccessToken } from "@/lib/google/oauth";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

const googleLocationSchema = z.object({
  name: z.string().min(1),
  title: z.string().min(1),
}).passthrough();

const googleLocationsResponseSchema = z.object({ locations: z.array(googleLocationSchema).default([]) }).passthrough();
const googleAccountsResponseSchema = z.object({
  accounts: z.array(z.object({ name: z.string().min(1), accountName: z.string().optional() }).passthrough()).default([]),
}).passthrough();
const googleReviewSchema = z.object({
  name: z.string().min(1),
  reviewId: z.string().optional(),
  reviewer: z.object({ displayName: z.string().optional() }).passthrough().optional(),
  starRating: z.enum(["ONE", "TWO", "THREE", "FOUR", "FIVE"]),
  comment: z.string().optional().default(""),
  createTime: z.string().optional(),
}).passthrough();
const googleReviewsResponseSchema = z.object({
  reviews: z.array(googleReviewSchema).default([]),
  nextPageToken: z.string().optional(),
}).passthrough();

export async function getGoogleAccessToken(businessId: string) {
  const admin = createSupabaseAdminClient();
  const { data: connection, error } = await admin.from("google_connections")
    .select("refresh_token_encrypted")
    .eq("business_id", businessId)
    .maybeSingle();
  if (error) throw error;
  if (!connection) throw new Error("Connect Google Business Profile before using this feature.");
  const refreshToken = decryptGoogleRefreshToken(connection.refresh_token_encrypted);
  const token = await refreshGoogleAccessToken(refreshToken);
  return token.access_token;
}

async function googleGet(url: string, accessToken: string) {
  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
    cache: "no-store",
  });
  if (!response.ok) throw new Error("Google could not return this information. Check the connection and try again.");
  return response.json() as Promise<unknown>;
}

export async function listGoogleBusinessLocations(accessToken: string) {
  const accountsResponse = googleAccountsResponseSchema.parse(await googleGet("https://mybusinessaccountmanagement.googleapis.com/v1/accounts", accessToken));
  const locations: { accountId: string; accountName: string; locationId: string; title: string }[] = [];
  for (const account of accountsResponse.accounts) {
    const accountPath = account.name.replace(/^\/+|\/+$/gu, "");
    const url = new URL(`https://mybusinessbusinessinformation.googleapis.com/v1/${accountPath}/locations`);
    url.searchParams.set("readMask", "name,title");
    url.searchParams.set("pageSize", "100");
    const result = googleLocationsResponseSchema.parse(await googleGet(url.toString(), accessToken));
    for (const location of result.locations) {
      locations.push({
        accountId: accountPath,
        accountName: account.accountName ?? accountPath,
        locationId: location.name.replace(/^\/+|\/+$/gu, ""),
        title: location.title,
      });
    }
  }
  return locations;
}

export async function listGoogleReviews(accessToken: string, accountId: string, locationId: string) {
  const url = new URL(`https://mybusiness.googleapis.com/v4/${accountId}/${locationId}/reviews`);
  url.searchParams.set("pageSize", "50");
  const results: z.infer<typeof googleReviewSchema>[] = [];
  let pageToken: string | undefined;
  for (let page = 0; page < 5; page += 1) {
    if (pageToken) url.searchParams.set("pageToken", pageToken);
    const data = googleReviewsResponseSchema.parse(await googleGet(url.toString(), accessToken));
    results.push(...data.reviews);
    pageToken = data.nextPageToken;
    if (!pageToken) break;
  }
  return results;
}

export async function postGoogleReviewReply(accessToken: string, reviewResourceName: string, comment: string) {
  if (!/^accounts\/\d+\/locations\/\d+\/reviews\/[^/]+$/u.test(reviewResourceName)) {
    throw new Error("This review is not linked to a valid Google review.");
  }
  const response = await fetch(`https://mybusiness.googleapis.com/v4/${reviewResourceName}/reply`, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ comment }),
    cache: "no-store",
  });
  if (!response.ok) throw new Error("Google could not post this reply. Check the connection and try again.");
}

export function googleRatingToNumber(rating: string) {
  switch (rating) {
    case "ONE": return 1;
    case "TWO": return 2;
    case "THREE": return 3;
    case "FOUR": return 4;
    case "FIVE": return 5;
    default: throw new Error("Google returned a review without a valid star rating.");
  }
}
