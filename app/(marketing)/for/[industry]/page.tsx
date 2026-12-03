import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { Badge, Card } from "@/components/ui";

const industries = {
  restaurants: {
    name: "restaurants",
    description: "Prepare thoughtful Google review replies for restaurants. Thank guests for the details they shared, respond calmly to a disappointing visit, and keep every public answer in your own voice.",
    typical: [
      "Guests often mention a particular dish, the pace of service, or whether the room felt welcoming.",
      "A practical response to a service complaint acknowledges the experience without arguing about the guest’s account.",
      "Repeated comments about wait times, food temperature, or cleanliness can help a manager decide what to review with the team.",
    ],
    examples: [
      { rating: 5, review: "The soup was excellent and our server was so kind. We’ll be back.", reply: "Thank you for joining us. We’re glad you enjoyed the soup and felt well looked after. We’d love to welcome you back." },
      { rating: 3, review: "The food was good, but our meals took a long time to arrive.", reply: "Thank you for sharing this. We’re glad you enjoyed the food, and we’re sorry the wait interrupted your meal. We’ll review how service was paced that evening." },
      { rating: 1, review: "Our order arrived cold and no one checked in after we asked for help.", reply: "We’re sorry your meal and follow-up fell short. Thank you for bringing this to our attention. Please contact our team so we can learn more about your visit." },
    ],
    tips: [
      "Name a dish or part of the visit only when the reviewer mentioned it.",
      "For complaints, recognize the impact before explaining anything. Avoid debating details in public.",
      "Do not offer a free meal, discount, or refund unless an owner-approved rule explicitly allows it.",
    ],
    faqs: [
      ["Can ReplyMosaic answer reviews in different languages?", "Yes. Drafts are written in the language detected in the review when supported by the configured AI provider. Check every translation before posting."],
      ["Will it post a reply to Google for my restaurant?", "No. The current workflow prepares a draft for your review. Publishing through Google remains unavailable until official API access is approved and enabled."],
      ["Can it spot recurring service complaints?", "Insights can group feedback into topics such as service, food, and wait time so you can review patterns across the feedback you import."],
      ["Does the reply promise a refund or meal?", "It should not. The generator avoids offers unless an owner has explicitly included an authorized rule, and you approve every reply before use."],
    ],
  },
  "dental-clinics": {
    name: "dental clinics",
    description: "Write careful Google review replies for dental clinics. Keep public responses respectful and discreet, avoid confirming a patient relationship, and let your team review every draft.",
    typical: [
      "Reviews may mention appointment scheduling, the front desk, wait times, or how clearly a visit was explained.",
      "A public response should not confirm that someone received care or reveal appointment, treatment, or health details.",
      "Repeated feedback about access or communication can be reviewed internally without discussing any individual’s care online.",
    ],
    examples: [
      { rating: 5, review: "The receptionist was welcoming and the appointment started on time.", reply: "Thank you for sharing your experience. We’re glad the welcome and timing made a positive difference." },
      { rating: 3, review: "The staff were kind, but I waited longer than expected.", reply: "Thank you for letting us know. We’re glad the team treated you kindly, and we’re sorry the wait was longer than expected. We’ll review your feedback with our team." },
      { rating: 1, review: "I had trouble getting a clear answer when I called about scheduling.", reply: "We’re sorry communication felt unclear. Thank you for raising this. Please contact our office directly so we can understand your concern without discussing personal details here." },
    ],
    tips: [
      "Use neutral language such as “Thank you for sharing your feedback” rather than confirming a person received care.",
      "Never discuss diagnoses, treatment, appointment details, or insurance in a public reply.",
      "For sensitive concerns, invite a private conversation using only a contact method the clinic has approved.",
    ],
    faqs: [
      ["Can a reply confirm that someone is a patient?", "Avoid confirming any care relationship in a public response. Keep the wording general and move sensitive details to a private, approved channel."],
      ["Can ReplyMosaic give dental or medical advice?", "No. Replies should not provide medical advice, diagnose a problem, or discuss treatment. A qualified clinician handles care questions privately."],
      ["Can I use a reply in Portuguese or Spanish?", "The generator aims to respond in the reviewer’s language. A staff member should verify terminology and tone before posting."],
      ["Does ReplyMosaic publish the reply?", "No. The clinic reviews, edits, and copies each draft. Official Google publishing is gated on API approval."],
    ],
  },
  salons: {
    name: "salons",
    description: "Create personal, professional Google review replies for salons. Recognize the service a guest described, respond with care when a visit missed expectations, and keep the final wording yours.",
    typical: [
      "Guests may mention a haircut, color, appointment timing, consultation, or how comfortable they felt during a visit.",
      "A response can acknowledge disappointment without naming a stylist or making assumptions about a service not described.",
      "Feedback about scheduling and communication can point to practical improvements for the booking experience.",
    ],
    examples: [
      { rating: 5, review: "I love the cut and the stylist listened to exactly what I wanted.", reply: "Thank you for sharing this. We’re glad the consultation felt right and that you love your cut." },
      { rating: 3, review: "The color looks nice, but my appointment started 25 minutes late.", reply: "Thank you for the honest feedback. We’re glad you’re happy with the color, and we’re sorry the late start affected your visit. We’ll review our appointment flow." },
      { rating: 1, review: "I left unhappy with the result and felt rushed when I tried to explain why.", reply: "We’re sorry you left feeling unheard. Thank you for telling us. Please contact the salon directly if you’re comfortable continuing the conversation privately." },
    ],
    tips: [
      "Reflect the specific service only when the guest mentioned it; do not guess who provided it.",
      "Acknowledge concerns about consultation or timing without blaming the guest or a team member.",
      "Do not promise a complimentary service or correction unless the owner has authorized that policy.",
    ],
    faqs: [
      ["Can replies mention a stylist by name?", "Only use names provided in an owner-approved rule and appropriate for public use. The generator should not invent staff names."],
      ["How should a salon answer a dissatisfied guest?", "Acknowledge what the guest described, apologize for the experience, and invite a private conversation if an approved contact method is available."],
      ["Can I keep replies consistent across several stylists?", "A tone profile can set shared writing rules so drafts begin from a consistent voice. Each draft remains editable."],
      ["Does ReplyMosaic send the reply to Google automatically?", "No. The owner or manager checks and posts each response. Google publishing is not connected while API approval is pending."],
    ],
  },
  hotels: {
    name: "hotels",
    description: "Respond to Google reviews for hotels with care and discretion. Acknowledge the details guests share about a stay without confirming private booking information or making promises you cannot keep.",
    typical: [
      "Guests may comment on arrival, room readiness, cleanliness, noise, amenities, or how quickly a concern was handled.",
      "A public reply should recognize a problem without confirming booking details, room numbers, travel dates, or payment information.",
      "Recurring notes about check-in or maintenance can help a team decide where to look, without exposing an individual guest.",
    ],
    examples: [
      { rating: 5, review: "The room was quiet and breakfast was a lovely start to the day.", reply: "Thank you for staying with us. We’re glad you enjoyed the quiet room and breakfast, and we appreciate you taking the time to share it." },
      { rating: 3, review: "Check-in was smooth, but the room was not ready when we arrived.", reply: "Thank you for your feedback. We’re glad check-in itself was smooth, and we’re sorry the room was not ready when expected. We’ll review this with our team." },
      { rating: 1, review: "The room was not clean when we arrived and it took too long to get help.", reply: "We’re sorry the room and response did not meet expectations. Thank you for letting us know. Please contact our team directly so we can understand more about your concerns." },
    ],
    tips: [
      "Do not repeat or confirm a guest’s dates, booking, room number, or itinerary.",
      "Recognize the specific issue and avoid claiming it has been fixed unless the team confirms that.",
      "Use a private contact invitation only when the hotel supplies an approved contact method.",
    ],
    faqs: [
      ["Can ReplyMosaic include a guest’s booking details?", "No. A public reply should not repeat private details from a review or confirm a booking. Keep the answer general."],
      ["Can it respond in a traveler’s language?", "The generator aims to use the language detected in the review. Have a team member check translated wording before it is posted."],
      ["Can it identify repeated cleanliness concerns?", "Imported reviews can be grouped by topics such as cleanliness, location, and service to help you notice recurring feedback."],
      ["Can ReplyMosaic publish hotel replies?", "Not at this time. Drafts are reviewed by your team and copied manually while official Google API access is pending."],
    ],
  },
  gyms: {
    name: "gyms",
    description: "Prepare Google review replies for gyms and fitness studios. Thank members for feedback about classes, equipment, or the space, and respond constructively to concerns about the experience.",
    typical: [
      "Members may write about class times, equipment availability, facility upkeep, crowding, or how welcoming the space feels.",
      "A reply should not reveal a person’s membership status, schedule, health goals, or attendance history.",
      "Repeated comments about busy periods or equipment can guide an internal review of staffing and facility routines.",
    ],
    examples: [
      { rating: 5, review: "The morning class was fun and the instructor explained each move clearly.", reply: "Thank you for the kind words. We’re glad you enjoyed the morning class and found the instructions clear." },
      { rating: 3, review: "The gym is clean, but the weight area gets crowded after work.", reply: "Thank you for sharing this. We’re glad the space felt clean, and we understand that a crowded weight area can make a visit harder. We’ll keep your feedback in mind." },
      { rating: 1, review: "Several machines were out of order and I could not get an update from staff.", reply: "We’re sorry the equipment issues and lack of an update affected your visit. Thank you for letting us know. Please contact the gym team so we can learn more." },
    ],
    tips: [
      "Do not confirm membership details, class attendance, health information, or personal goals.",
      "Acknowledge facility concerns without promising a repair date unless it has been confirmed.",
      "Use neutral, inclusive language that welcomes different experience levels and abilities.",
    ],
    faqs: [
      ["Can a reply mention a member’s class schedule?", "No. Do not confirm attendance, membership, or other personal details in public."],
      ["Can ReplyMosaic give fitness or health advice?", "No. Keep public review replies focused on the service experience. Personal health questions need a qualified professional."],
      ["Can it help us track equipment complaints?", "Insights can group imported feedback into topics such as quality, cleanliness, and service. Check the underlying reviews before making decisions."],
      ["Will ReplyMosaic post the reply for us?", "No. A person reviews every draft and decides what to post. Google publishing awaits official API approval."],
    ],
  },
} as const;

