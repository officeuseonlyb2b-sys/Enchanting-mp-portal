export const mediaRoot = "https://enchanting-mp-b2b.blr1.cdn.digitaloceanspaces.com/accommodations/";
const paths: Readonly<Record<string,string>> = Object.freeze({
  "jehan-numa-palace": "featured-accommodations/jehan-numa-palace",
  "syna-tiger-resort": "featured-accommodations/syna-tiger-resort",
  "tendu-leaf-jungle-resort-spa": "featured-accommodations/tendu-leaf",
  "pench-jungle-camp": "featured-accommodations/pench-jungle-camp",
  "kanha-jungle-lodge": "featured-accommodations/kanha-jungle-lodge",
  "tathastu-satpura": "featured-accommodations/tathastu-satpura",
  "jamtara-wilderness-camp": "luxury-accommodation/jamtara",
  "samode-safari-lodge": "luxury-accommodation/samode-safari-lodge",
  "ahilya-fort": "luxury-accommodation/ahilya-fort",
  "taj-usha-kiran-palace": "luxury-accommodation/taj-usha-kiran-palace",
  "reni-pani-jungle-lodge": "luxury-accommodation/reni-pani",
  "jehan-numa-retreat": "luxury-accommodation/jehan-numa-retreat"
});

export function hotelMedia(id: string) {
  const path = paths[id];
  if (!path || typeof path !== "string") throw new Error("Missing hotel media mapping: " + id);
  const base = mediaRoot + path;
  return { cover: base + ".webp", videoUrl: base + ".mp4" };
}
