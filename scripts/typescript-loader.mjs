import { readFile } from "node:fs/promises";
import { extname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { stripTypeScriptTypes } from "node:module";

export async function resolve(specifier, context, nextResolve) {
  if (specifier.startsWith("@/")) {
    const sourcePath = new URL(`../src/${specifier.slice(2)}.ts`, import.meta.url);
    return { shortCircuit: true, url: pathToFileURL(fileURLToPath(sourcePath)).href };
  }

  try {
    return await nextResolve(specifier, context);
  } catch (error) {
    if (specifier.startsWith(".") && extname(specifier) === "") {
      return nextResolve(`${specifier}.ts`, context);
    }
    throw error;
  }
}

export async function load(url, context, nextLoad) {
  if (!url.endsWith(".ts")) {
    return nextLoad(url, context);
  }

  const source = await readFile(fileURLToPath(url), "utf8");
  const outputText = stripTypeScriptTypes(source, { mode: "strip", sourceUrl: url });

  return {
    format: "module",
    shortCircuit: true,
    source: outputText,
  };
}
