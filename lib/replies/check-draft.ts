export type DraftCheck = {
  id: "length" | "contact-details" | "offers" | "medical-advice" | "legal-claims";
  status: "clear" | "review";
  label: string;
  detail: string;
};

const offerPattern = /\b(?:refund|refunds|discount|discounts|free|complimentary|guarantee|guaranteed|waive|waived)\b/iu;
const medicalPattern = /\b(?:diagnos(?:e|is|ed|ing)|prescrib(?:e|es|ed|ing)|medication|medical advice|treatment plan)\b/iu;
const legalPattern = /\b(?:we are liable|we were negligent|our negligence|we accept legal responsibility|we accept liability)\b/iu;
const emailPattern = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/iu;
const phonePattern = /(?:\+?\d[\d\s().-]{5,}\d)/gu;

function containsPhoneNumber(value: string) {
  const candidates = value.match(phonePattern) ?? [];
  return candidates.some((candidate) => {
    if (/^\d{4}[-/]\d{1,2}[-/]\d{1,2}$/u.test(candidate.trim())) return false;
    return candidate.replace(/\D/gu, "").length >= 8;
  });
}

export function getDraftWordCount(value: string) {
  return value.trim().match(/[\p{L}\p{N}]+(?:[’'-][\p{L}\p{N}]+)*/gu)?.length ?? 0;
}

export function checkReplyDraft(value: string): DraftCheck[] {
  const wordCount = getDraftWordCount(value);
  const hasContactDetails = emailPattern.test(value) || containsPhoneNumber(value);
  const checks: DraftCheck[] = [
    {
      id: "length",
      status: wordCount > 0 && wordCount <= 60 ? "clear" : "review",
      label: "Reply length",
      detail: wordCount === 0
        ? "Add a reply to check its length. Short, clear replies are easier to review."
        : wordCount <= 60
          ? `${wordCount} words. This is within the suggested 60-word limit.`
          : `${wordCount} words. Consider shortening the reply to 60 words or fewer.`,
    },
    {
      id: "contact-details",
      status: hasContactDetails ? "review" : "clear",
      label: "Email or phone number",
      detail: hasContactDetails
        ? "An email address or phone number may be included. Remove private contact details before posting publicly."
        : "No obvious email address or phone number was detected. Check for other private details yourself.",
    },
    {
      id: "offers",
      status: offerPattern.test(value) ? "review" : "clear",
      label: "Offers and guarantees",
      detail: offerPattern.test(value)
        ? "This wording may include an offer or guarantee. Confirm it is accurate and approved by the business."
        : "No common refund, discount, or guarantee wording was detected. Confirm any promise is authorized.",
    },
    {
      id: "medical-advice",
      status: medicalPattern.test(value) ? "review" : "clear",
      label: "Medical or treatment advice",
      detail: medicalPattern.test(value)
        ? "This wording may discuss diagnosis, medication, or treatment. Do not give medical advice in a public reply."
        : "No common medical-advice wording was detected. A person should review sensitive health-related replies.",
    },
    {
      id: "legal-claims",
      status: legalPattern.test(value) ? "review" : "clear",
      label: "Legal responsibility",
      detail: legalPattern.test(value)
        ? "This wording may admit legal responsibility. Ask the appropriate professional to review it before posting."
        : "No common legal-admission wording was detected. Escalate legal threats or claims to the right person.",
    },
  ];

  return checks;
}
