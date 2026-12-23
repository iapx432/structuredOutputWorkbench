
/* =========================================
   Markdown Renderer

   This module provides Markdown and LaTeX rendering.

   It is responsible for:
   1. Converting Markdown into HTML using Marked.
   2. Rendering inline and block LaTeX using KaTeX.
   3. Sanitising generated HTML using DOMPurify.

   It provides a reusable rendering function for UI modules.
========================================= */

import { marked } from
    "https://cdn.jsdelivr.net/npm/marked@15.0.7/lib/marked.esm.js";

import katex from
    "https://cdn.jsdelivr.net/npm/katex@0.16.22/dist/katex.mjs";

import DOMPurify from
    "https://cdn.jsdelivr.net/npm/dompurify@3.2.6/dist/purify.es.mjs";


// Configure block-level LaTeX: $$ ... $$

marked.use({
    extensions: [
        {
            name: "mathBlock",
            level: "block",

            start(src) {
                return src.indexOf("$$");
            },

            tokenizer(src) {

                const match = src.match(
                    /^\$\$([\s\S]+?)\$\$(?:\n|$)/
                );

                if (match) {
                    return {
                        type: "mathBlock",
                        raw: match[0],
                        text: match[1].trim()
                    };
                }

            },

            renderer(token) {

                return katex.renderToString(token.text, {
                    displayMode: true,
                    throwOnError: false
                });

            }
        },

        // Configure inline LaTeX: $ ... $

        {
            name: "mathInline",
            level: "inline",

            start(src) {
                return src.indexOf("$");
            },

            tokenizer(src) {

                const match = src.match(
                    /^\$([^$\n]+?)\$/
                );

                if (match) {
                    return {
                        type: "mathInline",
                        raw: match[0],
                        text: match[1]
                    };
                }

            },

            renderer(token) {

                return katex.renderToString(token.text, {
                    displayMode: false,
                    throwOnError: false
                });

            }
        }
    ]
});


/**
 * Convert Markdown and LaTeX into sanitised HTML.
 *
 * @param {string} markdown
 * @returns {string} Sanitised HTML
 */
export function renderMarkdown(markdown) {

    const html = marked.parse(markdown ?? "");

    return DOMPurify.sanitize(html);

}
