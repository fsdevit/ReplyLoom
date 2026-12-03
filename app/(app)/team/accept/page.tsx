import type { Metadata } from "next";
import { AcceptTeamInvitation } from "@/components/app/accept-team-invitation";

export const metadata: Metadata = { title: "Accept team invitation", robots: { index: false, follow: false } };

export default async function AcceptTeamInvitationPage({
  searchParams,
}: {
  searchParams: Promise<{ invite?: string }>;
}) {
  const { invite } = await searchParams;
  return <AcceptTeamInvitation inviteId={invite ?? ""} />;
}
