const emailPattern = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/giu;
const phonePatterns = [
  /(?<![\p{L}\p{N}])(?:\+\d{1,3}[\s().-]?)?(?:\(?\d{2,4}\)?[\s.-])?\d{3,4}[\s.-]\d{3,4}(?![\p{L}\p{N}])/gu,
  /(?<![\p{L}\p{N}])\d{3}[-.]\d{4}(?![\p{L}\p{N}])/gu,
  /(?<![\p{L}\p{N}])\d{10,15}(?![\p{L}\p{N}])/gu,
];

export function redactPrivateContactDetails(value: string) {
  const withoutEmails = value.replace(emailPattern, "[email removed]");
  return phonePatterns.reduce((text, pattern) => text.replace(pattern, "[phone number removed]"), withoutEmails);
}

export function containsPrivateContactDetails(value: string) {
  return new RegExp(emailPattern.source, emailPattern.flags).test(value)
    || phonePatterns.some((pattern) => new RegExp(pattern.source, pattern.flags).test(value));
}
