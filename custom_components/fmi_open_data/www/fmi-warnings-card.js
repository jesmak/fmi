/*! fmi-warnings-card 4.5.0 | MIT License */
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __decorateClass = (decorators, target, key, kind) => {
  var result = kind > 1 ? void 0 : kind ? __getOwnPropDesc(target, key) : target;
  for (var i7 = decorators.length - 1, decorator; i7 >= 0; i7--)
    if (decorator = decorators[i7])
      result = (kind ? decorator(target, key, result) : decorator(result)) || result;
  if (kind && result) __defProp(target, key, result);
  return result;
};

// node_modules/@lit/reactive-element/css-tag.js
var t = globalThis;
var e = t.ShadowRoot && (void 0 === t.ShadyCSS || t.ShadyCSS.nativeShadow) && "adoptedStyleSheets" in Document.prototype && "replace" in CSSStyleSheet.prototype;
var s = /* @__PURE__ */ Symbol();
var o = /* @__PURE__ */ new WeakMap();
var n = class {
  constructor(t5, e6, o6) {
    if (this._$cssResult$ = true, o6 !== s) throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");
    this.cssText = t5, this.t = e6;
  }
  get styleSheet() {
    let t5 = this.o;
    const s5 = this.t;
    if (e && void 0 === t5) {
      const e6 = void 0 !== s5 && 1 === s5.length;
      e6 && (t5 = o.get(s5)), void 0 === t5 && ((this.o = t5 = new CSSStyleSheet()).replaceSync(this.cssText), e6 && o.set(s5, t5));
    }
    return t5;
  }
  toString() {
    return this.cssText;
  }
};
var r = (t5) => new n("string" == typeof t5 ? t5 : t5 + "", void 0, s);
var i = (t5, ...e6) => {
  const o6 = 1 === t5.length ? t5[0] : e6.reduce((e7, s5, o7) => e7 + ((t6) => {
    if (true === t6._$cssResult$) return t6.cssText;
    if ("number" == typeof t6) return t6;
    throw Error("Value passed to 'css' function must be a 'css' function result: " + t6 + ". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.");
  })(s5) + t5[o7 + 1], t5[0]);
  return new n(o6, t5, s);
};
var S = (s5, o6) => {
  if (e) s5.adoptedStyleSheets = o6.map((t5) => t5 instanceof CSSStyleSheet ? t5 : t5.styleSheet);
  else for (const e6 of o6) {
    const o7 = document.createElement("style"), n5 = t.litNonce;
    void 0 !== n5 && o7.setAttribute("nonce", n5), o7.textContent = e6.cssText, s5.appendChild(o7);
  }
};
var c = e ? (t5) => t5 : (t5) => t5 instanceof CSSStyleSheet ? ((t6) => {
  let e6 = "";
  for (const s5 of t6.cssRules) e6 += s5.cssText;
  return r(e6);
})(t5) : t5;

// node_modules/@lit/reactive-element/reactive-element.js
var { is: i2, defineProperty: e2, getOwnPropertyDescriptor: h, getOwnPropertyNames: r2, getOwnPropertySymbols: o2, getPrototypeOf: n2 } = Object;
var a = globalThis;
var c2 = a.trustedTypes;
var l = c2 ? c2.emptyScript : "";
var p = a.reactiveElementPolyfillSupport;
var d = (t5, s5) => t5;
var u = { toAttribute(t5, s5) {
  switch (s5) {
    case Boolean:
      t5 = t5 ? l : null;
      break;
    case Object:
    case Array:
      t5 = null == t5 ? t5 : JSON.stringify(t5);
  }
  return t5;
}, fromAttribute(t5, s5) {
  let i7 = t5;
  switch (s5) {
    case Boolean:
      i7 = null !== t5;
      break;
    case Number:
      i7 = null === t5 ? null : Number(t5);
      break;
    case Object:
    case Array:
      try {
        i7 = JSON.parse(t5);
      } catch (t6) {
        i7 = null;
      }
  }
  return i7;
} };
var f = (t5, s5) => !i2(t5, s5);
var b = { attribute: true, type: String, converter: u, reflect: false, useDefault: false, hasChanged: f };
Symbol.metadata ?? (Symbol.metadata = /* @__PURE__ */ Symbol("metadata")), a.litPropertyMetadata ?? (a.litPropertyMetadata = /* @__PURE__ */ new WeakMap());
var y = class extends HTMLElement {
  static addInitializer(t5) {
    this._$Ei(), (this.l ?? (this.l = [])).push(t5);
  }
  static get observedAttributes() {
    return this.finalize(), this._$Eh && [...this._$Eh.keys()];
  }
  static createProperty(t5, s5 = b) {
    if (s5.state && (s5.attribute = false), this._$Ei(), this.prototype.hasOwnProperty(t5) && ((s5 = Object.create(s5)).wrapped = true), this.elementProperties.set(t5, s5), !s5.noAccessor) {
      const i7 = /* @__PURE__ */ Symbol(), h4 = this.getPropertyDescriptor(t5, i7, s5);
      void 0 !== h4 && e2(this.prototype, t5, h4);
    }
  }
  static getPropertyDescriptor(t5, s5, i7) {
    const { get: e6, set: r6 } = h(this.prototype, t5) ?? { get() {
      return this[s5];
    }, set(t6) {
      this[s5] = t6;
    } };
    return { get: e6, set(s6) {
      const h4 = e6?.call(this);
      r6?.call(this, s6), this.requestUpdate(t5, h4, i7);
    }, configurable: true, enumerable: true };
  }
  static getPropertyOptions(t5) {
    return this.elementProperties.get(t5) ?? b;
  }
  static _$Ei() {
    if (this.hasOwnProperty(d("elementProperties"))) return;
    const t5 = n2(this);
    t5.finalize(), void 0 !== t5.l && (this.l = [...t5.l]), this.elementProperties = new Map(t5.elementProperties);
  }
  static finalize() {
    if (this.hasOwnProperty(d("finalized"))) return;
    if (this.finalized = true, this._$Ei(), this.hasOwnProperty(d("properties"))) {
      const t6 = this.properties, s5 = [...r2(t6), ...o2(t6)];
      for (const i7 of s5) this.createProperty(i7, t6[i7]);
    }
    const t5 = this[Symbol.metadata];
    if (null !== t5) {
      const s5 = litPropertyMetadata.get(t5);
      if (void 0 !== s5) for (const [t6, i7] of s5) this.elementProperties.set(t6, i7);
    }
    this._$Eh = /* @__PURE__ */ new Map();
    for (const [t6, s5] of this.elementProperties) {
      const i7 = this._$Eu(t6, s5);
      void 0 !== i7 && this._$Eh.set(i7, t6);
    }
    this.elementStyles = this.finalizeStyles(this.styles);
  }
  static finalizeStyles(s5) {
    const i7 = [];
    if (Array.isArray(s5)) {
      const e6 = new Set(s5.flat(1 / 0).reverse());
      for (const s6 of e6) i7.unshift(c(s6));
    } else void 0 !== s5 && i7.push(c(s5));
    return i7;
  }
  static _$Eu(t5, s5) {
    const i7 = s5.attribute;
    return false === i7 ? void 0 : "string" == typeof i7 ? i7 : "string" == typeof t5 ? t5.toLowerCase() : void 0;
  }
  constructor() {
    super(), this._$Ep = void 0, this.isUpdatePending = false, this.hasUpdated = false, this._$Em = null, this._$Ev();
  }
  _$Ev() {
    this._$ES = new Promise((t5) => this.enableUpdating = t5), this._$AL = /* @__PURE__ */ new Map(), this._$E_(), this.requestUpdate(), this.constructor.l?.forEach((t5) => t5(this));
  }
  addController(t5) {
    (this._$EO ?? (this._$EO = /* @__PURE__ */ new Set())).add(t5), void 0 !== this.renderRoot && this.isConnected && t5.hostConnected?.();
  }
  removeController(t5) {
    this._$EO?.delete(t5);
  }
  _$E_() {
    const t5 = /* @__PURE__ */ new Map(), s5 = this.constructor.elementProperties;
    for (const i7 of s5.keys()) this.hasOwnProperty(i7) && (t5.set(i7, this[i7]), delete this[i7]);
    t5.size > 0 && (this._$Ep = t5);
  }
  createRenderRoot() {
    const t5 = this.shadowRoot ?? this.attachShadow(this.constructor.shadowRootOptions);
    return S(t5, this.constructor.elementStyles), t5;
  }
  connectedCallback() {
    this.renderRoot ?? (this.renderRoot = this.createRenderRoot()), this.enableUpdating(true), this._$EO?.forEach((t5) => t5.hostConnected?.());
  }
  enableUpdating(t5) {
  }
  disconnectedCallback() {
    this._$EO?.forEach((t5) => t5.hostDisconnected?.());
  }
  attributeChangedCallback(t5, s5, i7) {
    this._$AK(t5, i7);
  }
  _$ET(t5, s5) {
    const i7 = this.constructor.elementProperties.get(t5), e6 = this.constructor._$Eu(t5, i7);
    if (void 0 !== e6 && true === i7.reflect) {
      const h4 = (void 0 !== i7.converter?.toAttribute ? i7.converter : u).toAttribute(s5, i7.type);
      this._$Em = t5, null == h4 ? this.removeAttribute(e6) : this.setAttribute(e6, h4), this._$Em = null;
    }
  }
  _$AK(t5, s5) {
    const i7 = this.constructor, e6 = i7._$Eh.get(t5);
    if (void 0 !== e6 && this._$Em !== e6) {
      const t6 = i7.getPropertyOptions(e6), h4 = "function" == typeof t6.converter ? { fromAttribute: t6.converter } : void 0 !== t6.converter?.fromAttribute ? t6.converter : u;
      this._$Em = e6;
      const r6 = h4.fromAttribute(s5, t6.type);
      this[e6] = r6 ?? this._$Ej?.get(e6) ?? r6, this._$Em = null;
    }
  }
  requestUpdate(t5, s5, i7, e6 = false, h4) {
    if (void 0 !== t5) {
      const r6 = this.constructor;
      if (false === e6 && (h4 = this[t5]), i7 ?? (i7 = r6.getPropertyOptions(t5)), !((i7.hasChanged ?? f)(h4, s5) || i7.useDefault && i7.reflect && h4 === this._$Ej?.get(t5) && !this.hasAttribute(r6._$Eu(t5, i7)))) return;
      this.C(t5, s5, i7);
    }
    false === this.isUpdatePending && (this._$ES = this._$EP());
  }
  C(t5, s5, { useDefault: i7, reflect: e6, wrapped: h4 }, r6) {
    i7 && !(this._$Ej ?? (this._$Ej = /* @__PURE__ */ new Map())).has(t5) && (this._$Ej.set(t5, r6 ?? s5 ?? this[t5]), true !== h4 || void 0 !== r6) || (this._$AL.has(t5) || (this.hasUpdated || i7 || (s5 = void 0), this._$AL.set(t5, s5)), true === e6 && this._$Em !== t5 && (this._$Eq ?? (this._$Eq = /* @__PURE__ */ new Set())).add(t5));
  }
  async _$EP() {
    this.isUpdatePending = true;
    try {
      await this._$ES;
    } catch (t6) {
      Promise.reject(t6);
    }
    const t5 = this.scheduleUpdate();
    return null != t5 && await t5, !this.isUpdatePending;
  }
  scheduleUpdate() {
    return this.performUpdate();
  }
  performUpdate() {
    if (!this.isUpdatePending) return;
    if (!this.hasUpdated) {
      if (this.renderRoot ?? (this.renderRoot = this.createRenderRoot()), this._$Ep) {
        for (const [t7, s6] of this._$Ep) this[t7] = s6;
        this._$Ep = void 0;
      }
      const t6 = this.constructor.elementProperties;
      if (t6.size > 0) for (const [s6, i7] of t6) {
        const { wrapped: t7 } = i7, e6 = this[s6];
        true !== t7 || this._$AL.has(s6) || void 0 === e6 || this.C(s6, void 0, i7, e6);
      }
    }
    let t5 = false;
    const s5 = this._$AL;
    try {
      t5 = this.shouldUpdate(s5), t5 ? (this.willUpdate(s5), this._$EO?.forEach((t6) => t6.hostUpdate?.()), this.update(s5)) : this._$EM();
    } catch (s6) {
      throw t5 = false, this._$EM(), s6;
    }
    t5 && this._$AE(s5);
  }
  willUpdate(t5) {
  }
  _$AE(t5) {
    this._$EO?.forEach((t6) => t6.hostUpdated?.()), this.hasUpdated || (this.hasUpdated = true, this.firstUpdated(t5)), this.updated(t5);
  }
  _$EM() {
    this._$AL = /* @__PURE__ */ new Map(), this.isUpdatePending = false;
  }
  get updateComplete() {
    return this.getUpdateComplete();
  }
  getUpdateComplete() {
    return this._$ES;
  }
  shouldUpdate(t5) {
    return true;
  }
  update(t5) {
    this._$Eq && (this._$Eq = this._$Eq.forEach((t6) => this._$ET(t6, this[t6]))), this._$EM();
  }
  updated(t5) {
  }
  firstUpdated(t5) {
  }
};
y.elementStyles = [], y.shadowRootOptions = { mode: "open" }, y[d("elementProperties")] = /* @__PURE__ */ new Map(), y[d("finalized")] = /* @__PURE__ */ new Map(), p?.({ ReactiveElement: y }), (a.reactiveElementVersions ?? (a.reactiveElementVersions = [])).push("2.1.2");

