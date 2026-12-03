import "server-only";

import Stripe from "stripe";
import { getMissingEnvMessage, getServerEnv } from "@/lib/env";

let stripeClient: Stripe | null = null;

export function getStripeClient() {
  if (stripeClient) return stripeClient;
  const { STRIPE_SECRET_KEY } = getServerEnv();
  if (!STRIPE_SECRET_KEY) throw new Error(getMissingEnvMessage(["STRIPE_SECRET_KEY"]));
  stripeClient = new Stripe(STRIPE_SECRET_KEY);
  return stripeClient;
}
