import { loadEnvConfig } from "@next/env";
import { createClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";

loadEnvConfig(process.cwd());

const config = {
  url: process.env.NEXT_PUBLIC_SUPABASE_URL,
  anonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  userAEmail: process.env.RLS_TEST_USER_A_EMAIL,
  userAPassword: process.env.RLS_TEST_USER_A_PASSWORD,
  userBEmail: process.env.RLS_TEST_USER_B_EMAIL,
  userBPassword: process.env.RLS_TEST_USER_B_PASSWORD,
};
const configured = Object.values(config).every((value) => Boolean(value));
describe.skipIf(!configured)("Supabase row-level security", () => {
  it("prevents a second user from reading or changing the first user's business", async () => {
    const userA = createClient(config.url!, config.anonKey!, { auth: { persistSession: false } });
    const userB = createClient(config.url!, config.anonKey!, { auth: { persistSession: false } });

    const [signInA, signInB] = await Promise.all([
      userA.auth.signInWithPassword({ email: config.userAEmail!, password: config.userAPassword! }),
      userB.auth.signInWithPassword({ email: config.userBEmail!, password: config.userBPassword! }),
    ]);
    expect(signInA.error).toBeNull();
    expect(signInB.error).toBeNull();
    expect(signInA.data.user).not.toBeNull();
    expect(signInB.data.user).not.toBeNull();

    const { data: business, error: insertError } = await userA
      .from("businesses")
      .insert({
        owner_id: signInA.data.user!.id,
        name: `RLS isolation test ${crypto.randomUUID()}`,
        type: "test",
      })
      .select("id, name")
      .single();
    expect(insertError).toBeNull();
    expect(business).not.toBeNull();

    try {
      const { data: privateRow, error: readError } = await userB
        .from("businesses")
        .select("id")
        .eq("id", business!.id)
        .maybeSingle();
      expect(readError).toBeNull();
      expect(privateRow).toBeNull();

      const { data: changedRows, error: updateError } = await userB
        .from("businesses")
        .update({ name: "Changed by another user" })
        .eq("id", business!.id)
        .select("id");
      expect(updateError).toBeNull();
      expect(changedRows).toEqual([]);

      const { data: deletedRows, error: deleteError } = await userB
        .from("businesses")
        .delete()
        .eq("id", business!.id)
        .select("id");
      expect(deleteError).toBeNull();
      expect(deletedRows).toEqual([]);

      const { data: unchanged, error: ownerReadError } = await userA
        .from("businesses")
        .select("name")
        .eq("id", business!.id)
        .single();
      expect(ownerReadError).toBeNull();
      expect(unchanged?.name).toBe(business!.name);
    } finally {
      await userA.from("businesses").delete().eq("id", business!.id);
      await Promise.all([userA.auth.signOut(), userB.auth.signOut()]);
    }
  });
});
