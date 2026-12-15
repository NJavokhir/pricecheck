// Lists the photos and videos dropped into public/pitch so the /pitch deck picks them up.
// Runs automatically before `dev` and `build`.
import fs from "node:fs";
import path from "node:path";

const root = path.join(process.cwd(), "public", "pitch");
const list = (dir, re) => {
  const full = path.join(root, dir);
  fs.mkdirSync(full, { recursive: true });
  return fs
    .readdirSync(full)
    .filter((f) => re.test(f))
    .sort((a, b) => a.localeCompare(b, "en", { numeric: true }))
    .map((f) => `/pitch/${dir}/${encodeURIComponent(f)}`);
};

const media = {
  collect: list("collect", /\.(jpe?g|png|webp|avif)$/i),
  // Interview videos; photos of the interviews can sit next to them.
  videos: list("videos", /\.(mp4|webm|mov|m4v|jpe?g|png|webp|avif)$/i),
};
fs.mkdirSync("content", { recursive: true });
fs.writeFileSync(path.join("content", "pitch-media.json"), JSON.stringify(media, null, 2) + "\n");
console.log(`pitch media: ${media.collect.length} collection photos, ${media.videos.length} interview files`);
