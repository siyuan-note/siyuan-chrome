const assert = require("node:assert/strict");
const {test} = require("node:test");
const {createContentDOM} = require("./helpers/content-dom");

const url = "https://huggingface.co/blog/author/article";
const fixture = '<article><p>For each row $i$ of $\\mathbf{W}$, normalize the vector as follows.</p>' +
    '<p><span class="katex-display"><span class="katex"><span class="katex-mathml">' +
    '<math display="block"><mrow><mi>x</mi></mrow>\\hat{x} = x / 2</math></span>' +
    '<span class="katex-html" aria-hidden="true">duplicate</span></span></span></p>' +
    '<p>Check $\\mathbf{W}<em>2 = W</em>{i}$ and keep <code>$x$</code> unchanged.</p></article>';

for (const part of [false, true]) {
    test("Hugging Face formulas survive " + (part ? "selection" : "article") + " clipping", async t => {
        const {window, document, messages} = createContentDOM(t, fixture, {url});
        if (part) {
            const range = document.createRange();
            range.selectNodeContents(document.querySelector("article"));
            window.getSelection().addRange(range);
            await window.clipSelection({func: "copy", tabId: 1});
        } else {
            await window.clipArticle(1);
        }
        const result = document.createElement("div");
        result.innerHTML = messages.find(message => message.func === "upload-copy").data.dom;
        assert.deepEqual([...result.querySelectorAll("[data-formula]")].map(node => node.dataset.formula),
            ["i", "\\mathbf{W}", "\\hat{x} = x / 2", "\\mathbf{W}_2 = W_{i}"]);
        assert.equal(result.querySelector(".katex-display").textContent, "\\hat{x} = x / 2");
        assert.equal(result.querySelector("code").textContent, "$x$");
        assert.ok(!result.textContent.includes("duplicate"));
        assert.equal(document.querySelector("article [data-formula]"), null);
        assert.ok(document.querySelector("article math"));
    });
}

test("only blog formulas are converted, leaving prices, code and escaped delimiters alone", t => {
    for (const page of [url, "https://example.org/blog/post", "https://huggingface.co/models"]) {
        const {window, document} = createContentDOM(t, '<p>From $10 to $20 or $1–$2, \\$test$, $$block$$.</p>' +
            '<pre>$x$</pre><p>Keep <em>emphasis</em> and <span class="katex"><span class="katex-mathml">' +
            '<math><semantics><mi>y</mi><annotation encoding="application/x-tex">y</annotation></semantics></math>' +
            '</span></span> in context.</p>', {url: page});
        const clone = document.body.cloneNode(true);
        window.siyuanNormalizeHuggingFaceMath(clone);
        assert.deepEqual([...clone.querySelectorAll("[data-formula]")].map(node => node.dataset.formula), page === url ? ["y"] : []);
        assert.equal(clone.querySelector("em").textContent, "emphasis");
    }
});
