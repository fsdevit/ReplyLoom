import "server-only";

import { franc } from "franc-min";

const languageCodes: Record<string, string> = {
  ara: "ar",
  deu: "de",
  eng: "en",
  fra: "fr",
  hin: "hi",
  ita: "it",
  jpn: "ja",
  kor: "ko",
  nld: "nl",
  por: "pt",
  rus: "ru",
  spa: "es",
  swe: "sv",
  tur: "tr",
  zho: "zh",
};

export function detectReviewLanguage(text: string) {
  const detected = franc(text.trim(), { minLength: 3 });
  return languageCodes[detected] ?? "und";
}
