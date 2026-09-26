// The build's script minifier, shared with its tests (tests/minify.spec.js). Whitespace
// and comments go. Names are never shortened and no syntax is rewritten for size; the
// source is ES2020, so nothing is lowered, and UTF-8 text stays as written (so the
// claims sweep still reads the built pages and scripts as a visitor meets them). What
// esbuild keeps it re-prints in its own style, with the same values: double quotes,
// short number forms (1000 → 1e3), adjacent string literals joined ('a' + 'b' → 'ab').
import { transformSync } from 'esbuild';

const OPTIONS = {
    loader: 'js',
    minifyWhitespace: true,
    minifySyntax: false,
    minifyIdentifiers: false,
    legalComments: 'none',
    charset: 'utf8',
    target: 'es2020',
};

export function minifyScript(code) {
    return transformSync(code, OPTIONS).code;
}

// A <script> runs as JavaScript when it has no type, a JavaScript MIME type, or
// type="module". Any other type (application/json, application/ld+json, …) is a data
// block, left exactly as written, as is an external script (src=).
const JS_TYPE = /^(?:|module|(?:text|application)\/(?:x-)?(?:java|ecma)script)$/i;

export function minifyInlineScripts(html) {
    return html.replace(/(<script\b([^>]*)>)([\s\S]*?)(<\/script\s*>)/gi, (block, open, attributes, body, close) => {
        const type = attributes.match(/(?:^|\s)type\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/i);
        const typeValue = type ? (type[1] ?? type[2] ?? type[3]) : '';
        if (/(?:^|\s)src\s*=/i.test(attributes) || !JS_TYPE.test(typeValue.trim())) return block;

        const code = minifyScript(body).trimEnd();
        // The HTML parser ends a script at the first "</script", inside a string or not.
        // esbuild escapes it in strings and templates (<\/script); should anything ever
        // slip through, the build stops rather than ship a block that ends early.
        if (/<\/script/i.test(code)) {
            throw new Error(`minify: an inline script would end early at "</script": ${code.slice(0, 120)}`);
        }
        return `${open}${code}${close}`;
    });
}
