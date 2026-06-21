// utils/translate.js
// Uses Node's built-in fetch (available natively in Node 18+, no install needed).

export async function translateText(text, sourceLang, targetLang) {
  if (!targetLang) {
    throw new Error("targetLang is required");
  }

  if (sourceLang && sourceLang === targetLang) {
    return text;
  }

  const langPair = `${sourceLang || "auto"}|${targetLang}`;
  const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(
    text
  )}&langpair=${encodeURIComponent(langPair)}`;

  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Translation service error: ${res.status}`);
  }

  const data = await res.json();
  const translated = data?.responseData?.translatedText;

  if (!translated) {
    throw new Error("Translation service returned no result.");
  }

  return translated;
}