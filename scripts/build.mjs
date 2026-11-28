import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const root = path.resolve(__dirname, "..");

const read = (p) => fs.readFileSync(path.join(root, p), "utf8");

// base files
const template = read("index.template.html");
const header = read("partials/header.html");
let cards = read("partials/cards.html");
const footer = read("partials/footer.html");

// ✅ map markers -> your renamed files
const cardMap = {
  "Memory Fragment Rarity": "partials/cards/rarity.html",
  "Upgrade Level": "partials/cards/upgrade.html",
  "Agent Preset": "partials/cards/agentpreset.html",
  "Gear Stats": "partials/cards/substats.html",
  "Rating": "partials/cards/rating.html",
  "Settings": "partials/cards/settings.html",
};

// expand markers inside cards.html
for (const [name, file] of Object.entries(cardMap)) {
  const marker = `<!-- @@CARD: ${name} -->`;
  const content = read(file);

  if (!cards.includes(marker)) {
    console.warn(`⚠️ Marker not found in partials/cards.html: ${marker}`);
    continue;
  }

  cards = cards.replace(marker, content);
}

const out = template
  .replace("<!-- @@HEADER -->", header)
  .replace("<!-- @@CARDS -->", cards)
  .replace("<!-- @@FOOTER -->", footer);

fs.writeFileSync(path.join(root, "index.html"), out, "utf8");
console.log("✅ Built index.html");