// node_modules/lit-html/lit-html.js
var t2 = globalThis;
var i3 = (t5) => t5;
var s2 = t2.trustedTypes;
var e3 = s2 ? s2.createPolicy("lit-html", { createHTML: (t5) => t5 }) : void 0;
var h2 = "$lit$";
var o3 = `lit$${Math.random().toFixed(9).slice(2)}$`;
var n3 = "?" + o3;
var r3 = `<${n3}>`;
var l2 = document;
var c3 = () => l2.createComment("");
var a2 = (t5) => null === t5 || "object" != typeof t5 && "function" != typeof t5;
var u2 = Array.isArray;
var d2 = (t5) => u2(t5) || "function" == typeof t5?.[Symbol.iterator];
var f2 = "[ 	\n\f\r]";
var v = /<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g;
var _ = /-->/g;
var m = />/g;
var p2 = RegExp(`>|${f2}(?:([^\\s"'>=/]+)(${f2}*=${f2}*(?:[^ 	
\f\r"'\`<>=]|("|')|))|$)`, "g");
var g = /'/g;
var $ = /"/g;
var y2 = /^(?:script|style|textarea|title)$/i;
var x = (t5) => (i7, ...s5) => ({ _$litType$: t5, strings: i7, values: s5 });
var b2 = x(1);
var w = x(2);
var T = x(3);
var E = /* @__PURE__ */ Symbol.for("lit-noChange");
var A = /* @__PURE__ */ Symbol.for("lit-nothing");
var C = /* @__PURE__ */ new WeakMap();
var P = l2.createTreeWalker(l2, 129);
function V(t5, i7) {
  if (!u2(t5) || !t5.hasOwnProperty("raw")) throw Error("invalid template strings array");
  return void 0 !== e3 ? e3.createHTML(i7) : i7;
}
var N = (t5, i7) => {
  const s5 = t5.length - 1, e6 = [];
  let n5, l3 = 2 === i7 ? "<svg>" : 3 === i7 ? "<math>" : "", c5 = v;
  for (let i8 = 0; i8 < s5; i8++) {
    const s6 = t5[i8];
    let a3, u5, d3 = -1, f3 = 0;
    for (; f3 < s6.length && (c5.lastIndex = f3, u5 = c5.exec(s6), null !== u5); ) f3 = c5.lastIndex, c5 === v ? "!--" === u5[1] ? c5 = _ : void 0 !== u5[1] ? c5 = m : void 0 !== u5[2] ? (y2.test(u5[2]) && (n5 = RegExp("</" + u5[2], "g")), c5 = p2) : void 0 !== u5[3] && (c5 = p2) : c5 === p2 ? ">" === u5[0] ? (c5 = n5 ?? v, d3 = -1) : void 0 === u5[1] ? d3 = -2 : (d3 = c5.lastIndex - u5[2].length, a3 = u5[1], c5 = void 0 === u5[3] ? p2 : '"' === u5[3] ? $ : g) : c5 === $ || c5 === g ? c5 = p2 : c5 === _ || c5 === m ? c5 = v : (c5 = p2, n5 = void 0);
    const x2 = c5 === p2 && t5[i8 + 1].startsWith("/>") ? " " : "";
    l3 += c5 === v ? s6 + r3 : d3 >= 0 ? (e6.push(a3), s6.slice(0, d3) + h2 + s6.slice(d3) + o3 + x2) : s6 + o3 + (-2 === d3 ? i8 : x2);
  }
  return [V(t5, l3 + (t5[s5] || "<?>") + (2 === i7 ? "</svg>" : 3 === i7 ? "</math>" : "")), e6];
};
var S2 = class _S {
  constructor({ strings: t5, _$litType$: i7 }, e6) {
    let r6;
    this.parts = [];
    let l3 = 0, a3 = 0;
    const u5 = t5.length - 1, d3 = this.parts, [f3, v3] = N(t5, i7);
    if (this.el = _S.createElement(f3, e6), P.currentNode = this.el.content, 2 === i7 || 3 === i7) {
      const t6 = this.el.content.firstChild;
      t6.replaceWith(...t6.childNodes);
    }
    for (; null !== (r6 = P.nextNode()) && d3.length < u5; ) {
      if (1 === r6.nodeType) {
        if (r6.hasAttributes()) for (const t6 of r6.getAttributeNames()) if (t6.endsWith(h2)) {
          const i8 = v3[a3++], s5 = r6.getAttribute(t6).split(o3), e7 = /([.?@])?(.*)/.exec(i8);
          d3.push({ type: 1, index: l3, name: e7[2], strings: s5, ctor: "." === e7[1] ? I : "?" === e7[1] ? L : "@" === e7[1] ? z : H }), r6.removeAttribute(t6);
        } else t6.startsWith(o3) && (d3.push({ type: 6, index: l3 }), r6.removeAttribute(t6));
        if (y2.test(r6.tagName)) {
          const t6 = r6.textContent.split(o3), i8 = t6.length - 1;
          if (i8 > 0) {
            r6.textContent = s2 ? s2.emptyScript : "";
            for (let s5 = 0; s5 < i8; s5++) r6.append(t6[s5], c3()), P.nextNode(), d3.push({ type: 2, index: ++l3 });
            r6.append(t6[i8], c3());
          }
        }
      } else if (8 === r6.nodeType) if (r6.data === n3) d3.push({ type: 2, index: l3 });
      else {
        let t6 = -1;
        for (; -1 !== (t6 = r6.data.indexOf(o3, t6 + 1)); ) d3.push({ type: 7, index: l3 }), t6 += o3.length - 1;
      }
      l3++;
    }
  }
  static createElement(t5, i7) {
    const s5 = l2.createElement("template");
    return s5.innerHTML = t5, s5;
  }
};
function M(t5, i7, s5 = t5, e6) {
  if (i7 === E) return i7;
  let h4 = void 0 !== e6 ? s5._$Co?.[e6] : s5._$Cl;
  const o6 = a2(i7) ? void 0 : i7._$litDirective$;
  return h4?.constructor !== o6 && (h4?._$AO?.(false), void 0 === o6 ? h4 = void 0 : (h4 = new o6(t5), h4._$AT(t5, s5, e6)), void 0 !== e6 ? (s5._$Co ?? (s5._$Co = []))[e6] = h4 : s5._$Cl = h4), void 0 !== h4 && (i7 = M(t5, h4._$AS(t5, i7.values), h4, e6)), i7;
}
var R = class {
  constructor(t5, i7) {
    this._$AV = [], this._$AN = void 0, this._$AD = t5, this._$AM = i7;
  }
  get parentNode() {
    return this._$AM.parentNode;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  u(t5) {
    const { el: { content: i7 }, parts: s5 } = this._$AD, e6 = (t5?.creationScope ?? l2).importNode(i7, true);
    P.currentNode = e6;
    let h4 = P.nextNode(), o6 = 0, n5 = 0, r6 = s5[0];
    for (; void 0 !== r6; ) {
      if (o6 === r6.index) {
        let i8;
        2 === r6.type ? i8 = new k(h4, h4.nextSibling, this, t5) : 1 === r6.type ? i8 = new r6.ctor(h4, r6.name, r6.strings, this, t5) : 6 === r6.type && (i8 = new Z(h4, this, t5)), this._$AV.push(i8), r6 = s5[++n5];
      }
      o6 !== r6?.index && (h4 = P.nextNode(), o6++);
    }
    return P.currentNode = l2, e6;
  }
  p(t5) {
    let i7 = 0;
    for (const s5 of this._$AV) void 0 !== s5 && (void 0 !== s5.strings ? (s5._$AI(t5, s5, i7), i7 += s5.strings.length - 2) : s5._$AI(t5[i7])), i7++;
  }
};
var k = class _k {
  get _$AU() {
    return this._$AM?._$AU ?? this._$Cv;
  }
  constructor(t5, i7, s5, e6) {
    this.type = 2, this._$AH = A, this._$AN = void 0, this._$AA = t5, this._$AB = i7, this._$AM = s5, this.options = e6, this._$Cv = e6?.isConnected ?? true;
  }
  get parentNode() {
    let t5 = this._$AA.parentNode;
    const i7 = this._$AM;
    return void 0 !== i7 && 11 === t5?.nodeType && (t5 = i7.parentNode), t5;
  }
  get startNode() {
    return this._$AA;
  }
  get endNode() {
    return this._$AB;
  }
  _$AI(t5, i7 = this) {
    t5 = M(this, t5, i7), a2(t5) ? t5 === A || null == t5 || "" === t5 ? (this._$AH !== A && this._$AR(), this._$AH = A) : t5 !== this._$AH && t5 !== E && this._(t5) : void 0 !== t5._$litType$ ? this.$(t5) : void 0 !== t5.nodeType ? this.T(t5) : d2(t5) ? this.k(t5) : this._(t5);
  }
  O(t5) {
    return this._$AA.parentNode.insertBefore(t5, this._$AB);
  }
  T(t5) {
    this._$AH !== t5 && (this._$AR(), this._$AH = this.O(t5));
  }
  _(t5) {
    this._$AH !== A && a2(this._$AH) ? this._$AA.nextSibling.data = t5 : this.T(l2.createTextNode(t5)), this._$AH = t5;
  }
  $(t5) {
    const { values: i7, _$litType$: s5 } = t5, e6 = "number" == typeof s5 ? this._$AC(t5) : (void 0 === s5.el && (s5.el = S2.createElement(V(s5.h, s5.h[0]), this.options)), s5);
    if (this._$AH?._$AD === e6) this._$AH.p(i7);
    else {
      const t6 = new R(e6, this), s6 = t6.u(this.options);
      t6.p(i7), this.T(s6), this._$AH = t6;
    }
  }
  _$AC(t5) {
    let i7 = C.get(t5.strings);
    return void 0 === i7 && C.set(t5.strings, i7 = new S2(t5)), i7;
  }
  k(t5) {
    u2(this._$AH) || (this._$AH = [], this._$AR());
    const i7 = this._$AH;
    let s5, e6 = 0;
    for (const h4 of t5) e6 === i7.length ? i7.push(s5 = new _k(this.O(c3()), this.O(c3()), this, this.options)) : s5 = i7[e6], s5._$AI(h4), e6++;
    e6 < i7.length && (this._$AR(s5 && s5._$AB.nextSibling, e6), i7.length = e6);
  }
  _$AR(t5 = this._$AA.nextSibling, s5) {
    for (this._$AP?.(false, true, s5); t5 !== this._$AB; ) {
      const s6 = i3(t5).nextSibling;
      i3(t5).remove(), t5 = s6;
    }
  }
  setConnected(t5) {
    void 0 === this._$AM && (this._$Cv = t5, this._$AP?.(t5));
  }
};
var H = class {
  get tagName() {
    return this.element.tagName;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  constructor(t5, i7, s5, e6, h4) {
    this.type = 1, this._$AH = A, this._$AN = void 0, this.element = t5, this.name = i7, this._$AM = e6, this.options = h4, s5.length > 2 || "" !== s5[0] || "" !== s5[1] ? (this._$AH = Array(s5.length - 1).fill(new String()), this.strings = s5) : this._$AH = A;
  }
  _$AI(t5, i7 = this, s5, e6) {
    const h4 = this.strings;
    let o6 = false;
    if (void 0 === h4) t5 = M(this, t5, i7, 0), o6 = !a2(t5) || t5 !== this._$AH && t5 !== E, o6 && (this._$AH = t5);
    else {
      const e7 = t5;
      let n5, r6;
      for (t5 = h4[0], n5 = 0; n5 < h4.length - 1; n5++) r6 = M(this, e7[s5 + n5], i7, n5), r6 === E && (r6 = this._$AH[n5]), o6 || (o6 = !a2(r6) || r6 !== this._$AH[n5]), r6 === A ? t5 = A : t5 !== A && (t5 += (r6 ?? "") + h4[n5 + 1]), this._$AH[n5] = r6;
    }
    o6 && !e6 && this.j(t5);
  }
  j(t5) {
    t5 === A ? this.element.removeAttribute(this.name) : this.element.setAttribute(this.name, t5 ?? "");
  }
};
var I = class extends H {
  constructor() {
    super(...arguments), this.type = 3;
  }
  j(t5) {
    this.element[this.name] = t5 === A ? void 0 : t5;
  }
};
var L = class extends H {
  constructor() {
    super(...arguments), this.type = 4;
  }
  j(t5) {
    this.element.toggleAttribute(this.name, !!t5 && t5 !== A);
  }
};
var z = class extends H {
  constructor(t5, i7, s5, e6, h4) {
    super(t5, i7, s5, e6, h4), this.type = 5;
  }
  _$AI(t5, i7 = this) {
    if ((t5 = M(this, t5, i7, 0) ?? A) === E) return;
    const s5 = this._$AH, e6 = t5 === A && s5 !== A || t5.capture !== s5.capture || t5.once !== s5.once || t5.passive !== s5.passive, h4 = t5 !== A && (s5 === A || e6);
    e6 && this.element.removeEventListener(this.name, this, s5), h4 && this.element.addEventListener(this.name, this, t5), this._$AH = t5;
  }
  handleEvent(t5) {
    "function" == typeof this._$AH ? this._$AH.call(this.options?.host ?? this.element, t5) : this._$AH.handleEvent(t5);
  }
};
var Z = class {
  constructor(t5, i7, s5) {
    this.element = t5, this.type = 6, this._$AN = void 0, this._$AM = i7, this.options = s5;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  _$AI(t5) {
    M(this, t5);
  }
};
var j = { M: h2, P: o3, A: n3, C: 1, L: N, R, D: d2, V: M, I: k, H, N: L, U: z, B: I, F: Z };
var B = t2.litHtmlPolyfillSupport;
B?.(S2, k), (t2.litHtmlVersions ?? (t2.litHtmlVersions = [])).push("3.3.3");
var D = (t5, i7, s5) => {
  const e6 = s5?.renderBefore ?? i7;
  let h4 = e6._$litPart$;
  if (void 0 === h4) {
    const t6 = s5?.renderBefore ?? null;
    e6._$litPart$ = h4 = new k(i7.insertBefore(c3(), t6), t6, void 0, s5 ?? {});
  }
  return h4._$AI(t5), h4;
};

// node_modules/lit-element/lit-element.js
var s3 = globalThis;
var i4 = class extends y {
  constructor() {
    super(...arguments), this.renderOptions = { host: this }, this._$Do = void 0;
  }
  createRenderRoot() {
    var _a;
    const t5 = super.createRenderRoot();
    return (_a = this.renderOptions).renderBefore ?? (_a.renderBefore = t5.firstChild), t5;
  }
  update(t5) {
    const r6 = this.render();
    this.hasUpdated || (this.renderOptions.isConnected = this.isConnected), super.update(t5), this._$Do = D(r6, this.renderRoot, this.renderOptions);
  }
  connectedCallback() {
    super.connectedCallback(), this._$Do?.setConnected(true);
  }
  disconnectedCallback() {
    super.disconnectedCallback(), this._$Do?.setConnected(false);
  }
  render() {
    return E;
  }
};
i4._$litElement$ = true, i4["finalized"] = true, s3.litElementHydrateSupport?.({ LitElement: i4 });
var o4 = s3.litElementPolyfillSupport;
o4?.({ LitElement: i4 });
(s3.litElementVersions ?? (s3.litElementVersions = [])).push("4.2.2");

// node_modules/@lit/reactive-element/decorators/property.js
var o5 = { attribute: true, type: String, converter: u, reflect: false, hasChanged: f };
var r4 = (t5 = o5, e6, r6) => {
  const { kind: n5, metadata: i7 } = r6;
  let s5 = globalThis.litPropertyMetadata.get(i7);
  if (void 0 === s5 && globalThis.litPropertyMetadata.set(i7, s5 = /* @__PURE__ */ new Map()), "setter" === n5 && ((t5 = Object.create(t5)).wrapped = true), s5.set(r6.name, t5), "accessor" === n5) {
    const { name: o6 } = r6;
    return { set(r7) {
      const n6 = e6.get.call(this);
      e6.set.call(this, r7), this.requestUpdate(o6, n6, t5, true, r7);
    }, init(e7) {
      return void 0 !== e7 && this.C(o6, void 0, t5, e7), e7;
    } };
  }
  if ("setter" === n5) {
    const { name: o6 } = r6;
    return function(r7) {
      const n6 = this[o6];
      e6.call(this, r7), this.requestUpdate(o6, n6, t5, true, r7);
    };
  }
  throw Error("Unsupported decorator location: " + n5);
};
function n4(t5) {
  return (e6, o6) => "object" == typeof o6 ? r4(t5, e6, o6) : ((t6, e7, o7) => {
    const r6 = e7.hasOwnProperty(o7);
    return e7.constructor.createProperty(o7, t6), r6 ? Object.getOwnPropertyDescriptor(e7, o7) : void 0;
  })(t5, e6, o6);
}

// node_modules/@lit/reactive-element/decorators/state.js
function r5(r6) {
  return n4({ ...r6, state: true, attribute: false });
}

// node_modules/lit-html/directive.js
var t3 = { ATTRIBUTE: 1, CHILD: 2, PROPERTY: 3, BOOLEAN_ATTRIBUTE: 4, EVENT: 5, ELEMENT: 6 };
var e5 = (t5) => (...e6) => ({ _$litDirective$: t5, values: e6 });
var i5 = class {
  constructor(t5) {
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  _$AT(t5, e6, i7) {
    this._$Ct = t5, this._$AM = e6, this._$Ci = i7;
  }
  _$AS(t5, e6) {
    return this.update(t5, e6);
  }
  update(t5, e6) {
    return this.render(...e6);
  }
};

// node_modules/lit-html/directive-helpers.js
var { I: t4 } = j;
var i6 = (o6) => o6;
var s4 = () => document.createComment("");
var v2 = (o6, n5, e6) => {
  const l3 = o6._$AA.parentNode, d3 = void 0 === n5 ? o6._$AB : n5._$AA;
  if (void 0 === e6) {
    const i7 = l3.insertBefore(s4(), d3), n6 = l3.insertBefore(s4(), d3);
    e6 = new t4(i7, n6, o6, o6.options);
  } else {
    const t5 = e6._$AB.nextSibling, n6 = e6._$AM, c5 = n6 !== o6;
    if (c5) {
      let t6;
      e6._$AQ?.(o6), e6._$AM = o6, void 0 !== e6._$AP && (t6 = o6._$AU) !== n6._$AU && e6._$AP(t6);
    }
    if (t5 !== d3 || c5) {
      let o7 = e6._$AA;
      for (; o7 !== t5; ) {
        const t6 = i6(o7).nextSibling;
        i6(l3).insertBefore(o7, d3), o7 = t6;
      }
    }
  }
  return e6;
};
var u3 = (o6, t5, i7 = o6) => (o6._$AI(t5, i7), o6);
var m2 = {};
var p3 = (o6, t5 = m2) => o6._$AH = t5;
var M2 = (o6) => o6._$AH;
var h3 = (o6) => {
  o6._$AR(), o6._$AA.remove();
};

// node_modules/lit-html/directives/repeat.js
var u4 = (e6, s5, t5) => {
  const r6 = /* @__PURE__ */ new Map();
  for (let l3 = s5; l3 <= t5; l3++) r6.set(e6[l3], l3);
  return r6;
};
var c4 = e5(class extends i5 {
  constructor(e6) {
    if (super(e6), e6.type !== t3.CHILD) throw Error("repeat() can only be used in text expressions");
  }
  dt(e6, s5, t5) {
    let r6;
    void 0 === t5 ? t5 = s5 : void 0 !== s5 && (r6 = s5);
    const l3 = [], o6 = [];
    let i7 = 0;
    for (const s6 of e6) l3[i7] = r6 ? r6(s6, i7) : i7, o6[i7] = t5(s6, i7), i7++;
    return { values: o6, keys: l3 };
  }
  render(e6, s5, t5) {
    return this.dt(e6, s5, t5).values;
  }
  update(s5, [t5, r6, c5]) {
    const d3 = M2(s5), { values: p4, keys: a3 } = this.dt(t5, r6, c5);
    if (!Array.isArray(d3)) return this.ut = a3, p4;
    const h4 = this.ut ?? (this.ut = []), v3 = [];
    let m3, y3, x2 = 0, j2 = d3.length - 1, k2 = 0, w2 = p4.length - 1;
    for (; x2 <= j2 && k2 <= w2; ) if (null === d3[x2]) x2++;
    else if (null === d3[j2]) j2--;
    else if (h4[x2] === a3[k2]) v3[k2] = u3(d3[x2], p4[k2]), x2++, k2++;
    else if (h4[j2] === a3[w2]) v3[w2] = u3(d3[j2], p4[w2]), j2--, w2--;
    else if (h4[x2] === a3[w2]) v3[w2] = u3(d3[x2], p4[w2]), v2(s5, v3[w2 + 1], d3[x2]), x2++, w2--;
    else if (h4[j2] === a3[k2]) v3[k2] = u3(d3[j2], p4[k2]), v2(s5, d3[x2], d3[j2]), j2--, k2++;
    else if (void 0 === m3 && (m3 = u4(a3, k2, w2), y3 = u4(h4, x2, j2)), m3.has(h4[x2])) if (m3.has(h4[j2])) {
      const e6 = y3.get(a3[k2]), t6 = void 0 !== e6 ? d3[e6] : null;
      if (null === t6) {
        const e7 = v2(s5, d3[x2]);
        u3(e7, p4[k2]), v3[k2] = e7;
      } else v3[k2] = u3(t6, p4[k2]), v2(s5, d3[x2], t6), d3[e6] = null;
      k2++;
    } else h3(d3[j2]), j2--;
    else h3(d3[x2]), x2++;
    for (; k2 <= w2; ) {
      const e6 = v2(s5, v3[w2 + 1]);
      u3(e6, p4[k2]), v3[k2++] = e6;
    }
    for (; x2 <= j2; ) {
      const e6 = d3[x2++];
      null !== e6 && h3(e6);
    }
    return this.ut = a3, p3(s5, v3), E;
  }
});

// src/const.ts
var CARD_VERSION = "4.5.0";
var TICK_MS = 6e4;
var WRITTEN_MS = 1e4;
var TIMELINE_DAYS = 3;
var PAST_COUNT = 3;
var PAST_DAYS = 30;
var LEVELS = ["yellow", "orange", "red"];
var LEVEL_COLORS = {
  yellow: { background: "var(--fmi-warnings-yellow-color, var(--amber-color, #ffc107))", text: "#000000" },
  orange: { background: "var(--fmi-warnings-orange-color, var(--orange-color, #ff9800))", text: "#000000" },
  red: { background: "var(--fmi-warnings-red-color, var(--red-color, #f44336))", text: "#000000" }
};
var TYPE_ICONS = {
  wind: "mdi:weather-windy",
  seaWind: "mdi:weather-windy",
  thunderstorm: "mdi:weather-lightning",
  seaThunderstorm: "mdi:weather-lightning",
  rain: "mdi:weather-pouring",
  trafficWeather: "mdi:car-traction-control",
  pedestrianSafety: "mdi:walk",
  forestFireWeather: "mdi:pine-tree-fire",
  hotWeather: "mdi:thermometer-high",
  coldWeather: "mdi:snowflake-thermometer",
  uvNote: "mdi:sun-wireless",
  seaWaveHeight: "mdi:waves",
  seaWaterHeight: "mdi:waves-arrow-up",
  seaIcing: "mdi:snowflake-alert"
};
var QUIET_ICON = "mdi:check-circle-outline";
var QUIET_COLOR = "var(--success-color, #43a047)";
var FALLBACK_ICON = "mdi:alert-outline";

// src/editor-parts.ts
function helperOf(text, name, title = "") {
  const key = `editor.${name}_helper`;
  const helper = text(key);
  return helper === key ? void 0 : helper.replace("{title}", () => title);
}
function dropdown(name, values, text) {
  return {
    name,
    required: true,
    selector: { select: { mode: "dropdown", options: values.map((value) => ({ value, label: text(`editor.${name}_${value}`) })) } }
  };
}
function layoutField(layouts, text) {
  return dropdown("layout", layouts, text);
}
function listRowsField(held) {
  return held ? [] : [{ name: "list_rows", selector: { number: { min: 1, max: 20, step: 1, mode: "box" } } }];
}

// src/list-size.ts
var ROW_PX = 56;
var ROW_GAP_PX = 8;
var DEFAULT_LIST_ROWS = 4;
var REMOVED_OPTIONS = ["height_mode", "max_height", "row_step", "scroll_indicator"];
function removedOptions(config) {
  return REMOVED_OPTIONS.filter((name) => name in config);
}
function rowsHeight(rows) {
  return rows * (ROW_PX + ROW_GAP_PX) - ROW_GAP_PX;
}
function rowsOf(height) {
  return Math.max(1, Math.ceil((height + ROW_GAP_PX) / (ROW_PX + ROW_GAP_PX)));
}
function validRows(config, minRows2) {
  const rows = config.rows;
  return rows === void 0 || rows === null || Number.isInteger(rows) && rows >= minRows2;
}
function validHeight(config, minRows2) {
  const height = config.height;
  return height === void 0 || height === null || typeof height === "number" && height >= rowsHeight(minRows2);
}
function validListRows(config) {
  const rows = config.list_rows;
  return rows === void 0 || rows === null || Number.isInteger(rows) && rows >= 1;
}
function layoutRows(config) {
  return config.grid_options ? config.grid_options.rows : config.layout_options?.grid_rows;
}
function wholeRows(height) {
  return rowsHeight(rowsOf(height));
}
function listHeight(config) {
  return (config.list_rows ?? DEFAULT_LIST_ROWS) * (ROW_PX + ROW_GAP_PX);
}
function ownHeight(config) {
  if (typeof config.rows === "number") {
    return rowsHeight(config.rows);
  }
  return typeof config.height === "number" ? config.height : void 0;
}
function gridRows(config) {
  const height = ownHeight(config);
  return height === void 0 ? void 0 : rowsOf(height);
}
function heightStyle(config, layout) {
  if (layout === "grid" && typeof layoutRows(config) === "number") {
    return "height: 100%";
  }
  const height = ownHeight(config);
  return height === void 0 ? "" : `height: ${height}px`;
}
function cardSize(config, rest = 2) {
  const set = layoutRows(config);
  const held = typeof set === "number" ? rowsHeight(set) : ownHeight(config);
  return Math.ceil((held ?? wholeRows(listHeight(config) + rest * (ROW_PX + ROW_GAP_PX))) / 50);
}
function filledHeights(rest, list, most) {
  const content = rest + Math.min(list, most);
  const card = wholeRows(content - 0.01);
  return list > most ? { card, list: most + card - content } : { card };
}

// src/localize/languages/en.json
var en_default = {
  common: {
    name: "FMI warnings",
    description: "The Finnish Meteorological Institute's weather and sea warnings for a chosen place",
    invalid_configuration: "Invalid configuration. Choose a warnings sensor of the FMI Open Data integration.",
    removed_options: "These options are no longer in use, {options}. Remove them. The README's section on upgrading tells more.",
    invalid_rows: "Invalid rows. It must be a whole number of at least {min}.",
    invalid_height: "Invalid height. It must be a number of pixels, at least {min}.",
    invalid_list_rows: "Invalid list_rows. It must be a whole number of at least 1.",
    invalid_hide_scrollbar: "Invalid hide_scrollbar. It must be true or false.",
    invalid_layout: "Invalid layout. It must be full or line.",
    invalid_icon_mode: "Invalid icon_mode. It must be auto or custom.",
    invalid_icon_color: "Invalid icon_color. It must be true or false.",
    title: "Weather warnings",
    no_entity: "Select a warnings sensor in the card's settings",
    not_found: "Warnings sensor not found",
    not_warnings: "The selected sensor is not a warnings sensor",
    unavailable: "The warnings are not available right now",
    no_warnings: "No warnings",
    no_current_warnings: "No active or upcoming warnings",
    now: "now",
    period: "{start} \u2013 {end}",
    from: "from {start}",
    probability: "Probability {value}%",
    past: "Ended",
    ended: "ended {time}",
    cancelled: "cancelled, {time}",
    cancelled_untimed: "cancelled",
    close: "Close"
  },
  line: {
    more: "+{n} more"
  },
  levels: {
    yellow: "Yellow warning",
    orange: "Orange warning",
    red: "Red warning"
  },
  types: {
    wind: "Wind",
    seaWind: "Sea wind",
    thunderstorm: "Thunderstorm",
    seaThunderstorm: "Sea thunderstorm",
    rain: "Heavy rain",
    trafficWeather: "Traffic",
    pedestrianSafety: "Pedestrians",
    forestFireWeather: "Forest fire",
    hotWeather: "Heat",
    coldWeather: "Cold",
    uvNote: "UV",
    seaWaveHeight: "Waves",
    seaWaterHeight: "Sea level",
    seaIcing: "Icing"
  },
  editor: {
    entity: "Warnings sensor",
    entity_helper: "A warnings sensor of the FMI Open Data integration",
    layout: "Layout",
    layout_helper: "Full shows every warning. Line is a single row with the warning that matters most.",
    layout_full: "Full",
    layout_line: "Line",
    title: "Title",
    title_helper: "Left empty, the title shown is {title}. If a space is set as its content, the title is hidden. With no title and no icon the whole header is hidden.",
    icon_mode: "Icon",
    icon_mode_auto: "Automatic",
    icon_mode_custom: "Custom",
    icon: "Custom icon",
    icon_helper: "Left empty, no icon is shown",
    icon_color: "Colour the icon by state",
    show_timeline: "Show the timeline",
    show_timeline_helper: "Today and the next two days, a bar for each warning",
    show_past: "Show ended warnings",
    show_past_helper: "The last three warnings that ended or were cancelled in 30 days",
    list_rows: "Greatest height of the list, in rows",
    list_rows_helper: "Rows mean the rows of a sections view. A list longer than this scrolls."
  },
  sea_ice: {
    name: "FMI sea ice",
    description: "The thickness of the sea ice at one of the Finnish Meteorological Institute's stations, this winter and the earlier ones",
    invalid_configuration: "Invalid configuration. Choose an ice thickness sensor of the FMI Open Data integration.",
    invalid_show_earlier_winters: "Invalid show_earlier_winters. It must be true or false.",
    title: "Sea ice",
    no_entity: "Select an ice thickness sensor in the card's settings",
    not_found: "Ice thickness sensor not found",
    not_ice: "The selected sensor is not an ice thickness sensor",
    unavailable: "The measurements are not available right now",
    measured: "measured {date}",
    latest: "latest {ice} cm {date}",
    not_fresh: "No recent measurement",
    no_measurements: "No measurements yet",
    winters: "The thickness of the sea ice by winter",
    winter: "Winter {winter}",
    last_winter: "Last winter",
    ice: "Ice {ice} cm",
    snow: "Snow on the ice {snow} cm",
    restriction: "Restriction {restriction}",
    from: "from {date}",
    unrestricted: "No ice restrictions",
    port_in_force: "{port} {restriction}, from {date}",
    port_coming: "{port} {restriction} starts {date}",
    port_over: "{port}, restriction ended {date}",
    port_none: "{port}, no restrictions",
    port_unknown: "{port}, no information",
    port_not_found: "Port's restriction sensor not found",
    ice_chart: "FMI's ice chart",
    editor: {
      title: "Title",
      title_helper: "Left empty, the title shown is {title}. If a space is set as its content, the title is hidden.",
      icon: "Icon",
      icon_helper: "Left empty, no icon is shown",
      entity: "Ice thickness sensor",
      entity_helper: "A station's ice thickness sensor of the FMI Open Data integration",
      name: "Station's name",
      name_helper: "Left empty, the name of the sensor's device is shown",
      restriction_entity: "Port's restriction sensor",
      restriction_entity_helper: "A port's traffic restriction sensor of the Digitraffic Live integration. Left empty, no restrictions are shown.",
      show_earlier_winters: "Show earlier winters",
      show_earlier_winters_helper: "The five winters before this one, and the last winter's line until this one's first measurement"
    }
  }
};

// src/localize/languages/fi.json
var fi_default = {
  common: {
    name: "FMI-varoitukset",
    description: "Ilmatieteen laitoksen s\xE4\xE4- ja merivaroitukset valitulle paikalle",
    invalid_configuration: "Virheellinen konfiguraatio. Valitse FMI Open Data -integraation varoitusanturi.",
    removed_options: "N\xE4m\xE4 asetukset eiv\xE4t ole en\xE4\xE4 k\xE4yt\xF6ss\xE4, {options}. Poista ne. Lis\xE4tietoja README:n p\xE4ivitysosiosta.",
    invalid_rows: "Virheellinen rows. Sen on oltava kokonaisluku, v\xE4hint\xE4\xE4n {min}.",
    invalid_height: "Virheellinen height. Sen on oltava luku pikselein\xE4, v\xE4hint\xE4\xE4n {min}.",
    invalid_list_rows: "Virheellinen list_rows. Sen on oltava kokonaisluku, v\xE4hint\xE4\xE4n 1.",
    invalid_hide_scrollbar: "Virheellinen hide_scrollbar. Sen on oltava true tai false.",
    invalid_layout: "Virheellinen layout. Sen on oltava full tai line.",
    invalid_icon_mode: "Virheellinen icon_mode. Sen on oltava auto tai custom.",
    invalid_icon_color: "Virheellinen icon_color. Sen on oltava true tai false.",
    title: "S\xE4\xE4varoitukset",
    no_entity: "Valitse varoitusanturi kortin asetuksista",
    not_found: "Varoitusanturia ei l\xF6ydy",
    not_warnings: "Valittu anturi ei ole varoitusanturi",
    unavailable: "Varoitukset eiv\xE4t ole juuri nyt saatavilla",
    no_warnings: "Ei varoituksia",
    no_current_warnings: "Ei aktiivisia tai tulevia varoituksia",
    now: "nyt",
    period: "{start} \u2013 {end}",
    from: "{start} alkaen",
    probability: "Todenn\xE4k\xF6isyys {value} %",
    past: "P\xE4\xE4ttyneet",
    ended: "p\xE4\xE4ttyi {time}",
    cancelled: "peruttu, {time}",
    cancelled_untimed: "peruttu",
    close: "Sulje"
  },
  line: {
    more: "+{n} muuta"
  },
  levels: {
    yellow: "Keltainen varoitus",
    orange: "Oranssi varoitus",
    red: "Punainen varoitus"
  },
  types: {
    wind: "Tuuli",
    seaWind: "Tuuli merell\xE4",
    thunderstorm: "Rajuilma",
    seaThunderstorm: "Rajuilma merell\xE4",
    rain: "Rankkasade",
    trafficWeather: "Liikenne",
    pedestrianSafety: "Jalankulku",
    forestFireWeather: "Mets\xE4palo",
    hotWeather: "Helle",
    coldWeather: "Pakkanen",
    uvNote: "UV",
    seaWaveHeight: "Aallokko",
    seaWaterHeight: "Vedenkorkeus",
    seaIcing: "J\xE4\xE4t\xE4minen"
  },
  editor: {
    entity: "Varoitusanturi",
    entity_helper: "FMI Open Data -integraation varoitusanturi",
    layout: "Asettelu",
    layout_helper: "T\xE4ysi n\xE4ytt\xE4\xE4 kaikki varoitukset. Rivi on yksi ainoa rivi, jossa on t\xE4rkein varoitus.",
    layout_full: "T\xE4ysi",
    layout_line: "Rivi",
    title: "Otsikko",
    title_helper: "Tyhj\xE4ksi j\xE4tettyn\xE4 otsikkona n\xE4ytet\xE4\xE4n {title}. Jos sis\xE4ll\xF6ksi asetetaan v\xE4lily\xF6nti, otsikko piilotetaan. Ilman otsikkoa ja kuvaketta koko otsikkorivi piilotetaan.",
    icon_mode: "Kuvake",
    icon_mode_auto: "Automaattinen",
    icon_mode_custom: "Oma",
    icon: "Oma kuvake",
    icon_helper: "Tyhj\xE4ksi j\xE4tettyn\xE4 kuvaketta ei n\xE4ytet\xE4",
    icon_color: "V\xE4rit\xE4 kuvake tilan mukaan",
    show_timeline: "N\xE4yt\xE4 aikajana",
    show_timeline_helper: "T\xE4m\xE4 p\xE4iv\xE4 ja kaksi seuraavaa, palkki kullekin varoitukselle",
    show_past: "N\xE4yt\xE4 p\xE4\xE4ttyneet",
    show_past_helper: "Kolme viimeisint\xE4 p\xE4\xE4ttynytt\xE4 tai peruttua varoitusta 30 p\xE4iv\xE4n ajalta",
    list_rows: "Listan suurin korkeus rivein\xE4",
    list_rows_helper: "Riveill\xE4 tarkoitetaan osiot-n\xE4kym\xE4n rivej\xE4. T\xE4t\xE4 pidempi lista vierii."
  },
  sea_ice: {
    name: "FMI-merij\xE4\xE4",
    description: "Merij\xE4\xE4n paksuus Ilmatieteen laitoksen asemalla t\xE4n\xE4 talvena ja aiempina",
    invalid_configuration: "Virheellinen konfiguraatio. Valitse FMI Open Data -integraation j\xE4\xE4n paksuuden anturi.",
    invalid_show_earlier_winters: "Virheellinen show_earlier_winters. Sen on oltava true tai false.",
    title: "Merij\xE4\xE4",
    no_entity: "Valitse j\xE4\xE4n paksuuden anturi kortin asetuksista",
    not_found: "J\xE4\xE4n paksuuden anturia ei l\xF6ydy",
    not_ice: "Valittu anturi ei ole j\xE4\xE4n paksuuden anturi",
    unavailable: "Mittaukset eiv\xE4t ole juuri nyt saatavilla",
    measured: "mitattu {date}",
    latest: "viimeksi {ice} cm {date}",
    not_fresh: "Ei tuoretta mittausta",
    no_measurements: "Ei viel\xE4 mittauksia",
    winters: "Merij\xE4\xE4n paksuus talvittain",
    winter: "Talvi {winter}",
    last_winter: "Viime talvi",
    ice: "J\xE4\xE4t\xE4 {ice} cm",
    snow: "Lunta j\xE4\xE4ll\xE4 {snow} cm",
    restriction: "Rajoitus {restriction}",
    from: "{date} alkaen",
    unrestricted: "Ei j\xE4\xE4rajoituksia",
    port_in_force: "{port} {restriction}, {date} alkaen",
    port_coming: "{port} {restriction} alkaa {date}",
    port_over: "{port}, rajoitus p\xE4\xE4ttyi {date}",
    port_none: "{port}, ei rajoituksia",
    port_unknown: "{port}, ei tietoa",
    port_not_found: "Sataman rajoitusanturia ei l\xF6ydy",
    ice_chart: "FMI:n j\xE4\xE4kartta",
    editor: {
      title: "Otsikko",
      title_helper: "Tyhj\xE4ksi j\xE4tettyn\xE4 otsikkona n\xE4ytet\xE4\xE4n {title}. Jos sis\xE4ll\xF6ksi asetetaan v\xE4lily\xF6nti, otsikko piilotetaan.",
      icon: "Kuvake",
      icon_helper: "Tyhj\xE4ksi j\xE4tettyn\xE4 kuvaketta ei n\xE4ytet\xE4",
      entity: "J\xE4\xE4n paksuuden anturi",
      entity_helper: "FMI Open Data -integraation aseman j\xE4\xE4n paksuuden anturi",
      name: "Aseman nimi",
      name_helper: "Tyhj\xE4ksi j\xE4tettyn\xE4 n\xE4ytet\xE4\xE4n anturin laitteen nimi",
      restriction_entity: "Sataman rajoitusanturi",
      restriction_entity_helper: "Digitraffic Live -integraation sataman liikennerajoituksen anturi. Tyhj\xE4ksi j\xE4tettyn\xE4 rajoituksia ei n\xE4ytet\xE4.",
      show_earlier_winters: "N\xE4yt\xE4 aiemmat talvet",
      show_earlier_winters_helper: "Viisi edellist\xE4 talvea sek\xE4 viime talven viiva, kunnes t\xE4n\xE4 talvena on mitattu ensimm\xE4isen kerran"
    }
  }
};

// src/localize/localize.ts
var FILES = { "./languages/en.json": en_default, "./languages/fi.json": fi_default };
var LANGUAGES = Object.fromEntries(
  Object.entries(FILES).map(([path, table]) => [path.replace(/^.*\/|\.json$/g, "").toLowerCase(), table])
);
var LANGUAGE_CODES = Object.keys(LANGUAGES).sort();
function translate(language, key) {
  for (const code of languageCodes(language)) {
    const text = read(LANGUAGES[code], key);
    if (text !== void 0) {
      return text;
    }
  }
  return read(LANGUAGES.en, key) ?? key;
}
function languageCodes(language) {
  const tag = (language ?? "en").trim().toLowerCase().replace(/_/g, "-");
  const base = tag.split("-")[0];
  return tag === base ? [base] : [tag, base];
}
function read(table, key) {
  let value = table;
  for (const part of key.split(".")) {
    if (value === null || typeof value !== "object") {
      return void 0;
    }
    value = value[part];
  }
  return typeof value === "string" ? value : void 0;
}
function browserLanguage() {
  return document.documentElement.lang || navigator.language || "en";
}

// src/types.ts
var ICON_MODES = ["auto", "custom"];
function iconModeOf(config) {
  return config.icon_mode ?? (config.icon ? "custom" : "auto");
}
var LAYOUTS = ["full", "line"];

// src/warnings.ts
var DAY_MS = 864e5;
var formatters = /* @__PURE__ */ new Map();
function formatter(language, options) {
  const key = JSON.stringify([language, options]);
  const kept = formatters.get(key) ?? new Intl.DateTimeFormat(language, options);
  formatters.set(key, kept);
  return kept;
}
var MIN_BAR = 11;
var BAR_GAP = 1;
function isWarningsSensor(entity) {
  return Array.isArray(entity?.attributes?.warnings) && Array.isArray(entity?.attributes?.warning_types);
}
var eventsByRegistry = /* @__PURE__ */ new WeakMap();
function eventEntity(hass, sensor) {
  const registry = hass.entities;
  if (!registry) {
    return void 0;
  }
  let bySensor = eventsByRegistry.get(registry);
  if (!bySensor) {
    bySensor = /* @__PURE__ */ new Map();
    eventsByRegistry.set(registry, bySensor);
  }
  if (!bySensor.has(sensor)) {
    bySensor.set(sensor, findEventEntity(hass, sensor));
  }
  return bySensor.get(sensor);
}
function findEventEntity(hass, sensor) {
  const device = hass.entities?.[sensor]?.device_id;
  if (!device) {
    return void 0;
  }
  return Object.values(hass.entities ?? {}).find(
    (entry) => entry?.device_id === device && entry.platform === "fmi_open_data" && entry.translation_key === "warning" && entry.entity_id.startsWith("event.")
  )?.entity_id;
}
function warningsSensors(hass) {
  return Object.keys(hass.states).filter((id) => isWarningsSensor(hass.states[id])).sort();
}
function visibleWarnings(value, now) {
  const warnings = Array.isArray(value) ? value.filter(isWarning) : [];
  return warnings.filter((warning) => warning.expires === null || Date.parse(warning.expires) > now).map((warning) => ({ warning, active: warning.onset === null || Date.parse(warning.onset) <= now })).sort((a3, b3) => onset(a3.warning) - onset(b3.warning) || LEVELS.indexOf(b3.warning.level) - LEVELS.indexOf(a3.warning.level));
}
function onset(warning) {
  return warning.onset === null ? -Infinity : Date.parse(warning.onset);
}
function isWarning(value) {
  const warning = value;
  const time = (text) => text === null || typeof text === "string" && !Number.isNaN(Date.parse(text));
  return typeof warning === "object" && warning !== null && typeof warning.event === "string" && LEVELS.includes(warning.level) && time(warning.onset) && time(warning.expires);
}
function moment(time, now, language, timeZone, hour12) {
  const at = Date.parse(time);
  const [then, today] = [clock(at, timeZone), clock(now, timeZone)];
  const days = (Date.UTC(then.year, then.month - 1, then.day) - Date.UTC(today.year, today.month - 1, today.day)) / DAY_MS;
  const day = formatter(language, {
    ...Math.abs(days) < 7 ? { weekday: "short" } : { day: "numeric", month: "numeric" },
    timeZone
  }).format(at);
  const cycle = hour12 === void 0 ? {} : hour12 ? { hour12: true } : { hourCycle: "h23" };
  const hours = formatter(language, { hour: "numeric", minute: "2-digit", ...cycle, timeZone }).format(at);
  return `${day} ${hours}`;
}
function pastWarnings(rows, now, count) {
  const events = rows.map((row) => ({ at: Date.parse(row.s), type: row.a?.event_type, warning: row.a })).filter((event) => {
    return !Number.isNaN(event.at) && typeof event.type === "string" && isWarning(event.warning);
  }).sort((a3, b3) => a3.at - b3.at);
  const versions = [];
  for (const event of events) {
    const identity = `${event.warning.type}|${event.warning.level}|${areas(event.warning).join(",")}`;
    const cancelled = event.type === "cancelled";
    const past = { warning: event.warning, cancelled };
    const ended = cancelled ? event.at : event.warning.expires === null ? NaN : Date.parse(event.warning.expires);
    const earlier = versions.find((version) => version.identity === identity && overlaps(version.past.warning, event.warning));
    if (earlier) {
      earlier.past = past;
      earlier.ended = ended;
    } else {
      versions.push({ identity, past, ended });
    }
  }
  const since = now - PAST_DAYS * DAY_MS;
  return versions.filter(({ ended }) => ended <= now && ended >= since).map((version) => version.past).sort((a3, b3) => onset(b3.warning) - onset(a3.warning)).slice(0, count);
}
function areas(warning) {
  return Array.isArray(warning.areas) ? [...warning.areas].sort() : [];
}
function overlaps(a3, b3) {
  const end = (warning) => warning.expires === null ? Infinity : Date.parse(warning.expires);
  return onset(a3) <= end(b3) && onset(b3) <= end(a3);
}
function timeline(shown, now, language, timeZone) {
  const starts = Array.from({ length: TIMELINE_DAYS + 1 }, (_2, day) => startOfDay(now, day, timeZone));
  const first = starts[0];
  const last = starts[TIMELINE_DAYS];
  const at = (time) => (time - first) / (last - first) * 100;
  const today = clock(now, timeZone);
  const weekday = formatter(language, { weekday: "short", timeZone: "UTC" });
  return {
    days: starts.slice(0, -1).map((start, day) => ({
      label: weekday.format(Date.UTC(today.year, today.month - 1, today.day + day)),
      left: at(start)
    })),
    now: at(now),
    ...pack(
      shown.flatMap(({ warning }) => {
        const start = Math.max(warning.onset === null ? first : Date.parse(warning.onset), first);
        const end = Math.min(warning.expires === null ? last : Date.parse(warning.expires), last);
        return end > start ? [{ warning, left: at(start), width: at(end) - at(start) }] : [];
      })
    )
  };
}
function pack(bars) {
  const ends = [];
  const packed = bars.map((bar) => {
    const left = Math.min(bar.left, 100 - MIN_BAR);
    const right = left + Math.max(bar.width, MIN_BAR);
    let lane = ends.findIndex((end) => left >= end + BAR_GAP);
    if (lane === -1) {
      lane = ends.length;
    }
    ends[lane] = right;
    return { ...bar, lane };
  });
  return { bars: packed, lanes: ends.length };
}
function startOfDay(time, days, timeZone) {
  const { year, month, day } = clock(time, timeZone);
  const midnight = Date.UTC(year, month - 1, day + days);
  const guess = midnight - offset(midnight, timeZone);
  return midnight - offset(guess, timeZone);
}
function offset(time, timeZone) {
  const { year, month, day, hour, minute, second } = clock(time, timeZone);
  return Date.UTC(year, month - 1, day, hour, minute, second) - Math.floor(time / 1e3) * 1e3;
}
function clock(time, timeZone) {
  const parts = formatter("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    second: "numeric"
  }).formatToParts(time);
  const part = (type) => Number(parts.find((item) => item.type === type)?.value);
  return {
    year: part("year"),
    month: part("month"),
    day: part("day"),
    hour: part("hour"),
    minute: part("minute"),
    second: part("second")
  };
}

// src/editor.ts
var DEFAULTS = {
  layout: LAYOUTS[0],
  icon_mode: ICON_MODES[0],
  icon_color: true,
  show_timeline: true,
  show_past: true,
  list_rows: DEFAULT_LIST_ROWS
};
function schema(sensors, config, text) {
  const line = config.layout === "line";
  const customIcon = iconModeOf(config) === "custom";
  return [
    layoutField(LAYOUTS, text),
    ...line ? [] : [{ name: "title", selector: { text: {} } }],
    dropdown("icon_mode", ICON_MODES, text),
    ...customIcon ? [{ name: "icon", selector: { icon: {} } }] : [],
    // Without an icon there is nothing to colour.
    ...customIcon && !config.icon ? [] : [{ name: "icon_color", selector: { boolean: {} } }],
    { name: "entity", required: true, selector: { entity: { include_entities: sensors } } },
    ...line ? [] : [{ name: "show_timeline", selector: { boolean: {} } }],
    { name: "show_past", selector: { boolean: {} } },
    ...line ? [] : listRowsField(heightStyle(config, "grid") !== "")
  ];
}
var FmiWarningsCardEditor = class extends i4 {
  constructor() {
    super(...arguments);
    this.config = { type: "custom:fmi-warnings-card", entity: "" };
  }
  setConfig(config) {
    this.config = { ...config };
  }
  render() {
    if (!this.hass) {
      return A;
    }
    return b2`
            <ha-form
                .hass=${this.hass}
                .data=${{ ...DEFAULTS, ...this.config, icon_mode: iconModeOf(this.config) }}
                .schema=${schema(this.sensorList(this.hass), this.config, (key) => this.text(key))}
                .computeLabel=${(entry) => this.text(`editor.${entry.name}`)}
                .computeHelper=${(entry) => this.helper(entry.name)}
                @value-changed=${this.valueChanged}
            ></ha-form>
        `;
  }
  /** The warnings sensors, looked up again only when the entity registry changes, as finding them reads every state. */
  sensorList(hass) {
    if (!this.sensors || this.sensors.registry !== hass.entities) {
      this.sensors = { registry: hass.entities, list: warningsSensors(hass) };
    }
    return this.sensors.list;
  }
  valueChanged(event) {
    const config = { ...event.detail.value };
    if (config.title == null) {
      delete config.title;
    }
    if (!config.icon || config.icon_mode === ICON_MODES[0]) {
      delete config.icon;
    }
    for (const [key, value] of Object.entries(DEFAULTS)) {
      if (config[key] === value || config[key] === void 0 || config[key] === null) {
        delete config[key];
      }
    }
    this.dispatchEvent(new CustomEvent("config-changed", { detail: { config }, bubbles: true, composed: true }));
  }
  text(key) {
    return translate(this.language(), key);
  }
  helper(name) {
    return helperOf((key) => this.text(key), name, this.text("common.title"));
  }
  language() {
    return this.hass?.locale?.language ?? this.hass?.language ?? browserLanguage();
  }
};
__decorateClass([
  n4({ attribute: false })
], FmiWarningsCardEditor.prototype, "hass", 2);
__decorateClass([
  r5()
], FmiWarningsCardEditor.prototype, "config", 2);
if (!customElements.get("fmi-warnings-card-editor")) {
  customElements.define("fmi-warnings-card-editor", FmiWarningsCardEditor);
}

// src/look.ts
var lookHeader = /* @__PURE__ */ (() => i`
    .look-header {
        flex: none;
        display: flex;
        align-items: center;
        gap: 8px;
        height: 32px;
        min-width: 0;
    }

    .look-title {
        flex: 1 1 auto;
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        font-size: 20px;
        line-height: 24px;
        font-weight: 400;
        color: var(--primary-text-color);
    }

    /* Flex boxes without a line height: an inline icon's line box sits it below the disc's centre. */
    .look-disc {
        flex: none;
        display: flex;
        align-items: center;
        justify-content: center;
        line-height: 0;
        width: 32px;
        height: 32px;
        border-radius: 50%;
        background: color-mix(in srgb, var(--look-state, var(--secondary-text-color)) 16%, transparent);
        color: var(--look-state, var(--state-icon-color, var(--secondary-text-color)));
        --mdc-icon-size: 20px;
    }

    .look-disc ha-icon {
        display: flex;
    }

    /* The title's 24 px line ends 4 px above the row's end, so this line starts 2 px under it. */
    .look-sub {
        flex: none;
        min-width: 0;
        margin-top: -2px;
        font-size: 12px;
        line-height: 16px;
        color: var(--secondary-text-color);
    }

    /* Indented to the title: the disc and the gap. */
    .look-header:has(.look-disc) + .look-sub {
        padding-inline-start: 40px;
    }
`)();
var lookScroll = /* @__PURE__ */ (() => i`
    .look-scroll {
        overflow-y: auto;
        scrollbar-gutter: stable;
        scrollbar-color: auto;
        --look-before-bar: max(4px, (var(--look-pad, 16px) - var(--look-bar, 0px)) / 2);
        margin-inline-end: calc(-1 * (var(--look-before-bar) + var(--look-bar, 0px)));
        padding-inline-end: var(--look-before-bar);
    }

    .look-scroll::-webkit-scrollbar {
        width: 4px;
    }

    .look-scroll::-webkit-scrollbar-thumb {
        border-radius: 999px;
        background: color-mix(in srgb, var(--secondary-text-color) 45%, transparent);
    }

    .look-scroll::-webkit-scrollbar-thumb:hover {
        background: var(--secondary-text-color);
    }

    /* While a fold slides, set by the card on an ancestor, the thumb would change size on every frame. */
    .look-sliding .look-scroll::-webkit-scrollbar-thumb {
        background: transparent;
    }

    @supports not selector(::-webkit-scrollbar) {
        .look-scroll {
            scrollbar-width: thin;
            scrollbar-color: color-mix(in srgb, var(--secondary-text-color) 45%, transparent) transparent;
        }
    }
`)();
function markBar(host, scroller) {
  host.style.setProperty("--look-bar", `${scroller ? scroller.offsetWidth - scroller.clientWidth : 0}px`);
}
var lookLine = /* @__PURE__ */ (() => i`
    .look-line {
        display: flex;
        flex-direction: row;
        align-items: center;
        gap: 10px;
        box-sizing: border-box;
        height: 56px;
        padding: 12px;
    }

    /* A line inside a card of 56 px, rather than the card itself, has what the card's border leaves, or it runs past the
       card's inside and its content sits below the middle. A panel view and some themes set the border's width to a 0
       without a unit, which makes the sum invalid, so the least height fills the card where a line has no disc. */
    .look-line.look-line-inset {
        height: calc(56px - 2 * var(--ha-card-border-width, 1px));
        min-height: min(56px, 100%);
    }

    .look-line-main {
        flex: 0 1 auto;
        min-width: 0;
        font-size: 16px;
        line-height: 24px;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
    }

    /* Its basis is 0, so the main text has the first claim on the room. The words and the icons lie in one cell, the
       hidden one keeping its width, so each can be measured whichever is shown. */
    .look-line-rest {
        flex: 1 1 0;
        min-width: 0;
        display: grid;
        justify-items: end;
        font-size: 13px;
        line-height: 20px;
        color: var(--secondary-text-color);
    }

    .look-rest-long,
    .look-rest-short {
        grid-area: 1 / 1;
        max-width: 100%;
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
    }

    .look-rest-short {
        display: flex;
        align-items: center;
        gap: 10px;
        visibility: hidden;
    }

    .look-fit-icons .look-rest-long,
    .look-fit-none .look-rest-long {
        visibility: hidden;
    }

    .look-fit-icons .look-rest-short {
        visibility: visible;
    }

    .look-rest-item {
        display: inline-flex;
        align-items: center;
        gap: 3px;
        --mdc-icon-size: 16px;
    }

    .look-rest-item ha-icon {
        display: flex;
    }

    /* A part that is only an icon, in the words before the rest. */
    .look-rest-icon {
        display: inline-flex;
        vertical-align: -3px;
        margin-inline-end: 6px;
        --mdc-icon-size: 16px;
    }

    .look-rest-short .look-rest-icon {
        margin-inline-end: 0;
    }

    /* Hidden but still laid out, out of the flow at the row's end, so measureLine() can read the room it needs. */
    .look-line-iconic .look-line-label {
        position: absolute;
        inset-inline-end: 0;
        visibility: hidden;
        white-space: nowrap;
        pointer-events: none;
    }
`)();
function lineRest(parts, fit) {
  const icon2 = (part) => {
    const title = part.title ?? part.long ?? "";
    return b2`<ha-icon
            class="look-rest-icon ${part.tone ?? ""}"
            icon=${part.icon ?? ""}
            title=${title}
            aria-label=${title}
        ></ha-icon>`;
  };
  const worded = parts.filter((part) => part.long);
  return b2`<span class="look-line-rest">
        <span class="look-rest-long" aria-hidden=${fit.rest === "words" ? "false" : "true"}
            >${parts.filter((part) => !part.long && part.icon).map(icon2)}${worded.map(
    (part, index) => b2`${index ? " \xB7 " : ""}<span class=${part.tone ?? ""} title=${part.title ?? A}>${part.long}</span>`
  )}</span
        >
        <span class="look-rest-short" aria-hidden=${fit.rest === "icons" ? "false" : "true"}>
            ${parts.filter((part) => part.icon && !part.minor).map(
    (part) => part.long || part.short !== void 0 ? b2`<span
                              class="look-rest-item ${part.tone ?? ""}"
                              title=${part.title ?? part.long ?? ""}
                              aria-label=${part.title ?? part.long ?? ""}
                              ><ha-icon icon=${part.icon}></ha-icon>${part.short ?? A}</span
                          >` : icon2(part)
  )}
        </span>
    </span>`;
}
var SLACK_PX = 0.01;
var LABEL_ROOM_PX = 24;
function measureLine(root, drawn) {
  const cut = (part) => !!part && part.scrollWidth > part.clientWidth + SLACK_PX;
  const empty = (part) => !part || !part.textContent?.trim() && !part.childElementCount;
  const main = root.querySelector(".look-line-main");
  const text = root.querySelector(".look-line-label");
  let label = true;
  if (text && main) {
    if (drawn.label) {
      label = !cut(main);
    } else {
      const free = root.querySelector(".look-line-rest")?.clientWidth ?? 0;
      label = !cut(main) && free >= text.offsetWidth + LABEL_ROOM_PX;
    }
  }
  const long = root.querySelector(".look-rest-long");
  const short = root.querySelector(".look-rest-short");
  const rest = empty(long) || !cut(long) ? "words" : !empty(short) && !cut(short) ? "icons" : "none";
  return { rest, label };
}
var PROBLEM_ICONS = {
  /** Nothing has been chosen in the card's settings yet. */
  setup: "mdi:cog-outline",
  /** What is chosen doesn't exist, or the card can't draw it. */
  missing: "mdi:help-circle-outline",
  /** It exists, but has no data right now. */
  unavailable: "mdi:cloud-off-outline"
};
var IDS_GAP_PX = 6;
var IDS_EDGE_PX = 8;
var lookMessage = /* @__PURE__ */ (() => i`
    .look-message {
        flex: none;
        display: flex;
        align-items: center;
        gap: 8px;
        min-width: 0;
        font-size: 13px;
        line-height: 18px;
        color: var(--secondary-text-color);
        --mdc-icon-size: 20px;
    }

    .look-message > ha-icon {
        flex: none;
        display: flex;
    }

    .look-message-text {
        min-width: 0;
        overflow-wrap: anywhere;
    }

    .look-header + .look-message:not(.look-middle) {
        margin-top: 8px;
    }

    .look-message.look-middle {
        flex: 1 1 auto;
        box-sizing: border-box;
        justify-content: center;
        text-align: center;
    }

    .look-message.look-middle:not(.look-beside) {
        flex-direction: column;
        gap: 6px;
        --mdc-icon-size: 24px;
    }

    .look-plot > .look-message.look-middle {
        position: absolute;
        inset: 0;
        padding: 0 12px;
    }

    /* Beside its icon the text has one line, and the button after it stays whole. */
    .look-message.look-beside .look-message-text {
        display: flex;
        align-items: center;
        gap: 4px;
    }

    .look-message.look-beside .look-message-words {
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
    }

    /* A 24 px target that leaves the line 18 px high. */
    .look-ids-button {
        flex: none;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        box-sizing: border-box;
        width: 24px;
        height: 24px;
        margin: -3px 0;
        padding: 0;
        border: 0;
        border-radius: 50%;
        vertical-align: middle;
        line-height: 0;
        background: none;
        color: inherit;
        cursor: pointer;
        --mdc-icon-size: 16px;
    }

    .look-ids-button ha-icon {
        display: flex;
    }

    .look-ids-button.look-pinned {
        background: color-mix(in srgb, var(--secondary-text-color) 16%, transparent);
    }

    .look-ids-button:focus-visible {
        outline: 2px solid var(--primary-color);
    }

    @media (hover: hover) {
        .look-ids-button:hover {
            background: color-mix(in srgb, var(--secondary-text-color) 16%, transparent);
        }
    }

    /* The tooltip's box, in the top layer, where no card clips it. */
    .look-ids {
        position: fixed;
        inset: auto;
        margin: 0;
        box-sizing: border-box;
        max-width: calc(100vw - 16px);
        padding: 6px 8px;
        border-radius: 8px;
        border: 1px solid var(--divider-color, rgba(127, 127, 127, 0.25));
        background: var(--card-background-color, #fff);
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.3);
        color: var(--primary-text-color);
        font-size: 11px;
        line-height: 15px;
        text-align: start;
        overflow-wrap: anywhere;
        user-select: text;
    }
`)();
var shownIds;
function hideIds() {
  shownIds?.togglePopover(false);
}
function showIds(button) {
  const popup = button.nextElementSibling;
  popup.togglePopover(true);
  const at = button.getBoundingClientRect();
  const { offsetWidth: width, offsetHeight: height } = popup;
  const left = Math.min(at.left + at.width / 2 - width / 2, window.innerWidth - width - IDS_EDGE_PX);
  const above = at.top - IDS_GAP_PX - height;
  popup.style.left = `${Math.max(left, IDS_EDGE_PX)}px`;
  popup.style.top = `${above >= IDS_EDGE_PX ? above : at.bottom + IDS_GAP_PX}px`;
  shownIds = popup;
  window.addEventListener("scroll", hideIds, true);
}
function enterIds(event) {
  const button = event.currentTarget;
  button.popoverTargetElement = button.nextElementSibling;
  if (event.pointerType === "mouse" && !button.classList.contains("look-pinned")) showIds(button);
}
function leaveIds(event) {
  const button = event.currentTarget;
  if (event.pointerType === "mouse" && !button.classList.contains("look-pinned")) {
    button.nextElementSibling.togglePopover(false);
  }
}
function pinIds(event) {
  event.preventDefault();
  event.stopPropagation();
  const button = event.currentTarget;
  if (button.classList.toggle("look-pinned")) showIds(button);
  else button.nextElementSibling.togglePopover(false);
}
function closingIds(event) {
  if (event.newState !== "closed") return;
  const popup = event.currentTarget;
  popup.previousElementSibling?.classList.remove("look-pinned");
  if (shownIds === popup) {
    shownIds = void 0;
    window.removeEventListener("scroll", hideIds, true);
  }
}
function idsInfo(ids) {
  return b2`<button
            class="look-ids-button"
            type="button"
            aria-label=${ids.join(", ")}
            @pointerenter=${enterIds}
            @pointerleave=${leaveIds}
            @click=${pinIds}
        >
            <ha-icon icon="mdi:information-outline"></ha-icon>
        </button>
        <div class="look-ids" popover="auto" @beforetoggle=${closingIds} @click=${(event) => event.stopPropagation()}>
            ${ids.map((id) => b2`<div>${id}</div>`)}
        </div>`;
}
function message(classes, icon2, text, ids) {
  return b2`<div class="look-message ${classes}">
        <ha-icon icon=${icon2}></ha-icon>
        <div class="look-message-text">
            <span class="look-message-words" title=${classes.includes("look-beside") ? text : A}>${text}</span>
            ${ids.length ? idsInfo(ids) : A}
        </div>
    </div>`;
}
function problem(kind, text, { ids = [], beside = false } = {}) {
  return message(beside ? "look-middle look-beside" : "look-middle", PROBLEM_ICONS[kind], text, ids);
}
function nothingToShow(icon2, text, { middle = false, beside = false } = {}) {
  return message(`${middle ? "look-middle" : ""} ${middle && beside ? "look-beside" : ""}`.trim(), icon2, text, []);
}
var DIALOG_MIN_PX = 320;
var DIALOG_EDGE_PX = 8;
var lookDialog = /* @__PURE__ */ (() => i`
    .look-dialog {
        position: fixed;
        inset: auto;
        margin: 0;
        box-sizing: border-box;
        flex-direction: column;
        /* The browser's own limit leaves a dialog narrower than its card in a narrow window. */
        max-width: none;
        max-height: min(70vh, 480px);
        border: 1px solid var(--ha-card-border-color, var(--divider-color, #e0e0e0));
        border-radius: var(--ha-card-border-radius, 12px);
        background:
            linear-gradient(
                var(--ha-card-background, var(--card-background-color, #fff)),
                var(--ha-card-background, var(--card-background-color, #fff))
            ),
            var(--primary-background-color, #fff);
        color: var(--primary-text-color);
        box-shadow: 0 8px 24px rgba(0, 0, 0, 0.3);
        /* The dialog itself takes the focus after a press on nothing in it, and a key then outlines all of it. */
        outline: none;
        animation: look-dialog-in var(--ha-animation-duration-normal, 250ms) ease;
    }

    .look-dialog[open] {
        display: flex;
    }

    .look-dialog::backdrop {
        background: rgba(0, 0, 0, 0.2);
    }

    /* A dialog over a whole card dims that card alone. The backdrop stays, clear, as it takes the clicks beside it. */
    .look-dims {
        position: relative;
    }

    .look-dims dialog::backdrop {
        background: none;
    }

    .look-dims:has(dialog:modal)::after {
        content: "";
        position: absolute;
        inset: 0;
        z-index: 10;
        border-radius: inherit;
        background: rgba(0, 0, 0, 0.6);
        animation: look-dim-in var(--ha-animation-duration-normal, 250ms) ease;
    }

    @keyframes look-dim-in {
        from {
            opacity: 0;
        }
    }

    @keyframes look-dialog-in {
        from {
            opacity: 0;
            transform: scale(0.97);
        }
    }

    @media (prefers-reduced-motion: reduce) {
        .look-dialog,
        .look-dims:has(dialog:modal)::after {
            animation: none;
        }
    }
`)();
function placeDialog(dialog, line) {
  const box = line.getBoundingClientRect();
  const width = Math.min(Math.max(box.width, DIALOG_MIN_PX), window.innerWidth - 2 * DIALOG_EDGE_PX);
  dialog.style.width = `${width}px`;
  dialog.style.left = `${Math.min(Math.max(box.left, DIALOG_EDGE_PX), window.innerWidth - width - DIALOG_EDGE_PX)}px`;
  const lowest = window.innerHeight - dialog.offsetHeight - DIALOG_EDGE_PX;
  dialog.style.top = `${Math.max(Math.min(box.top, lowest), DIALOG_EDGE_PX)}px`;
}
var pressedBeside = /* @__PURE__ */ new WeakSet();
function closeBeside(event) {
  const dialog = event.currentTarget;
  const { clientX: x2, clientY: y3 } = event;
  const box = dialog.getBoundingClientRect();
  const beside = event.target === dialog && (x2 < box.left || x2 > box.right || y3 < box.top || y3 > box.bottom);
  if (event.type === "pointerdown") {
    pressedBeside[beside ? "add" : "delete"](dialog);
  } else if (beside && pressedBeside.has(dialog)) {
    dialog.close();
  }
}

// src/fade.ts
var fadeStyles = i`
    .fades {
        --fade-length: min(24px, 25%);
        scroll-padding-block: calc(var(--fade-top-offset, 0px) + var(--fade-length, 24px)) var(--fade-length, 24px);
    }

    .fade-top {
        mask-image:
            linear-gradient(
                to bottom,
                #000 var(--fade-top-offset, 0px),
                transparent var(--fade-top-offset, 0px),
                #000 calc(var(--fade-top-offset, 0px) + var(--fade-length, 24px))
            ),
            linear-gradient(#000, #000);
    }

    .fade-bottom {
        mask-image: linear-gradient(to top, transparent, #000 var(--fade-length, 24px)), linear-gradient(#000, #000);
    }

    .fade-top.fade-bottom {
        mask-image:
            linear-gradient(
                to bottom,
                #000 var(--fade-top-offset, 0px),
                transparent var(--fade-top-offset, 0px),
                #000 calc(var(--fade-top-offset, 0px) + var(--fade-length, 24px)),
                #000 calc(100% - var(--fade-length, 24px)),
                transparent
            ),
            linear-gradient(#000, #000);
    }

    /*
     * The fade stops short of the part's own scrollbar, which a second layer keeps whole. --look-bar is what the bar
     * takes, from look.ts, and nothing in a card without it.
     */
    .fade-top,
    .fade-bottom {
        mask-size:
            calc(100% - var(--look-bar, 0px)) 100%,
            var(--look-bar, 0px) 100%;
        mask-position:
            0 0,
            100% 0;
        mask-repeat: no-repeat;
    }

    /* Over the card's own scrollbar style, whatever its selector. */
    .scroll-hidden {
        scrollbar-width: none !important;
    }

    .scroll-hidden::-webkit-scrollbar {
        display: none;
    }
`;
function markFade(part) {
  const hidden = part.scrollHeight - part.clientHeight;
  part.classList.toggle("fade-top", hidden > 1 && part.scrollTop > 1);
  part.classList.toggle("fade-bottom", hidden > 1 && hidden - part.scrollTop > 1);
}
var onScroll = (event) => markFade(event.currentTarget);
var ScrollFade = class {
  constructor(host, parts, hidesBar = () => false) {
    this.host = host;
    this.parts = parts;
    this.hidesBar = hidesBar;
    /** Each followed part with the children whose size it watches. */
    this.followed = /* @__PURE__ */ new Map();
    this.resized = typeof ResizeObserver === "undefined" ? void 0 : new ResizeObserver((entries) => {
      for (const { target } of entries) {
        const part = this.followed.has(target) ? target : target.parentElement;
        if (part && this.followed.has(part)) {
          markFade(part);
        }
      }
    });
    host.addController(this);
  }
  hostConnected() {
    if (this.host.hasUpdated) {
      this.follow();
    }
  }
  hostUpdated() {
    if (this.host.isConnected) {
      this.follow();
    }
  }
  hostDisconnected() {
    for (const part of [...this.followed.keys()]) {
      this.forget(part);
    }
  }
  follow() {
    const hidesBar = this.hidesBar();
    const now = new Set(this.parts());
    for (const part of [...this.followed.keys()]) {
      if (!now.has(part)) {
        this.forget(part);
      }
    }
    for (const part of now) {
      if (!this.followed.has(part)) {
        part.addEventListener("scroll", onScroll, { passive: true });
        this.resized?.observe(part);
      }
      part.classList.add("fades");
      part.classList.toggle("scroll-hidden", hidesBar);
      const before = this.followed.get(part) ?? [];
      const children = [...part.children];
      before.filter((child) => !children.includes(child)).forEach((child) => this.resized?.unobserve(child));
      children.filter((child) => !before.includes(child)).forEach((child) => this.resized?.observe(child));
      this.followed.set(part, children);
      markFade(part);
    }
  }
  forget(part) {
    this.followed.get(part)?.forEach((child) => this.resized?.unobserve(child));
    this.followed.delete(part);
    part.removeEventListener("scroll", onScroll);
    this.resized?.unobserve(part);
    part.classList.remove("fades", "fade-top", "fade-bottom", "scroll-hidden");
  }
};

// src/fmi-warnings-card.ts
var SLACK_PX2 = 0.01;
var LANE_PX = 32;
var GROW_PX = 12;
var ROW_GROW_PX = 8;
var FmiWarningsCard = class extends i4 {
  constructor() {
    super();
    /** The warnings to draw and their rows' keys, those that have ended with theirs, worked out once per update. */
    this.list = {
      now: 0,
      shown: [],
      keys: /* @__PURE__ */ new Map(),
      past: [],
      pastKeys: /* @__PURE__ */ new Map()
    };
    this.history = [];
    this.historyFailed = false;
    /** Set when a tap opens a warning over a held card, so the overlay's close button takes the focus once drawn. */
    this.focusOverlay = false;
    /** Set when an open warning's overlay had the focus as the warning went, to give it to the rows. */
    this.focusRows = false;
    this.tick = 0;
    this.sliding = false;
    this.lineFit = { rest: "words", label: true };
    this.roomy = false;
    this.resizes = typeof ResizeObserver === "undefined" ? void 0 : new ResizeObserver(() => this.measureSoon());
    this.place = () => {
      const dialog = this.renderRoot.querySelector("dialog.look-dialog");
      const card = this.renderRoot.querySelector("ha-card");
      if (dialog && card) {
        placeDialog(dialog, card);
      }
    };
    /** The dialog has closed, by its button, Escape or a tap outside it: the line takes the focus back. */
    this.dialogClosed = (event) => {
      if (event.currentTarget.open) {
        return;
      }
      this.stopFollowing();
      if (this.opened !== void 0) {
        this.opened = void 0;
        this.renderRoot.querySelector("ha-card")?.focus();
      }
    };
    this.overlayKey = (event) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        this.close();
      }
    };
    /** Once a row a tap opened has slid open, scrolls the body or the page just enough to show it. */
    this.opening = (event) => {
      const row = event.currentTarget.closest(".row");
      if (event.propertyName !== "grid-template-rows" || event.target !== event.currentTarget) {
        return;
      }
      const moving = [...this.renderRoot.querySelectorAll(".expander")].some(
        (expander) => expander !== event.currentTarget && (expander.getAnimations?.().length ?? 0) > 0
      );
      if (!moving) {
        this.sliding = false;
        clearTimeout(this.slideTimer);
      }
      if (row?.dataset.key !== this.revealing) {
        return;
      }
      this.revealing = void 0;
      scrollTo(row);
    };
    new ScrollFade(
      this,
      () => this.renderRoot.querySelectorAll(".body"),
      () => this.config?.hide_scrollbar === true
    );
  }
  static getConfigElement() {
    return document.createElement("fmi-warnings-card-editor");
  }
  /** Offers the first warnings sensor there is when the card is added from the picker. */
  static getStubConfig(hass) {
    return { entity: hass ? warningsSensors(hass)[0] ?? "" : "" };
  }
  setConfig(config) {
    if (!config || config.entity != null && typeof config.entity !== "string") {
      throw new Error(translate(browserLanguage(), "common.invalid_configuration"));
    }
    const removed = removedOptions(config);
    if (removed.length > 0) {
      throw new Error(translate(browserLanguage(), "common.removed_options").replace("{options}", removed.join(", ")));
    }
    const line = config.layout === "line";
    const least = minRows(config);
    if (!line && !validRows(config, least)) {
      throw new Error(translate(browserLanguage(), "common.invalid_rows").replace("{min}", String(least)));
    }
    if (!line && !validHeight(config, least)) {
      throw new Error(translate(browserLanguage(), "common.invalid_height").replace("{min}", String(rowsHeight(least))));
    }
    if (!validListRows(config)) {
      throw new Error(translate(browserLanguage(), "common.invalid_list_rows"));
    }
    if (config.hide_scrollbar != null && typeof config.hide_scrollbar !== "boolean") {
      throw new Error(translate(browserLanguage(), "common.invalid_hide_scrollbar"));
    }
    if (config.layout != null && !LAYOUTS.includes(config.layout)) {
      throw new Error(translate(browserLanguage(), "common.invalid_layout"));
    }
    if (config.icon_mode != null && !ICON_MODES.includes(config.icon_mode)) {
      throw new Error(translate(browserLanguage(), "common.invalid_icon_mode"));
    }
    if (config.icon_color != null && typeof config.icon_color !== "boolean") {
      throw new Error(translate(browserLanguage(), "common.invalid_icon_color"));
    }
    this.config = {
      ...config,
      entity: config.entity ?? "",
      // YAML reads a title such as 2026 as a number.
      title: config.title === void 0 || config.title === null ? void 0 : String(config.title),
      icon: typeof config.icon === "string" && config.icon.trim() ? config.icon : void 0
    };
  }
  /** In units of 50 px, for a masonry view: the height it is held to, or its list full with two rows for the rest. */
  getCardSize() {
    return this.config?.layout === "line" ? 2 : cardSize(this.config ?? {});
  }
  /**
   * In a sections view the card takes a whole section by default. Below 9 columns, 214 px on a 320 px phone, a
   * row's name and time have too little room to read, so it is never narrower, nor held lower than its least rows.
   */
  getGridOptions() {
    if (this.config?.layout === "line") {
      return { columns: 12, min_columns: 6, max_columns: 12, rows: 1, min_rows: 1, max_rows: 1 };
    }
    const rows = gridRows(this.config ?? {});
    const least = minRows(this.config ?? {});
    return { columns: 12, min_columns: 9, max_columns: 12, min_rows: least, ...rows === void 0 ? {} : { rows } };
  }
  /** A warning moves from coming up to in force, and one that has expired goes, between the sensor's updates. */
  connectedCallback() {
    super.connectedCallback();
    this.tick++;
    this.ticker = setInterval(() => this.tick++, TICK_MS);
  }
  disconnectedCallback() {
    super.disconnectedCallback();
    clearInterval(this.ticker);
    clearTimeout(this.slideTimer);
    this.sliding = false;
    this.historyRead = void 0;
    clearTimeout(this.historyTimer);
    this.resizes?.disconnect();
    cancelAnimationFrame(this.frame ?? 0);
    this.stopFollowing();
    const dialog = this.renderRoot?.querySelector("dialog.look-dialog");
    if (dialog?.open) {
      this.opened = void 0;
      dialog.close();
    }
  }
  shouldUpdate(changed) {
    const previous = changed.get("hass");
    if (changed.has("config") || changed.has("layout") || changed.has("opened") || changed.has("tick") || changed.has("sliding") || changed.has("history") || !this.config || !changed.has("hass") || !previous) {
      return true;
    }
    const event = this.hass ? eventEntity(this.hass, this.config.entity) : void 0;
    return previous.locale !== this.hass?.locale || previous.language !== this.hass?.language || previous.entities !== this.hass?.entities || previous.states[this.config.entity] !== this.hass?.states[this.config.entity] || event !== void 0 && previous.states[event] !== this.hass?.states[event];
  }
  /** Works out the rows, and forgets an opened row whose warning has gone, so it can't come back open by itself. */
  willUpdate() {
    const entity = this.config ? this.hass?.states[this.config.entity] : void 0;
    const now = Date.now();
    const shown = isWarningsSensor(entity) ? visibleWarnings(entity.attributes.warnings, now) : [];
    const keys = rowKeys(shown);
    const event = this.readHistory();
    const latest = event ? this.hass?.states[event] : void 0;
    const rows = latest ? [...this.history, { s: latest.state, a: latest.attributes }] : this.history;
    const past = event ? pastWarnings(rows, now, PAST_COUNT) : [];
    const pastKeys = new Map(
      [...rowKeys(past.map(({ warning }) => ({ warning, active: false })))].map(([warning, key]) => [warning, `past:${key}`])
    );
    if (this.opened !== void 0 && ![...keys.values(), ...pastKeys.values()].includes(this.opened)) {
      this.focusRows = this.renderRoot instanceof ShadowRoot && this.renderRoot.activeElement?.closest(".overlay, dialog.look-dialog") != null;
      this.opened = void 0;
      this.stopFollowing();
    }
    this.list = { now, shown, keys, past, pastKeys };
  }
  /**
   * Reads the event entity's history of the last days when the card first has it and after each new event, and returns
   * the event entity, none when the warnings that have ended are turned off or it isn't found. Another place's history
   * is let go at once. A history that can't be read, such as with the recorder left out, shows none, and is tried again
   * at the card's next update.
   */
  readHistory() {
    const hass = this.hass;
    const event = hass && this.config && this.config.show_past !== false ? eventEntity(hass, this.config.entity) : void 0;
    const read2 = event ? `${event}|${hass?.states[event]?.state}` : void 0;
    if (read2 === this.historyRead) {
      return event;
    }
    const fired = this.historyRead !== void 0 && event === this.historyEvent;
    if (event !== this.historyEvent) {
      this.history = [];
      this.historyEvent = event;
    }
    this.historyRead = read2;
    clearTimeout(this.historyTimer);
    if (!event || !read2 || !hass?.callWS) {
      return event;
    }
    this.fetchHistory(event, read2);
    if (fired || Date.now() - Date.parse(hass.states[event]?.state ?? "") < WRITTEN_MS) {
      this.historyTimer = setTimeout(() => this.fetchHistory(event, read2), WRITTEN_MS);
    }
    return event;
  }
  fetchHistory(event, read2) {
    this.hass.callWS({
      type: "history/history_during_period",
      start_time: new Date(Date.now() - PAST_DAYS * 864e5).toISOString(),
      entity_ids: [event],
      minimal_response: false,
      no_attributes: false,
      significant_changes_only: false
    }).then(
      (result) => {
        if (this.historyRead === read2) {
          this.history = result[event] ?? [];
        }
      },
      (error) => {
        if (!this.historyFailed) {
          console.warn("fmi-warnings-card: couldn't read the warnings that have ended", error);
          this.historyFailed = true;
        }
        if (this.historyRead === read2) {
          this.historyRead = void 0;
        }
      }
    );
  }
  render() {
    if (!this.hass || !this.config) {
      return A;
    }
    if (this.config.layout === "line") {
      return this.renderLine();
    }
    const held = !!this.heightStyle();
    const trouble = this.trouble();
    const header = this.header(trouble !== void 0);
    const classes = [held ? "held" : "follows", this.sliding ? "sliding look-sliding" : "", header === A ? "" : "titled"].filter(Boolean).join(" ");
    return b2`
            <ha-card class=${classes} style=${this.cardStyle()}>
                ${header} ${trouble ?? this.content(held)} ${held ? this.overlay() : A}
            </ha-card>
        `;
  }
  /** Why there is nothing to show: no sensor chosen, or one that is missing, has no data or is of another kind. */
  trouble() {
    const beside = this.config?.layout === "line";
    const id = this.config.entity;
    const entity = this.hass?.states[id];
    if (!id) {
      return problem("setup", this.text("common.no_entity"), { beside });
    }
    if (!entity) {
      return problem("missing", this.text("common.not_found"), { ids: [id], beside });
    }
    if (entity.state === "unavailable" || entity.state === "unknown") {
      return problem("unavailable", this.text("common.unavailable"), { beside });
    }
    return isWarningsSensor(entity) ? void 0 : problem("missing", this.text("common.not_warnings"), { ids: [id], beside });
  }
  /** The icon and the title, none without both. Over a problem only those that the configuration itself has. */
  header(inTrouble) {
    const title = (this.config?.title ?? (inTrouble ? "" : this.text("common.title"))).trim();
    const disc = this.disc(inTrouble);
    return title || disc !== A ? b2`<div class="look-header">
                  ${disc}
                  <h1 class="look-title" title=${title}>${title}</h1>
              </div>` : A;
  }
  /**
   * The icon, the same in both layouts: the type of the warning that matters most, dimmed while it is still to come, or a
   * check with none, unless the user has chosen one, and in that warning's colour unless the user has turned it off. A
   * problem has no warning to go by, so it leaves only the user's own icon, with no colour.
   */
  disc(inTrouble) {
    const custom = iconModeOf(this.config) === "custom";
    const first = this.foremost();
    const picture = custom ? this.config.icon : inTrouble ? void 0 : first ? icon(first.warning) : QUIET_ICON;
    if (!picture) {
      return A;
    }
    const colored = !inTrouble && this.config.icon_color !== false;
    const color = first ? LEVEL_COLORS[first.warning.level].background : QUIET_COLOR;
    return b2`<span
            class="look-disc ${colored && first && !first.active ? "l-upcoming" : ""}"
            style=${colored ? `--look-state:${color}` : A}
            ><ha-icon icon=${picture}></ha-icon
        ></span>`;
  }
  /** The warning that matters most: the most severe in force, else the next to start. */
  foremost() {
    const { shown } = this.list;
    const severity = ({ warning }) => LEVELS.indexOf(warning.level);
    const inForce = shown.filter(({ active }) => active);
    return inForce.length ? inForce.reduce((best, item) => severity(item) > severity(best) ? item : best) : shown[0];
  }
  updated() {
    const card = this.renderRoot.querySelector("ha-card");
    if (card && this.isConnected) {
      this.resizes?.observe(card);
      this.measureSoon();
      markBar(this, this.renderRoot.querySelector(".look-scroll"));
    }
    if (this.config?.layout === "line" && this.opened !== void 0) {
      this.openDialog();
    }
    if (this.focusOverlay) {
      this.focusOverlay = false;
      this.renderRoot.querySelector(".overlay .close")?.focus();
    }
    if (this.focusRows) {
      this.focusRows = false;
      this.renderRoot.querySelector(this.config?.layout === "line" ? "ha-card" : ".summary")?.focus();
    }
  }
  /**
   * The line: the warning that matters most, dimmed while it is still to come, with its time and how many more there are.
   * With none, that there are none and the latest that has ended.
   */
  renderLine() {
    const trouble = this.trouble();
    const disc = this.disc(trouble !== void 0);
    if (trouble) {
      this.lineKey = void 0;
      return this.line(disc, trouble, []);
    }
    const { now, shown, past } = this.list;
    const first = this.foremost();
    if (!first) {
      const latest = past[0];
      this.lineKey = latest ? this.list.pastKeys.get(latest.warning) : void 0;
      return this.line(
        disc,
        b2`<span class="look-line-main l-quiet">${this.text("common.no_warnings")}</span>`,
        latest ? [{ long: `${latest.warning.event} ${this.ended(latest, now)}` }] : []
      );
    }
    const { warning, active } = first;
    this.lineKey = this.list.keys.get(warning);
    const start = active || warning.onset === null ? this.text("common.now") : this.moment(warning.onset, now).split(" ")[0];
    const others = shown.length - 1;
    return this.line(
      disc,
      b2`<span class="visually-hidden">${this.text(`levels.${warning.level}`)}</span>
                <span class="look-line-main ${active ? "" : "l-upcoming"}" title=${warning.event}>${warning.event}</span>`,
      [
        { long: this.period(warning, active, now), icon: "mdi:clock-outline", short: start },
        ...others > 0 ? [{ long: this.text("line.more", { n: String(others) }), icon: "mdi:plus", short: others }] : []
      ]
    );
  }
  /** The line's card, which opens its warning at the card when it has one to open. */
  line(disc, main, parts) {
    const classes = ["as-line", "look-line", `look-fit-${this.lineFit.rest}`, this.lineKey ? "l-tap" : ""];
    const key = this.lineKey;
    const open = () => this.opened === key ? this.openDialog() : this.opened = key;
    return b2`<ha-card
                class=${classes.join(" ")}
                role=${key ? "button" : A}
                tabindex=${key ? "0" : A}
                aria-haspopup=${key ? "dialog" : A}
                @click=${() => key && open()}
                @keydown=${(event) => {
      if (key && (event.key === "Enter" || event.key === " ")) {
        event.preventDefault();
        open();
      }
    }}
                >${disc} ${main} ${lineRest(parts, this.lineFit)}</ha-card
            >${this.overlay(true)}`;
  }
  /**
   * Opens the line's dialog once drawn, over the card: as wide as the card, or 320 px on a narrower one, from the card's
   * top, or ending at its bottom where there is no room under it. It follows the card while the page scrolls.
   */
  openDialog() {
    const dialog = this.renderRoot.querySelector("dialog.look-dialog");
    if (!dialog || dialog.open) {
      return;
    }
    dialog.showModal();
    this.place();
    window.addEventListener("resize", this.place);
    window.addEventListener("scroll", this.place, true);
    dialog.querySelector(".close")?.focus();
  }
  stopFollowing() {
    window.removeEventListener("resize", this.place);
    window.removeEventListener("scroll", this.place, true);
  }
  /** The timeline in a band of its own over the list, the warnings' rows and those that have ended, which scrolls when it is long. */
  content(held) {
    const { now, shown, keys, past, pastKeys } = this.list;
    const covered = held && this.opened !== void 0;
    const ended = past.length ? b2`<div class="past">
                  <div class="past-label">${this.text("common.past")}</div>
                  <div class="rows">
                      ${c4(
      past,
      ({ warning }) => pastKeys.get(warning),
      (item) => this.row({ warning: item.warning, active: false }, pastKeys.get(item.warning), now, held, item)
    )}
                  </div>
              </div>` : A;
    if (!shown.length) {
      return b2`<div class="empty">${nothingToShow(QUIET_ICON, this.text("common.no_current_warnings"))}</div>
                ${past.length ? b2`<div class="body look-scroll" ?inert=${covered}>${ended}</div>` : A}`;
    }
    const timeline2 = this.config?.show_timeline === false ? A : this.timeline(shown, now, keys, held);
    const rows = b2`<div class="rows">
            ${c4(
      shown,
      ({ warning }) => keys.get(warning),
      (item) => this.row(item, keys.get(item.warning), now, held)
    )}
        </div>`;
    return b2`${timeline2 === A ? A : b2`<div class="band">${timeline2}</div>`}
            <div class="body look-scroll" ?inert=${covered}>${rows}${ended}</div>`;
  }
  /**
   * Today and the next two days, a bar per warning in lanes they share when they follow each other, and a line at now.
   * Held with too little room for the list under them, the lanes share the room of one, so the timeline is the same height
   * whatever the warnings: two lanes are bars with an icon, more are thin bars alone.
   */
  timeline(shown, now, keys, held) {
    const { days, now: at, bars, lanes } = timeline(shown, now, this.language(), this.timeZone());
    if (!bars.length) {
      return A;
    }
    const packed = held && !this.roomy && lanes > 1 ? `packed ${lanes > 2 ? "thin" : ""}` : "";
    return b2`
            <div class="timeline" aria-hidden="true">
                <div class="now-label" style="left:${at}%">${this.text("common.now")}</div>
                <div class="lanes ${packed}" style="--lane: ${LANE_PX / lanes}px">
                    ${days.slice(1).map(({ left }) => b2`<span class="midnight" style="left:${left}%"></span>`)}
                    <span class="now" style="left:${at}%"></span>
                    ${Array.from(
      { length: lanes },
      (_2, lane) => b2`<div class="lane">
                                ${bars.filter((bar) => bar.lane === lane).map(({ warning, left, width }) => {
        const colors = LEVEL_COLORS[warning.level];
        return b2`<div
                                            class="bar"
                                            style="left:min(${left}%, calc(100% - 22px));width:${width}%;background:${colors.background};color:${colors.text}"
                                            title="${warning.event}"
                                            @click=${() => this.show(keys.get(warning))}
                                        >
                                            <ha-icon icon="${icon(warning)}"></ha-icon><span class="label">${this.typeName(warning)}</span>
                                        </div>`;
      })}
                            </div>`
    )}
                </div>
                <div class="days">${days.map(({ label, left }) => b2`<span style="left:${left}%">${label}</span>`)}</div>
            </div>
        `;
  }
  /**
   * A warning's row, its details under it once opened, or held to a height, over the card. `past` is the warning that has
   * ended or was cancelled that the row is for.
   */
  row({ warning, active }, key, now, held, past) {
    const open = this.opened === key;
    const color = LEVEL_COLORS[warning.level].background;
    const level = this.text(`levels.${warning.level}`);
    return b2`
            <div class="row ${active || past ? "" : "upcoming"}" data-key=${key}>
                <span class="stripe" style="background:${color}"></span>
                <div class="row-body">
                    <button
                        class="summary"
                        aria-expanded="${held ? A : open}"
                        aria-haspopup=${held ? "dialog" : A}
                        @click=${() => this.toggle(key)}
                    >
                        <ha-icon icon="${icon(warning)}" style="color:${color}"></ha-icon>
                        <span class="visually-hidden">${level}</span>
                        <span class="text">
                            <span class="name" title=${warning.event}>${warning.event}</span>
                            <span class="time">${past ? this.ended(past, now) : this.period(warning, active, now)}</span>
                        </span>
                        <span class="chev-end"><ha-icon class="chevron" icon="mdi:chevron-right"></ha-icon></span>
                    </button>
                    ${held ? A : b2`<div class="expander ${open ? "open" : ""}" ?inert=${!open} @transitionend=${this.opening}>
                                  <div class="clip">${this.details(warning, level)}</div>
                              </div>`}
                </div>
            </div>
        `;
  }
  details(warning, level) {
    return b2`<div class="details">
            <div class="level">${level}</div>
            ${warning.description ? b2`<div>${warning.description}</div>` : A}
            ${warning.impacts ? b2`<div class="impacts">${warning.impacts}</div>` : A}
            ${typeof warning.probability === "number" ? b2`<div class="probability">${this.text("common.probability", { value: String(warning.probability) })}</div>` : A}
        </div>`;
  }
  /**
   * The opened warning over a held card, under its title, its details scrolling inside it when they are long. For the
   * line, the same in a dialog at the card.
   */
  overlay(inDialog = false) {
    const { now, shown, keys, past, pastKeys } = this.list;
    const current = shown.find(({ warning: warning2 }) => keys.get(warning2) === this.opened);
    const ended = current ? void 0 : past.find(({ warning: warning2 }) => pastKeys.get(warning2) === this.opened);
    const warning = current?.warning ?? ended?.warning;
    if (!warning) {
      return A;
    }
    const color = LEVEL_COLORS[warning.level].background;
    const level = this.text(`levels.${warning.level}`);
    const time = ended ? this.ended(ended, now) : this.period(warning, current.active, now);
    const content = b2`<div class="overlay-head">
                <span class="stripe" style="background:${color}"></span>
                <ha-icon icon="${icon(warning)}" style="color:${color}"></ha-icon>
                <span class="overlay-title">
                    <span class="name" title=${warning.event}>${warning.event}</span>
                    <span class="time">${time}</span>
                </span>
                <button
                    class="close"
                    aria-label=${this.text("common.close")}
                    @click=${(event) => inDialog ? event.currentTarget.closest("dialog")?.close() : this.close()}
                >
                    <ha-icon icon="mdi:close"></ha-icon>
                </button>
            </div>
            <div class="overlay-body look-scroll">${this.details(warning, level)}</div>`;
    if (inDialog) {
      return b2`<dialog
                class="look-dialog"
                aria-label=${warning.event}
                @close=${this.dialogClosed}
                @pointerdown=${closeBeside}
                @click=${closeBeside}
            >
                ${content}
            </dialog>`;
    }
    return b2`<div class="overlay" role="dialog" aria-label=${warning.event} tabindex="-1" @keydown=${this.overlayKey}>
            ${content}
        </div>`;
  }
  /** Closes the overlay, and gives the focus back to the row it was opened from. */
  close() {
    const key = this.opened;
    this.opened = void 0;
    void this.updateComplete.then(
      () => [...this.renderRoot.querySelectorAll(".row")].find((row) => row.dataset.key === key)?.querySelector(".summary")?.focus()
    );
  }
  /** "päättyi ti 9.00" for a warning that has ended, "peruttu, ti 6.00" with its start for one that was cancelled. */
  ended({ warning, cancelled }, now) {
    if (cancelled) {
      const start = warning.onset ?? warning.expires;
      return start === null ? this.text("common.cancelled_untimed") : this.text("common.cancelled", { time: this.moment(start, now) });
    }
    return this.text("common.ended", { time: this.moment(warning.expires, now) });
  }
  /** "nyt – ti 3.00" for a warning in force, "ti 6.00 – ti 12.00" for one coming up, "from …" for one with no end. */
  period(warning, active, now) {
    const start = active || warning.onset === null ? this.text("common.now") : this.moment(warning.onset, now);
    return warning.expires === null ? this.text("common.from", { start }) : this.text("common.period", { start, end: this.moment(warning.expires, now) });
  }
  moment(time, now) {
    return moment(time, now, this.language(), this.timeZone(), this.hour12());
  }
  /** The user's choice of clock in their profile. "language" leaves it to the language. */
  hour12() {
    switch (this.hass?.locale?.time_format) {
      case "12":
        return true;
      case "24":
        return false;
      case "system":
        return formatter(void 0, { hour: "numeric" }).resolvedOptions().hour12;
      default:
        return void 0;
    }
  }
  /** A short name for a bar on the timeline. A type FMI adds later has none, and goes by the warning's own name. */
  typeName(warning) {
    const key = `types.${warning.type}`;
    const name = translate(this.language(), key);
    return name === key ? warning.event : name;
  }
  toggle(key) {
    if (this.heightStyle()) {
      this.opened = key;
      this.focusOverlay = true;
      return;
    }
    this.opened = this.opened === key ? void 0 : key;
    this.revealing = this.opened;
    this.sliding = true;
    clearTimeout(this.slideTimer);
    this.slideTimer = setTimeout(() => this.sliding = false, 1e3);
  }
  /** A bar tapped on the timeline opens its row, which is then brought into view. One already open has no opening to wait for. */
  show(key) {
    if (this.opened !== key || this.heightStyle()) {
      this.toggle(key);
      return;
    }
    scrollTo([...this.renderRoot.querySelectorAll(".row")].find((element) => element.dataset.key === key));
  }
  heightStyle() {
    return heightStyle(this.config ?? {}, this.layout);
  }
  measureSoon() {
    cancelAnimationFrame(this.frame ?? 0);
    this.frame = requestAnimationFrame(() => this.config?.layout === "line" ? this.fitLine() : this.fillRows());
  }
  /** Measures the line, as `measureLine()` says. */
  fitLine() {
    const fit = measureLine(this.renderRoot, this.lineFit);
    if (fit.rest !== this.lineFit.rest || fit.label !== this.lineFit.label) {
      this.lineFit = fit;
    }
  }
  /**
   * Following its content in a sections view, the card ends on a whole row, so the cards under it stay on the rows. What
   * that leaves over goes to the list when it scrolls, and otherwise stays at the card's end. A row sliding open or shut
   * counts as it will be when the slide ends, so the card slides there with it rather than a row at a time.
   */
  fillRows() {
    const card = this.renderRoot.querySelector("ha-card");
    if (!card) {
      return;
    }
    if (card.querySelector(":scope > .look-message")) {
      setSpare(card, 0, { gaps: 0, lines: 0 });
      card.style.minHeight = "";
      if (this.layout === "grid" && !this.heightStyle()) {
        card.style.minHeight = `${wholeRows(card.getBoundingClientRect().height - SLACK_PX2)}px`;
      }
      return;
    }
    const body = card.querySelector(":scope > .body");
    const box = card.getBoundingClientRect();
    const style = getComputedStyle(card);
    const foot = px(style.paddingBottom) + px(style.borderBottomWidth);
    const parts = [...card.children].filter((part) => part.matches(".look-header, .band, .empty, .body"));
    const gapsAbove = Math.max(body ? parts.indexOf(body) : parts.length - 1, 0);
    const gapsInside = body?.querySelector(":scope > .rows + .past") ? 1 : 0;
    const lines = body?.querySelectorAll(".summary").length ?? 0;
    const spare = { gaps: gapsAbove + gapsInside, lines };
    const grow = px(card.style.getPropertyValue("--grow"));
    const above = gapsAbove * grow;
    const inside = gapsInside * grow + lines * px(card.style.getPropertyValue("--row-grow"));
    const end = body ? body.lastElementChild?.getBoundingClientRect().bottom ?? box.top : parts.at(-1)?.getBoundingClientRect().bottom ?? box.top;
    const last = end - (body ? inside : above);
    if (this.layout !== "grid" || this.heightStyle()) {
      card.style.minHeight = "";
      body?.style.removeProperty("max-height");
      if (!this.heightStyle()) {
        setSpare(card, 0, spare);
        return;
      }
      this.fitLanes(body, above, inside);
      if (!body) {
        setSpare(card, box.bottom - foot - last, spare);
        return;
      }
      const bodyBox2 = body.getBoundingClientRect();
      const content = body.scrollHeight > body.clientHeight ? body.scrollHeight - inside : last - bodyBox2.top;
      setSpare(card, bodyBox2.height + above - content, spare);
      return;
    }
    if (!body) {
      const height = wholeRows(last - box.top + foot - SLACK_PX2);
      card.style.minHeight = `${height}px`;
      setSpare(card, height - (last - box.top + foot), spare);
      return;
    }
    const bodyBox = body.getBoundingClientRect();
    const tall = (body.scrollHeight > body.clientHeight ? body.scrollHeight : bodyBox.height) + slideLeft(body) - inside;
    const rest = bodyBox.top - box.top + foot - above;
    const fill = filledHeights(rest, tall, listHeight(this.config ?? {}));
    card.style.minHeight = `${fill.card}px`;
    if (fill.list === void 0) {
      body.style.maxHeight = "none";
      setSpare(card, fill.card - rest - tall, spare);
    } else {
      body.style.maxHeight = `${fill.list}px`;
      setSpare(card, 0, spare);
    }
  }
  /**
   * Held, the timeline's lanes get their full height when the list still shows all of its rows under them, and share one
   * lane's height otherwise. The room is counted as it would be packed, so the answer doesn't change with the choice, and
   * without what the gaps have grown by above the list and inside it.
   */
  fitLanes(body, above, inside) {
    const lanes = this.renderRoot.querySelectorAll(".lanes > .lane").length;
    if (!body || lanes < 2) {
      return;
    }
    const packing = (lanes - 1) * LANE_PX;
    const bodyBox = body.getBoundingClientRect();
    const content = (body.scrollHeight > body.clientHeight ? body.scrollHeight : (body.lastElementChild?.getBoundingClientRect().bottom ?? bodyBox.top) - bodyBox.top) - inside;
    const packedRoom = bodyBox.height + above + (this.roomy ? packing : 0);
    const roomy = content - SLACK_PX2 <= packedRoom - packing;
    if (roomy !== this.roomy) {
      this.roomy = roomy;
    }
  }
  /** The card's inline style: the height it is held to, or the most its list takes while it follows its content. */
  cardStyle() {
    return this.heightStyle() || `--list: ${listHeight(this.config ?? {})}px`;
  }
  timeZone() {
    return this.hass?.locale?.time_zone === "server" ? this.hass.config?.time_zone : void 0;
  }
  /** A text in the viewer's language, with `{name}` in it replaced, so a translation can put the value where it reads right. */
  text(key, values = {}) {
    return translate(this.language(), key).replace(/\{(\w+)\}/g, (match, name) => values[name] ?? match);
  }
  language() {
    return this.hass?.locale?.language ?? this.hass?.language ?? browserLanguage();
  }
  static get styles() {
    return [
      lookScroll,
      lookHeader,
      lookLine,
      lookDialog,
      lookMessage,
      i`
                :host {
                    display: block;
                    height: 100%;
                    container-type: inline-size;
                }

                /*
                 * The card's host is the container its layout measures, so it follows its own width, in a sections view or
                 * not, and every width rule asks the same box. The title and the timeline's band stay, and only the list
                 * under them scrolls. Held to rows or a height, an opened warning covers the card under its title, and the
                 * card is never lower than its title, the band and a row. Clipped, not hidden, which would make the card a
                 * scroller that bringing a row into view could scroll out of place. Positioned, for the overlay.
                 */
                ha-card {
                    /* ha-card's own transition covers every property, so a change in the rows filled would animate. Only a slide does. */
                    transition: none;
                    position: relative;
                    overflow: clip;
                    box-sizing: border-box;
                    height: 100%;
                    display: flex;
                    flex-direction: column;
                    --look-pad: 16px;
                    padding: var(--look-pad);
                    font-variant-numeric: tabular-nums;
                }

                @container (max-width: 399px) {
                    ha-card {
                        --look-pad: 12px;
                    }
                }

                /* The card's height follows a row's slide, instead of moving on Home Assistant's own transition. */
                ha-card.sliding {
                    transition: min-height var(--ha-animation-duration-normal, 250ms) ease;
                }

                ha-card > * {
                    flex: none;
                }

                /*
                 * Never sideways, where a turning chevron would otherwise flash a scrollbar for a moment. It reaches out over
                 * the card's padding at its start too, so its clipped edges don't cut a row's highlight, which reaches past
                 * the row's start. Its end is the shared scroller's.
                 */
                ha-card > .body {
                    margin-inline-start: calc(-1 * var(--look-pad));
                    padding-inline-start: var(--look-pad);
                    flex: 1 1 auto;
                    min-height: 0;
                    overflow-x: hidden;
                }

                /* Following its content, the list is as tall as its rows, up to the height the config gives it. */
                ha-card.follows > .body {
                    flex: 0 1 auto;
                    max-height: var(--list);
                }

                /* The shared header's title is a heading here, without a heading's margins. */
                h1.look-title {
                    margin: 0;
                }

                /* As high as a warning's row, so the card keeps to its rows. */
                .empty {
                    display: flex;
                    align-items: center;
                    min-height: 32px;
                }

                /* In a narrow card the text wraps. */
                .empty > .look-message {
                    flex: 0 1 auto;
                }

                /* The icon's circle is drawn 2px inside its box, so the box moves left to line the circle up with the title. */
                .empty ha-icon {
                    margin-inline-start: -2px;
                    color: var(--success-color, #43a047);
                }

                /* Under a header with an icon, it is centred on the header's icon, and the text starts where the title does. */
                .look-header:has(.look-disc) ~ .empty ha-icon {
                    margin-inline: 6px;
                }

                /*
                 * The gaps between the parts grow by --grow while the content leaves room under it. The list keeps apart from
                 * the timeline and the warnings that have ended from the line, even with no room left over.
                 */
                ha-card > .look-header ~ .band,
                ha-card > .look-header ~ .empty,
                ha-card > .look-header ~ .body {
                    margin-top: var(--grow, 0px);
                }

                ha-card > .band + .body,
                ha-card > .empty + .body {
                    margin-top: calc(8px + var(--grow, 0px));
                }

                /* The label at now and the days make one step, each lane another. */
                .timeline {
                    position: relative;
                    padding-top: 16px;
                }

                .now-label {
                    position: absolute;
                    top: 0;
                    transform: translateX(-50%);
                    font-size: 11px;
                    line-height: 14px;
                    color: var(--primary-text-color);
                }

                .lanes {
                    position: relative;
                }

                .lane {
                    position: relative;
                    height: 32px;
                }

                .midnight,
                .now {
                    position: absolute;
                    top: 0;
                    bottom: 0;
                }

                .midnight {
                    width: 1px;
                    background: var(--divider-color);
                }

                /* Behind the bars, which come after it. */
                .now {
                    width: 2px;
                    margin-left: -1px;
                    background: var(--primary-text-color);
                    opacity: 0.7;
                }

                .now-label,
                .now {
                    pointer-events: none;
                }

                .bar {
                    position: absolute;
                    cursor: pointer;
                    top: 5px;
                    box-sizing: border-box;
                    min-width: 22px;
                    height: 22px;
                    display: flex;
                    flex-wrap: wrap;
                    align-items: center;
                    column-gap: 4px;
                    padding: 0 3px;
                    border-radius: 6px;
                    font-size: 12px;
                    line-height: 22px;
                    white-space: nowrap;
                    overflow: hidden;
                }

                .bar ha-icon {
                    --mdc-icon-size: 16px;
                    flex: none;
                    width: 16px;
                    height: 22px;
                    display: inline-flex;
                    align-items: center;
                }

                /* A label that doesn't fit whole wraps to a second line, which the bar's height hides, leaving the icon alone. */
                .bar .label {
                    flex: none;
                }

                /* On a card narrower than 434 px, 400 inside its padding, the bars are too short to name. The rows say what each is. */
                @container (max-width: 433px) {
                    .bar .label {
                        display: none;
                    }
                }

                /* Held, the lanes share one lane's step: two are bars with a small icon, more are thin bars alone. */
                .lanes.packed .lane {
                    height: var(--lane);
                }

                .lanes.packed .bar {
                    top: 1px;
                    height: calc(var(--lane) - 2px);
                    border-radius: 4px;
                    line-height: normal;
                }

                .lanes.packed .bar .label {
                    display: none;
                }

                .lanes.packed .bar ha-icon {
                    --mdc-icon-size: 12px;
                    width: 12px;
                    height: 14px;
                }

                .lanes.packed.thin .bar ha-icon {
                    display: none;
                }

                .days {
                    position: relative;
                    box-sizing: border-box;
                    height: 16px;
                    border-top: 1px solid var(--divider-color);
                    font-size: 12px;
                    line-height: 15px;
                    color: var(--secondary-text-color);
                }

                .days span {
                    position: absolute;
                    padding-left: 4px;
                }

                .row {
                    display: flex;
                    gap: 10px;
                }

                /* A line drawn between the rows, not a border, which would take a pixel off the step. */
                .row + .row {
                    box-shadow: inset 0 1px var(--divider-color);
                }

                .stripe {
                    flex: none;
                    width: 4px;
                    margin: calc(8px + var(--row-grow, 0px) / 2) 0;
                    border-radius: 2px;
                }

                .row-body {
                    flex: 1;
                    min-width: 0;
                }

                .summary {
                    position: relative;
                    isolation: isolate;
                    display: grid;
                    grid-template-columns: 24px minmax(0, 1fr) 15px;
                    align-items: center;
                    gap: 10px;
                    width: 100%;
                    padding: calc(4px + var(--row-grow, 0px) / 2) 0;
                    border: none;
                    background: none;
                    color: inherit;
                    font: inherit;
                    font-size: 14px;
                    text-align: left;
                    cursor: pointer;
                }

                /* Drawn inside, where the body's clipped edges can't cut it. */
                .summary:focus-visible {
                    outline: 2px solid var(--primary-color);
                    outline-offset: -2px;
                }

                /*
                 * The name and the time on one line while both fit whole, a row of 32 px with the summary's padding; the time
                 * moves under the name when they don't, on a line of its own just under it. Centred on the line, not on a
                 * shared baseline, which for the name's and the time's two sizes would add a pixel to it.
                 */
                .text {
                    display: flex;
                    flex-wrap: wrap;
                    align-items: center;
                    gap: 0 10px;
                    min-width: 0;
                    line-height: 24px;
                }

                /* One line, cut short when even a line of its own is too narrow. An opened row shows it whole. */
                .name {
                    flex: 1 1 auto;
                    min-width: 0;
                    overflow: hidden;
                    white-space: nowrap;
                    text-overflow: ellipsis;
                }

                .summary[aria-expanded="true"] .name {
                    white-space: normal;
                    overflow-wrap: anywhere;
                }

                .time {
                    font-size: 13px;
                    line-height: 16px;
                    color: var(--secondary-text-color);
                }

                /* The arrow is narrower than its icon, so the icon stands in a box that clips it, the arrow ending at the row's end. */
                .chev-end {
                    display: flex;
                    justify-content: flex-end;
                    width: 15px;
                    overflow: hidden;
                }

                .chevron {
                    --mdc-icon-size: 20px;
                    flex: none;
                    display: flex;
                    line-height: 0;
                    width: 20px;
                    height: 20px;
                    color: var(--secondary-text-color);
                    transition: transform var(--ha-animation-duration-normal, 250ms) ease;
                }

                .summary[aria-expanded="true"] .chevron {
                    transform: rotate(90deg);
                }

                /* Lit from 4 px before the stripe to 4 px past the chevron, under what it holds. */
                .summary::after {
                    content: "";
                    position: absolute;
                    z-index: -1;
                    inset: 2px -4px 2px -18px;
                    border-radius: 8px;
                }

                /* The scrollbar is 1 px out of the padding's middle, so it stays off a row's lit area. */
                @container (max-width: 399px) {
                    ha-card > .body {
                        --look-before-bar: 5px;
                    }
                }

                @media (hover: hover) {
                    .summary:hover::after {
                        background: color-mix(in srgb, var(--secondary-text-color) 12%, transparent);
                    }

                    .summary:hover .chevron {
                        color: var(--primary-text-color);
                    }

                    .bar:hover {
                        box-shadow: 0 0 0 3px color-mix(in srgb, var(--secondary-text-color) 12%, transparent);
                    }

                    .close:hover {
                        background: color-mix(in srgb, var(--secondary-text-color) 12%, transparent);
                        color: var(--primary-text-color);
                    }

                    .l-tap:hover {
                        background: color-mix(in srgb, var(--secondary-text-color) 12%, transparent);
                    }
                }

                .upcoming .summary ha-icon,
                .upcoming .name,
                .l-upcoming {
                    opacity: 0.75;
                }

                .look-line-main.l-quiet {
                    color: var(--success-color, #43a047);
                }

                .l-tap {
                    cursor: pointer;
                }

                .l-tap:focus-visible {
                    outline: 2px solid var(--primary-color);
                    outline-offset: -2px;
                }

                /* The line's warning, opened over the card in the top layer, where no column or card clips it. */
                .look-dialog {
                    padding: 4px 16px 16px;
                }

                /*
                 * The warnings that have ended are a panel under the rest, named on its first line and dimmed. A lit row keeps
                 * 4 px from the panel's sides and bottom, and the name as much room under it, to the first lit row, as over it.
                 */
                .past {
                    padding: 0 8px 2px;
                    border-radius: 10px;
                    background: color-mix(in srgb, var(--secondary-text-color) 6%, transparent);
                }

                .rows + .past {
                    margin-top: calc(10px + var(--grow, 0px));
                }

                /*
                 * The bar starts and ends where the rows' text does, 4 px inside the first and last rows and more as they grow, and is level with
                 * the edge of the panel of warnings that have ended where that panel starts or ends the list.
                 */
                .body::-webkit-scrollbar-track {
                    margin-block: calc(4px + var(--row-grow, 0px) / 2);
                }

                .body:has(> .past:first-child)::-webkit-scrollbar-track {
                    margin-top: 0;
                }

                .body:has(> .past:last-child)::-webkit-scrollbar-track {
                    margin-bottom: 0;
                }

                .past-label {
                    padding: 10px 0 8px;
                    font-size: 14px;
                    font-weight: 600;
                    line-height: 20px;
                }

                .past .summary::after {
                    right: -4px;
                }

                .past .stripe,
                .past .summary > ha-icon,
                .past .name,
                .past .time {
                    opacity: 0.55;
                }

                /*
                 * Under the title, or over the whole card without one, its details scrolling when they are long. Focusable only
                 * so a click on its text keeps the focus, and Escape, inside it, so it has no ring of its own.
                 */
                .overlay {
                    outline: none;
                    position: absolute;
                    inset: 0;
                    display: flex;
                    flex-direction: column;
                    padding: var(--look-pad);
                    /* The card's own background laid over the page's, so the overlay looks like the card but hides what is under it. */
                    background:
                        linear-gradient(
                            var(--ha-card-background, var(--card-background-color, #fff)),
                            var(--ha-card-background, var(--card-background-color, #fff))
                        ),
                        var(--primary-background-color, #fff);
                    animation: overlay-in var(--ha-animation-duration-normal, 250ms) ease;
                }

                ha-card.titled .overlay {
                    top: calc(var(--look-pad) + 32px);
                    padding-top: 8px;
                }

                /* The line under the title, clear of the title's icon. The overlay starts above it, to hide what is under the gap. */
                ha-card.titled .overlay::before {
                    content: "";
                    position: absolute;
                    inset: 7px 0 auto;
                    height: 1px;
                    background: var(--divider-color);
                }

                @keyframes overlay-in {
                    from {
                        opacity: 0;
                        transform: translateY(8px);
                    }
                }

                @media (prefers-reduced-motion: reduce) {
                    .overlay {
                        animation: none;
                    }
                }

                .overlay-head {
                    flex: none;
                    display: flex;
                    align-items: center;
                    gap: 10px;
                    min-height: 48px;
                    padding-right: 4px;
                }

                .overlay-head .stripe {
                    align-self: stretch;
                    margin: 10px 0;
                }

                .overlay-title {
                    flex: 1;
                    display: flex;
                    flex-direction: column;
                    min-width: 0;
                }

                .overlay-title .name {
                    font-weight: var(--ha-font-weight-medium, 500);
                    line-height: 20px;
                }

                .overlay-title .time {
                    line-height: 18px;
                }

                .close {
                    flex: none;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    width: 40px;
                    height: 40px;
                    padding: 0;
                    border: none;
                    border-radius: 50%;
                    background: none;
                    color: var(--secondary-text-color);
                    cursor: pointer;
                }

                .close:focus-visible {
                    outline: 2px solid var(--primary-color);
                    outline-offset: -2px;
                }

                .overlay-body {
                    flex: 1 1 auto;
                    min-height: 0;
                }

                /* The details are always there, folded to nothing and inert while the row is closed, so opening can slide. */
                .expander {
                    display: grid;
                    grid-template-rows: 0fr;
                    transition: grid-template-rows var(--ha-animation-duration-normal, 250ms) ease;
                }

                .expander.open {
                    grid-template-rows: 1fr;
                }

                .clip {
                    min-height: 0;
                    overflow: hidden;
                }

                /* Over in a moment rather than not at all, so the row is still brought into view when it ends. */
                @media (prefers-reduced-motion: reduce) {
                    .expander,
                    .chevron,
                    ha-card.sliding {
                        transition-duration: 1ms;
                    }
                }

                .details {
                    display: grid;
                    gap: 4px;
                    padding: 0 0 10px 34px;
                    font-size: 13px;
                    line-height: 1.4;
                    overflow-wrap: anywhere;
                }

                .visually-hidden {
                    position: absolute;
                    width: 1px;
                    height: 1px;
                    overflow: hidden;
                    clip-path: inset(50%);
                    white-space: nowrap;
                }

                .level {
                    font-weight: var(--ha-font-weight-medium, 500);
                }

                .impacts {
                    font-style: italic;
                    color: var(--secondary-text-color);
                }

                .probability {
                    color: var(--secondary-text-color);
                }
            `,
      fadeStyles
    ];
  }
};
__decorateClass([
  n4({ attribute: false })
], FmiWarningsCard.prototype, "hass", 2);
__decorateClass([
  n4({ attribute: false })
], FmiWarningsCard.prototype, "layout", 2);
__decorateClass([
  r5()
], FmiWarningsCard.prototype, "config", 2);
__decorateClass([
  r5()
], FmiWarningsCard.prototype, "opened", 2);
__decorateClass([
  r5()
], FmiWarningsCard.prototype, "history", 2);
__decorateClass([
  r5()
], FmiWarningsCard.prototype, "tick", 2);
__decorateClass([
  r5()
], FmiWarningsCard.prototype, "sliding", 2);
__decorateClass([
  r5()
], FmiWarningsCard.prototype, "lineFit", 2);
__decorateClass([
  r5()
], FmiWarningsCard.prototype, "roomy", 2);
function scrollTo(row) {
  const behavior = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false ? "auto" : "smooth";
  row?.scrollIntoView({ block: "nearest", behavior });
}
function minRows(config) {
  return config.show_timeline === false ? 2 : 3;
}
function slideLeft(body) {
  return [...body.querySelectorAll(".expander")].reduce((sum, expander) => {
    const end = expander.classList.contains("open") ? expander.querySelector(".details")?.getBoundingClientRect().height ?? 0 : 0;
    return sum + end - expander.getBoundingClientRect().height;
  }, 0);
}
function setSpare(card, room, { gaps, lines }) {
  const share = (left, count, most) => count > 0 && left > 0 ? Math.min(most, Math.floor(left / count * 64) / 64) : 0;
  const grow = share(room - 0.5, gaps, GROW_PX);
  const rowGrow = share(room - 0.5 - grow * gaps, lines, ROW_GROW_PX);
  for (const [name, value] of [
    ["--grow", grow],
    ["--row-grow", rowGrow]
  ]) {
    if (px(card.style.getPropertyValue(name)) !== value) {
      card.style.setProperty(name, `${value}px`);
    }
  }
}
function px(value) {
  return parseFloat(value) || 0;
}
function icon(warning) {
  return TYPE_ICONS[warning.type] ?? FALLBACK_ICON;
}
function rowKeys(shown) {
  const seen = /* @__PURE__ */ new Map();
  return new Map(
    shown.map(({ warning }) => {
      const areas2 = Array.isArray(warning.areas) ? warning.areas : [];
      const onset2 = warning.onset === null ? "" : Date.parse(warning.onset);
      const key = `${warning.type}|${warning.level}|${onset2}|${areas2.join(",")}`;
      const count = seen.get(key) ?? 0;
      seen.set(key, count + 1);
      return [warning, count ? `${key}#${count}` : key];
    })
  );
}
if (!customElements.get("fmi-warnings-card")) {
  console.info(
    `%c  FMI-WARNINGS-CARD 
%c  ${CARD_VERSION}    `,
    "color: orange; font-weight: bold; background: black",
    "color: white; font-weight: bold; background: dimgray"
  );
  const registry = window;
  registry.customCards = registry.customCards ?? [];
  registry.customCards.push({
    type: "fmi-warnings-card",
    name: translate(browserLanguage(), "common.name"),
    description: translate(browserLanguage(), "common.description"),
    documentationURL: "https://github.com/jesmak/fmi#warnings-card",
    preview: true
  });
  customElements.define("fmi-warnings-card", FmiWarningsCard);
}
export {
  FmiWarningsCard
};
