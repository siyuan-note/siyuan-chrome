const assert = require("node:assert/strict");
const {readFileSync} = require("node:fs");
const path = require("node:path");
const {test} = require("node:test");
const {JSDOM} = require("jsdom");
const {createContentDOM} = require("./helpers/content-dom");

const source = readFileSync(path.join(__dirname, "../lib/Readability.js"), "utf8");
const wechatURL = "https://mp.weixin.qq.com/s/example";

const fraction = '<p style="text-align: center;margin: 22px 0px 24px;">' +
    '<span>智能体实际效果 =&nbsp;</span>' +
    '<span style="display: inline-block;vertical-align: middle;text-align: center;margin: 0px 3px;">' +
    '<span style="display: block;padding: 0px 8px 3px;border-bottom: 1px solid rgb(26, 26, 26);"><span>模型基座能力 ℳ</span></span>' +
    '<span style="display: block;padding: 3px 8px 0px;"><span>框架摩擦损耗 γ (γ ≥ 1)</span></span>' +
    '</span>' +
    '<span>&nbsp;× (1 + 外挂增益 α)</span></p>';
const summation = '<p style="text-align: center;margin: 22px 0px 24px;">' +
    '<span style="display: inline-block;vertical-align: middle;text-align: center;margin: 0px 3px;">' +
    '<span style="display: block;"><span>max</span></span>' +
    '<span style="display: block;font-size: 0.7em;line-height: 1.15;"><span>ℋ, P</span></span>' +
    '</span>' +
    '<span style="display: inline-block;vertical-align: middle;text-align: center;margin: 0px 4px;">' +
    '<span style="display: block;font-size: 0.68em;line-height: 1.1;"><span>N</span></span>' +
    '<span style="display: block;font-size: 1.35em;line-height: 1.05;"><span>∑</span></span>' +
    '<span style="display: block;font-size: 0.68em;line-height: 1.1;"><span>i=1</span></span>' +
    '</span>' +
    '<span>V</span><sub><span>i</span></sub></p>';
const fixture = '<!doctype html><meta charset="utf-8"><title>WeChat formula</title>' +
    '<div id="js_content">' +
    '<p><span style="font-size: 15px">This ordinary paragraph establishes enough body text for Readability extraction and contains no formula layout.</span></p>' +
    fraction + summation +
    '<p><span style="font-size: 15px">Another ordinary paragraph confirms that the surrounding article content survives alongside both formulas.</span></p>' +
    '</div>';

function createParser(t, html = fixture, url = wechatURL) {
    const dom = new JSDOM(html, {url, runScripts: "outside-only"});
    t.after(() => dom.window.close());
    dom.window.eval(source);
    const clone = dom.window.document.cloneNode(true);
    return {window: dom.window, document: dom.window.document, clone,
        parser: new dom.window.Readability(clone, {keepClasses: true})};
}

test("WeChat CSS formulas are converted to inline formulas before styles are removed", t => {
    const {parser, document} = createParser(t);
    const article = parser.parse();
    assert.ok(article?.content);
    const result = document.createElement("div");
    result.innerHTML = article.content;
    const formulas = [...result.querySelectorAll("[data-formula]")].map(node => node.getAttribute("data-formula"));
    assert.equal(formulas.length, 2);
    assert.match(formulas[0], /\\frac\{\\text\{模型基座能力\} \\mathcal\{M\}\}\{\\text\{框架摩擦损耗\} \\gamma/);
    assert.match(formulas[0], /\\times/);
    assert.match(formulas[1], /\\max_\{\\mathcal\{H\}, P\}/);
    assert.match(formulas[1], /\\sum_\{i=1\}\^\{N\}/);
    assert.match(result.textContent, /This ordinary paragraph/);
    assert.match(result.textContent, /Another ordinary paragraph/);
});

test("WeChat formula normalization is idempotent and does not consume ordinary text", t => {
    const {parser, clone} = createParser(t);
    parser._normalizeWeixinHeadings();
    const once = clone.documentElement.outerHTML;
    parser._normalizeWeixinHeadings();
    assert.equal(clone.documentElement.outerHTML, once);
    assert.equal(clone.querySelectorAll("[data-formula]").length, 2);
    assert.match(clone.documentElement.textContent, /智能体实际效果/);
});

test("formula conversion is limited to WeChat articles", t => {
    for (const url of ["https://example.com/article", "https://mp.weixin.qq.com.example.com/s/example"]) {
        const {parser, document} = createParser(t, fixture, url);
        const article = parser.parse();
        const result = document.createElement("div");
        result.innerHTML = article.content;
        assert.equal(result.querySelector("[data-formula]"), null, url);
        assert.match(result.textContent, /模型基座能力 ℳ/, url);
    }
});

test("browser article clipping uploads WeChat CSS formulas as kernel math", async t => {
    const {window, document, messages} = createContentDOM(t, fixture, {url: wechatURL});
    await window.clipArticle(1);
    const upload = messages.find(message => message.func === "upload-copy");
    assert.ok(upload);
    const result = document.createElement("div");
    result.innerHTML = upload.data.dom;
    const formulas = [...result.querySelectorAll("[data-formula]")].map(node => node.getAttribute("data-formula"));
    assert.equal(formulas.length, 2);
    assert.match(formulas[0], /\\frac/);
    assert.match(formulas[1], /\\sum_\{i=1\}\^\{N\}/);
});

test("ordinary stacked text, mixed content and code are preserved", t => {
    const stack = '<span style="display:inline-block"><span style="display:block">author</span>' +
        '<span style="display:block">date</span></span>';
    const {parser, clone} = createParser(t, '<div id="js_content"><p>' + stack + '</p>' +
        fraction.replace("模型基座能力", "prefix" + stack) +
        fraction.replace("模型基座能力", "<code>x</code>") +
        fraction.replace("><span style=\"display: block;padding: 0px", ">extra<span style=\"display: block;padding: 0px") +
        '</div>');
    const content = clone.querySelector("#js_content");
    const original = content.innerHTML;
    parser._normalizeWeixinFormulas(content);
    assert.equal(content.innerHTML, original);
});