type IndustrySlug = keyof typeof industries;
type PageProps = { params: Promise<{ industry: string }> };

function jsonLd(value: unknown) {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}

export function generateStaticParams() {
  return Object.keys(industries).map((industry) => ({ industry }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { industry } = await params;
  if (!(industry in industries)) return { title: "Industry" };
  const details = industries[industry as IndustrySlug];
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://replymosaic.online";
  return {
    title: `Google review replies for ${details.name}`,
    description: details.description,
    alternates: { canonical: `${siteUrl}/for/${industry}` },
  };
}

export default async function IndustryPage({ params }: PageProps) {
  const { industry } = await params;
  if (!(industry in industries)) notFound();
  const details = industries[industry as IndustrySlug];
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://replymosaic.online";
  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: details.faqs.map(([question, answer]) => ({
      "@type": "Question",
      name: question,
      acceptedAnswer: { "@type": "Answer", text: answer },
    })),
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(faqJsonLd) }} />
      <Badge>For {details.name}</Badge>
      <h1 className="mt-5 max-w-3xl font-display text-4xl font-semibold tracking-tight sm:text-5xl">
        Google review replies for {details.name}
      </h1>
      <p className="mt-5 max-w-3xl text-lg leading-8 text-muted">{details.description}</p>

      <section className="mt-12" aria-labelledby="reviews-title">
        <h2 className="font-display text-2xl font-semibold sm:text-3xl" id="reviews-title">What guests and customers tend to mention</h2>
        <ul className="mt-5 grid gap-4 md:grid-cols-3">
          {details.typical.map((item) => (
            <li className="rounded-card border border-border bg-background p-5 text-sm leading-7 text-muted shadow-soft" key={item}>{item}</li>
          ))}
        </ul>
      </section>

      <section className="mt-14" aria-labelledby="examples-title">
        <div className="max-w-2xl">
          <p className="text-sm font-bold uppercase tracking-[0.14em] text-primary-dark dark:text-amber-300">Illustrations, not testimonials</p>
          <h2 className="mt-2 font-display text-2xl font-semibold sm:text-3xl" id="examples-title">Example reviews and replies</h2>
        </div>
        <div className="mt-6 grid gap-5 lg:grid-cols-3">
          {details.examples.map((example) => (
            <Card className="p-5" key={example.rating}>
              <Badge className="bg-surface text-foreground">Example · {example.rating}-star review</Badge>
              <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-muted">Review</p>
              <blockquote className="mt-2 text-sm leading-6">“{example.review}”</blockquote>
              <p className="mt-5 text-xs font-semibold uppercase tracking-wide text-primary-dark dark:text-amber-300">Example reply</p>
              <p className="mt-2 text-sm leading-6">{example.reply}</p>
            </Card>
          ))}
        </div>
      </section>

      <section className="mt-14" aria-labelledby="tips-title">
        <h2 className="font-display text-2xl font-semibold sm:text-3xl" id="tips-title">Tone tips for {details.name}</h2>
        <ul className="mt-5 space-y-3">
          {details.tips.map((tip) => (
            <li className="flex gap-3 text-sm leading-7 text-muted" key={tip}>
              <span aria-hidden="true" className="mt-3 size-1.5 shrink-0 rounded-full bg-primary-dark dark:bg-amber-300" />
              <span>{tip}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-14" aria-labelledby="faq-title">
        <h2 className="font-display text-2xl font-semibold sm:text-3xl" id="faq-title">Frequently asked questions</h2>
        <div className="mt-5 divide-y divide-border rounded-card border border-border bg-background">
          {details.faqs.map(([question, answer]) => (
            <details className="p-5" key={question}>
              <summary className="cursor-pointer font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">{question}</summary>
              <p className="mt-3 text-sm leading-7 text-muted">{answer}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="mt-14 rounded-2xl bg-ink p-7 text-white sm:p-10">
        <h2 className="font-display text-2xl font-semibold sm:text-3xl">Keep every reply yours to approve</h2>
        <p className="mt-3 max-w-2xl leading-7 text-slate-300">Try one review in the public demo. Your sample is not saved or published.</p>
        <Link className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-control bg-primary px-5 font-semibold text-ink hover:bg-amber-300" href="/tools/review-reply-generator">
          Try the free reply tool <ArrowRight aria-hidden="true" className="size-4" />
        </Link>
        <Link className="mt-5 block text-sm text-slate-200 underline underline-offset-4" href={`${siteUrl}/pricing`}>Compare plans</Link>
      </section>
    </main>
  );
}
