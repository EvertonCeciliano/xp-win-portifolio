// Gera components/xp/vendor/XP.css a partir de node_modules/xp.css/dist/XP.css.
// O XP.css 0.2.6 traz seletores inválidos (ex.: "progress:not([value]):before:not([value])")
// que o parser de CSS do Next 16 recusa. Aqui eles viram o equivalente válido
// ("progress:not([value]):before"). As fontes que o CSS usa são copiadas junto.
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");
const origem = join(raiz, "node_modules/xp.css/dist");
const destino = join(raiz, "components/xp/vendor");
mkdirSync(destino, { recursive: true });

const css = readFileSync(join(origem, "XP.css"), "utf8")
  .replace(/:(before|after):not\(\[value\]\)/g, ":$1")
  .replace(/\/\*# sourceMappingURL=[^*]*\*\//, "");
writeFileSync(join(destino, "XP.css"), css);

for (const fonte of ["ms_sans_serif.woff", "ms_sans_serif.woff2", "ms_sans_serif_bold.woff", "ms_sans_serif_bold.woff2", "PerfectDOSVGA437Win.woff", "PerfectDOSVGA437Win.woff2"]) {
  copyFileSync(join(origem, fonte), join(destino, fonte));
}
console.log("XP.css corrigido em components/xp/vendor/");
