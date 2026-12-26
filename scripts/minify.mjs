import { build } from "esbuild";
import { readdir } from "node:fs/promises";
import path from "node:path";

const distFiles = await readdir("dist");
const entryPoints = distFiles
    .filter((file) => file.endsWith(".js") && !file.endsWith(".min.js"))
    .map((file) => path.join("dist", file));

const rewriteRelativeMinPlugin = {
    name: "rewrite-relative-min",
    setup(pluginBuild) {
        pluginBuild.onResolve({ filter: /^\.\/.*\.js$/ }, (args) => {
            if (args.kind === "entry-point") {
                return null;
            }
            return {
                path: args.path.replace(/\.js$/, ".min.js"),
                external: true,
            };
        });
    },
};

await build({
    entryPoints,
    outdir: "dist",
    outExtension: { ".js": ".min.js" },
    format: "esm",
    target: "es2020",
    bundle: true,
    minify: true,
    sourcemap: true,
    plugins: [rewriteRelativeMinPlugin],
});
