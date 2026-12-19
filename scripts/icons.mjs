import { readFile, writeFile } from "node:fs/promises";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { icons, Sparkle } from "lucide-react";

// Keep the sprite in the page so links and controls work offline, even on file://.
const root = new URL("../", import.meta.url);
const page = new URL("index.html", root);
const html = await readFile(page, "utf8");
const names = new Set(
  [...html.matchAll(/<use\s+href="#icon-(\w+)"/g)].map((m) => m[1]),
);
const symbols = [...names].map((name) => {
  if (!Object.hasOwn(icons, name)) throw new Error("Unknown icon: " + name);
  const svg = renderToStaticMarkup(
    createElement(icons[name], { size: "100%" }),
  );
  return svg
    .replace("<svg ", `<symbol id="icon-${name}" `)
    .replace("</svg>", "</symbol>");
});
const marker = /<!-- lucide-react:start -->[\s\S]*?<!-- lucide-react:end -->/;
if (!marker.test(html) || !names.size)
  throw new Error("Missing Lucide sprite or references");
const sprite = [
  "<!-- lucide-react:start -->",
  "<!-- prettier-ignore -->",
  '<svg width="0" height="0" aria-hidden="true" style="position:absolute">',
  ...symbols,
  "</svg>",
  "<!-- lucide-react:end -->",
].join("\n    ");
const cursor = renderToStaticMarkup(
  createElement(Sparkle, {
    size: 30,
    color: "#fff4ec",
    fill: "#ed2035",
    strokeWidth: 1.25,
  }),
);
const license = await readFile(
  new URL("node_modules/lucide-react/LICENSE", root),
  "utf8",
);
for (const [file, contents] of [
  ["index.html", html.replace(marker, sprite)],
  ["assets/spark.svg", cursor + "\n"],
  ["assets/lucide-license.txt", license],
]) {
  const path = new URL(file, root);
  if (process.argv.includes("--check")) {
    const saved = await readFile(path, "utf8");
    if (saved.replaceAll("\r\n", "\n") !== contents.replaceAll("\r\n", "\n")) {
      throw new Error(file + " is stale. Run npm run icons.");
    }
  } else {
    await writeFile(path, contents);
  }
}
