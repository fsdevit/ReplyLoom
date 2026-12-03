export const faqItems = [
  {
    question: "Does ReplyMosaic post replies by itself?",
    answer: "No. ReplyMosaic drafts a response for you to review and edit. You decide whether to copy it or, once the official Google connection is approved and enabled, publish it.",
  },
  {
    question: "Which languages can it reply in?",
    answer: "The demo asks the AI provider to reply in the language used in the review. Results depend on the provider and the language. Always check the wording before using a reply.",
  },
  {
    question: "Is ReplyMosaic allowed by Google?",
    answer: "The MVP uses reviews you paste or import yourself. Google Business Profile access is not available until Google approves the required API access. We do not scrape Google pages.",
  },
  {
    question: "What happens when a customer is angry?",
    answer: "ReplyMosaic can flag urgent negative reviews and suggest a calm response. It does not resolve a complaint or contact the reviewer for you. Your team decides what to do next.",
  },
  {
    question: "Can a reply promise a refund or give medical advice?",
    answer: "The reply generator is instructed not to promise refunds or discounts or give medical advice by default. Review every draft, and only add business rules you are authorized to make.",
  },
  {
    question: "Does the AI see the review text?",
    answer: "When you request an AI draft, the review text is sent to the AI provider configured for the service so it can write a reply. See the privacy policy for more about processing and retention.",
  },
  {
    question: "Can my staff help manage reviews?",
    answer: "Team access is planned for paid plans. A business owner remains responsible for access and for reviewing every reply before it is used.",
  },
  {
    question: "What does the free plan include?",
    answer: "The free plan includes one location and up to five generated reply drafts per month. Pro adds unlimited drafts, tone training, monthly reports, and team access.",
  },
  {
    question: "Can I cancel a paid plan?",
    answer: "Paid plan cancellation and billing controls will be available through the customer billing portal once billing is connected. Contact us if you need help with an existing subscription.",
  },
];

export function faqJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqItems.map(({ question, answer }) => ({
      "@type": "Question",
      name: question,
      acceptedAnswer: { "@type": "Answer", text: answer },
    })),
  };
}
