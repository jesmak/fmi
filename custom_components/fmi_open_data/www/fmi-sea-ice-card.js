/*! fmi-sea-ice-card 4.5.0 | MIT License */
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __decorateClass = (decorators, target, key, kind) => {
  var result = kind > 1 ? void 0 : kind ? __getOwnPropDesc(target, key) : target;
  for (var i5 = decorators.length - 1, decorator; i5 >= 0; i5--)
    if (decorator = decorators[i5])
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
  constructor(t3, e5, o6) {
    if (this._$cssResult$ = true, o6 !== s) throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");
    this.cssText = t3, this.t = e5;
  }
  get styleSheet() {
    let t3 = this.o;
    const s4 = this.t;
    if (e && void 0 === t3) {
      const e5 = void 0 !== s4 && 1 === s4.length;
      e5 && (t3 = o.get(s4)), void 0 === t3 && ((this.o = t3 = new CSSStyleSheet()).replaceSync(this.cssText), e5 && o.set(s4, t3));
    }
    return t3;
  }
  toString() {
    return this.cssText;
  }
};
var r = (t3) => new n("string" == typeof t3 ? t3 : t3 + "", void 0, s);
var i = (t3, ...e5) => {
  const o6 = 1 === t3.length ? t3[0] : e5.reduce((e6, s4, o7) => e6 + ((t4) => {
    if (true === t4._$cssResult$) return t4.cssText;
    if ("number" == typeof t4) return t4;
    throw Error("Value passed to 'css' function must be a 'css' function result: " + t4 + ". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.");
  })(s4) + t3[o7 + 1], t3[0]);
  return new n(o6, t3, s);
};
var S = (s4, o6) => {
  if (e) s4.adoptedStyleSheets = o6.map((t3) => t3 instanceof CSSStyleSheet ? t3 : t3.styleSheet);
  else for (const e5 of o6) {
    const o7 = document.createElement("style"), n5 = t.litNonce;
    void 0 !== n5 && o7.setAttribute("nonce", n5), o7.textContent = e5.cssText, s4.appendChild(o7);
  }
};
var c = e ? (t3) => t3 : (t3) => t3 instanceof CSSStyleSheet ? ((t4) => {
  let e5 = "";
  for (const s4 of t4.cssRules) e5 += s4.cssText;
  return r(e5);
})(t3) : t3;

// node_modules/@lit/reactive-element/reactive-element.js
var { is: i2, defineProperty: e2, getOwnPropertyDescriptor: h, getOwnPropertyNames: r2, getOwnPropertySymbols: o2, getPrototypeOf: n2 } = Object;
var a = globalThis;
var c2 = a.trustedTypes;
var l = c2 ? c2.emptyScript : "";
var p = a.reactiveElementPolyfillSupport;
var d = (t3, s4) => t3;
var u = { toAttribute(t3, s4) {
  switch (s4) {
    case Boolean:
      t3 = t3 ? l : null;
      break;
    case Object:
    case Array:
      t3 = null == t3 ? t3 : JSON.stringify(t3);
  }
  return t3;
}, fromAttribute(t3, s4) {
  let i5 = t3;
  switch (s4) {
    case Boolean:
      i5 = null !== t3;
      break;
    case Number:
      i5 = null === t3 ? null : Number(t3);
      break;
    case Object:
    case Array:
      try {
        i5 = JSON.parse(t3);
      } catch (t4) {
        i5 = null;
      }
  }
  return i5;
} };
var f = (t3, s4) => !i2(t3, s4);
var b = { attribute: true, type: String, converter: u, reflect: false, useDefault: false, hasChanged: f };
Symbol.metadata ?? (Symbol.metadata = /* @__PURE__ */ Symbol("metadata")), a.litPropertyMetadata ?? (a.litPropertyMetadata = /* @__PURE__ */ new WeakMap());
var y = class extends HTMLElement {
  static addInitializer(t3) {
    this._$Ei(), (this.l ?? (this.l = [])).push(t3);
  }
  static get observedAttributes() {
    return this.finalize(), this._$Eh && [...this._$Eh.keys()];
  }
  static createProperty(t3, s4 = b) {
    if (s4.state && (s4.attribute = false), this._$Ei(), this.prototype.hasOwnProperty(t3) && ((s4 = Object.create(s4)).wrapped = true), this.elementProperties.set(t3, s4), !s4.noAccessor) {
      const i5 = /* @__PURE__ */ Symbol(), h3 = this.getPropertyDescriptor(t3, i5, s4);
      void 0 !== h3 && e2(this.prototype, t3, h3);
    }
  }
  static getPropertyDescriptor(t3, s4, i5) {
    const { get: e5, set: r6 } = h(this.prototype, t3) ?? { get() {
      return this[s4];
    }, set(t4) {
      this[s4] = t4;
    } };
    return { get: e5, set(s5) {
      const h3 = e5?.call(this);
      r6?.call(this, s5), this.requestUpdate(t3, h3, i5);
    }, configurable: true, enumerable: true };
  }
  static getPropertyOptions(t3) {
    return this.elementProperties.get(t3) ?? b;
  }
  static _$Ei() {
    if (this.hasOwnProperty(d("elementProperties"))) return;
    const t3 = n2(this);
    t3.finalize(), void 0 !== t3.l && (this.l = [...t3.l]), this.elementProperties = new Map(t3.elementProperties);
  }
  static finalize() {
    if (this.hasOwnProperty(d("finalized"))) return;
    if (this.finalized = true, this._$Ei(), this.hasOwnProperty(d("properties"))) {
      const t4 = this.properties, s4 = [...r2(t4), ...o2(t4)];
      for (const i5 of s4) this.createProperty(i5, t4[i5]);
    }
    const t3 = this[Symbol.metadata];
    if (null !== t3) {
      const s4 = litPropertyMetadata.get(t3);
      if (void 0 !== s4) for (const [t4, i5] of s4) this.elementProperties.set(t4, i5);
    }
    this._$Eh = /* @__PURE__ */ new Map();
    for (const [t4, s4] of this.elementProperties) {
      const i5 = this._$Eu(t4, s4);
      void 0 !== i5 && this._$Eh.set(i5, t4);
    }
    this.elementStyles = this.finalizeStyles(this.styles);
  }
  static finalizeStyles(s4) {
    const i5 = [];
    if (Array.isArray(s4)) {
      const e5 = new Set(s4.flat(1 / 0).reverse());
      for (const s5 of e5) i5.unshift(c(s5));
    } else void 0 !== s4 && i5.push(c(s4));
    return i5;
  }
  static _$Eu(t3, s4) {
    const i5 = s4.attribute;
    return false === i5 ? void 0 : "string" == typeof i5 ? i5 : "string" == typeof t3 ? t3.toLowerCase() : void 0;
  }
  constructor() {
    super(), this._$Ep = void 0, this.isUpdatePending = false, this.hasUpdated = false, this._$Em = null, this._$Ev();
  }
  _$Ev() {
    this._$ES = new Promise((t3) => this.enableUpdating = t3), this._$AL = /* @__PURE__ */ new Map(), this._$E_(), this.requestUpdate(), this.constructor.l?.forEach((t3) => t3(this));
  }
  addController(t3) {
    (this._$EO ?? (this._$EO = /* @__PURE__ */ new Set())).add(t3), void 0 !== this.renderRoot && this.isConnected && t3.hostConnected?.();
  }
  removeController(t3) {
    this._$EO?.delete(t3);
  }
  _$E_() {
    const t3 = /* @__PURE__ */ new Map(), s4 = this.constructor.elementProperties;
    for (const i5 of s4.keys()) this.hasOwnProperty(i5) && (t3.set(i5, this[i5]), delete this[i5]);
    t3.size > 0 && (this._$Ep = t3);
  }
  createRenderRoot() {
    const t3 = this.shadowRoot ?? this.attachShadow(this.constructor.shadowRootOptions);
    return S(t3, this.constructor.elementStyles), t3;
  }
  connectedCallback() {
    this.renderRoot ?? (this.renderRoot = this.createRenderRoot()), this.enableUpdating(true), this._$EO?.forEach((t3) => t3.hostConnected?.());
  }
  enableUpdating(t3) {
  }
  disconnectedCallback() {
    this._$EO?.forEach((t3) => t3.hostDisconnected?.());
  }
  attributeChangedCallback(t3, s4, i5) {
    this._$AK(t3, i5);
  }
  _$ET(t3, s4) {
    const i5 = this.constructor.elementProperties.get(t3), e5 = this.constructor._$Eu(t3, i5);
    if (void 0 !== e5 && true === i5.reflect) {
      const h3 = (void 0 !== i5.converter?.toAttribute ? i5.converter : u).toAttribute(s4, i5.type);
      this._$Em = t3, null == h3 ? this.removeAttribute(e5) : this.setAttribute(e5, h3), this._$Em = null;
    }
  }
  _$AK(t3, s4) {
    const i5 = this.constructor, e5 = i5._$Eh.get(t3);
    if (void 0 !== e5 && this._$Em !== e5) {
      const t4 = i5.getPropertyOptions(e5), h3 = "function" == typeof t4.converter ? { fromAttribute: t4.converter } : void 0 !== t4.converter?.fromAttribute ? t4.converter : u;
      this._$Em = e5;
      const r6 = h3.fromAttribute(s4, t4.type);
      this[e5] = r6 ?? this._$Ej?.get(e5) ?? r6, this._$Em = null;
    }
  }
  requestUpdate(t3, s4, i5, e5 = false, h3) {
    if (void 0 !== t3) {
      const r6 = this.constructor;
      if (false === e5 && (h3 = this[t3]), i5 ?? (i5 = r6.getPropertyOptions(t3)), !((i5.hasChanged ?? f)(h3, s4) || i5.useDefault && i5.reflect && h3 === this._$Ej?.get(t3) && !this.hasAttribute(r6._$Eu(t3, i5)))) return;
      this.C(t3, s4, i5);
    }
    false === this.isUpdatePending && (this._$ES = this._$EP());
  }
  C(t3, s4, { useDefault: i5, reflect: e5, wrapped: h3 }, r6) {
    i5 && !(this._$Ej ?? (this._$Ej = /* @__PURE__ */ new Map())).has(t3) && (this._$Ej.set(t3, r6 ?? s4 ?? this[t3]), true !== h3 || void 0 !== r6) || (this._$AL.has(t3) || (this.hasUpdated || i5 || (s4 = void 0), this._$AL.set(t3, s4)), true === e5 && this._$Em !== t3 && (this._$Eq ?? (this._$Eq = /* @__PURE__ */ new Set())).add(t3));
  }
  async _$EP() {
    this.isUpdatePending = true;
    try {
      await this._$ES;
    } catch (t4) {
      Promise.reject(t4);
    }
    const t3 = this.scheduleUpdate();
    return null != t3 && await t3, !this.isUpdatePending;
  }
  scheduleUpdate() {
    return this.performUpdate();
  }
  performUpdate() {
    if (!this.isUpdatePending) return;
    if (!this.hasUpdated) {
      if (this.renderRoot ?? (this.renderRoot = this.createRenderRoot()), this._$Ep) {
        for (const [t5, s5] of this._$Ep) this[t5] = s5;
        this._$Ep = void 0;
      }
      const t4 = this.constructor.elementProperties;
      if (t4.size > 0) for (const [s5, i5] of t4) {
        const { wrapped: t5 } = i5, e5 = this[s5];
        true !== t5 || this._$AL.has(s5) || void 0 === e5 || this.C(s5, void 0, i5, e5);
      }
    }
    let t3 = false;
    const s4 = this._$AL;
    try {
      t3 = this.shouldUpdate(s4), t3 ? (this.willUpdate(s4), this._$EO?.forEach((t4) => t4.hostUpdate?.()), this.update(s4)) : this._$EM();
    } catch (s5) {
      throw t3 = false, this._$EM(), s5;
    }
    t3 && this._$AE(s4);
  }
  willUpdate(t3) {
  }
  _$AE(t3) {
    this._$EO?.forEach((t4) => t4.hostUpdated?.()), this.hasUpdated || (this.hasUpdated = true, this.firstUpdated(t3)), this.updated(t3);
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
  shouldUpdate(t3) {
    return true;
  }
  update(t3) {
    this._$Eq && (this._$Eq = this._$Eq.forEach((t4) => this._$ET(t4, this[t4]))), this._$EM();
  }
  updated(t3) {
  }
  firstUpdated(t3) {
  }
};
y.elementStyles = [], y.shadowRootOptions = { mode: "open" }, y[d("elementProperties")] = /* @__PURE__ */ new Map(), y[d("finalized")] = /* @__PURE__ */ new Map(), p?.({ ReactiveElement: y }), (a.reactiveElementVersions ?? (a.reactiveElementVersions = [])).push("2.1.2");

// node_modules/lit-html/lit-html.js
var t2 = globalThis;
var i3 = (t3) => t3;
var s2 = t2.trustedTypes;
var e3 = s2 ? s2.createPolicy("lit-html", { createHTML: (t3) => t3 }) : void 0;
var h2 = "$lit$";
var o3 = `lit$${Math.random().toFixed(9).slice(2)}$`;
var n3 = "?" + o3;
var r3 = `<${n3}>`;
var l2 = document;
var c3 = () => l2.createComment("");
var a2 = (t3) => null === t3 || "object" != typeof t3 && "function" != typeof t3;
var u2 = Array.isArray;
var d2 = (t3) => u2(t3) || "function" == typeof t3?.[Symbol.iterator];
var f2 = "[ 	\n\f\r]";
var v = /<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g;
var _ = /-->/g;
var m = />/g;
var p2 = RegExp(`>|${f2}(?:([^\\s"'>=/]+)(${f2}*=${f2}*(?:[^ 	
\f\r"'\`<>=]|("|')|))|$)`, "g");
var g = /'/g;
var $ = /"/g;
var y2 = /^(?:script|style|textarea|title)$/i;
var x = (t3) => (i5, ...s4) => ({ _$litType$: t3, strings: i5, values: s4 });
var b2 = x(1);
var w = x(2);
var T = x(3);
var E = /* @__PURE__ */ Symbol.for("lit-noChange");
var A = /* @__PURE__ */ Symbol.for("lit-nothing");
var C = /* @__PURE__ */ new WeakMap();
var P = l2.createTreeWalker(l2, 129);
function V(t3, i5) {
  if (!u2(t3) || !t3.hasOwnProperty("raw")) throw Error("invalid template strings array");
  return void 0 !== e3 ? e3.createHTML(i5) : i5;
}
var N = (t3, i5) => {
  const s4 = t3.length - 1, e5 = [];
  let n5, l3 = 2 === i5 ? "<svg>" : 3 === i5 ? "<math>" : "", c4 = v;
  for (let i6 = 0; i6 < s4; i6++) {
    const s5 = t3[i6];
    let a3, u3, d3 = -1, f3 = 0;
    for (; f3 < s5.length && (c4.lastIndex = f3, u3 = c4.exec(s5), null !== u3); ) f3 = c4.lastIndex, c4 === v ? "!--" === u3[1] ? c4 = _ : void 0 !== u3[1] ? c4 = m : void 0 !== u3[2] ? (y2.test(u3[2]) && (n5 = RegExp("</" + u3[2], "g")), c4 = p2) : void 0 !== u3[3] && (c4 = p2) : c4 === p2 ? ">" === u3[0] ? (c4 = n5 ?? v, d3 = -1) : void 0 === u3[1] ? d3 = -2 : (d3 = c4.lastIndex - u3[2].length, a3 = u3[1], c4 = void 0 === u3[3] ? p2 : '"' === u3[3] ? $ : g) : c4 === $ || c4 === g ? c4 = p2 : c4 === _ || c4 === m ? c4 = v : (c4 = p2, n5 = void 0);
    const x2 = c4 === p2 && t3[i6 + 1].startsWith("/>") ? " " : "";
    l3 += c4 === v ? s5 + r3 : d3 >= 0 ? (e5.push(a3), s5.slice(0, d3) + h2 + s5.slice(d3) + o3 + x2) : s5 + o3 + (-2 === d3 ? i6 : x2);
  }
  return [V(t3, l3 + (t3[s4] || "<?>") + (2 === i5 ? "</svg>" : 3 === i5 ? "</math>" : "")), e5];
};
var S2 = class _S {
  constructor({ strings: t3, _$litType$: i5 }, e5) {
    let r6;
    this.parts = [];
    let l3 = 0, a3 = 0;
    const u3 = t3.length - 1, d3 = this.parts, [f3, v2] = N(t3, i5);
    if (this.el = _S.createElement(f3, e5), P.currentNode = this.el.content, 2 === i5 || 3 === i5) {
      const t4 = this.el.content.firstChild;
      t4.replaceWith(...t4.childNodes);
    }
    for (; null !== (r6 = P.nextNode()) && d3.length < u3; ) {
      if (1 === r6.nodeType) {
        if (r6.hasAttributes()) for (const t4 of r6.getAttributeNames()) if (t4.endsWith(h2)) {
          const i6 = v2[a3++], s4 = r6.getAttribute(t4).split(o3), e6 = /([.?@])?(.*)/.exec(i6);
          d3.push({ type: 1, index: l3, name: e6[2], strings: s4, ctor: "." === e6[1] ? I : "?" === e6[1] ? L : "@" === e6[1] ? z : H }), r6.removeAttribute(t4);
        } else t4.startsWith(o3) && (d3.push({ type: 6, index: l3 }), r6.removeAttribute(t4));
        if (y2.test(r6.tagName)) {
          const t4 = r6.textContent.split(o3), i6 = t4.length - 1;
          if (i6 > 0) {
            r6.textContent = s2 ? s2.emptyScript : "";
            for (let s4 = 0; s4 < i6; s4++) r6.append(t4[s4], c3()), P.nextNode(), d3.push({ type: 2, index: ++l3 });
            r6.append(t4[i6], c3());
          }
        }
      } else if (8 === r6.nodeType) if (r6.data === n3) d3.push({ type: 2, index: l3 });
      else {
        let t4 = -1;
        for (; -1 !== (t4 = r6.data.indexOf(o3, t4 + 1)); ) d3.push({ type: 7, index: l3 }), t4 += o3.length - 1;
      }
      l3++;
    }
  }
  static createElement(t3, i5) {
    const s4 = l2.createElement("template");
    return s4.innerHTML = t3, s4;
  }
};
function M(t3, i5, s4 = t3, e5) {
  if (i5 === E) return i5;
  let h3 = void 0 !== e5 ? s4._$Co?.[e5] : s4._$Cl;
  const o6 = a2(i5) ? void 0 : i5._$litDirective$;
  return h3?.constructor !== o6 && (h3?._$AO?.(false), void 0 === o6 ? h3 = void 0 : (h3 = new o6(t3), h3._$AT(t3, s4, e5)), void 0 !== e5 ? (s4._$Co ?? (s4._$Co = []))[e5] = h3 : s4._$Cl = h3), void 0 !== h3 && (i5 = M(t3, h3._$AS(t3, i5.values), h3, e5)), i5;
}
var R = class {
  constructor(t3, i5) {
    this._$AV = [], this._$AN = void 0, this._$AD = t3, this._$AM = i5;
  }
  get parentNode() {
    return this._$AM.parentNode;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  u(t3) {
    const { el: { content: i5 }, parts: s4 } = this._$AD, e5 = (t3?.creationScope ?? l2).importNode(i5, true);
    P.currentNode = e5;
    let h3 = P.nextNode(), o6 = 0, n5 = 0, r6 = s4[0];
    for (; void 0 !== r6; ) {
      if (o6 === r6.index) {
        let i6;
        2 === r6.type ? i6 = new k(h3, h3.nextSibling, this, t3) : 1 === r6.type ? i6 = new r6.ctor(h3, r6.name, r6.strings, this, t3) : 6 === r6.type && (i6 = new Z(h3, this, t3)), this._$AV.push(i6), r6 = s4[++n5];
      }
      o6 !== r6?.index && (h3 = P.nextNode(), o6++);
    }
    return P.currentNode = l2, e5;
  }
  p(t3) {
    let i5 = 0;
    for (const s4 of this._$AV) void 0 !== s4 && (void 0 !== s4.strings ? (s4._$AI(t3, s4, i5), i5 += s4.strings.length - 2) : s4._$AI(t3[i5])), i5++;
  }
};
var k = class _k {
  get _$AU() {
    return this._$AM?._$AU ?? this._$Cv;
  }
  constructor(t3, i5, s4, e5) {
    this.type = 2, this._$AH = A, this._$AN = void 0, this._$AA = t3, this._$AB = i5, this._$AM = s4, this.options = e5, this._$Cv = e5?.isConnected ?? true;
  }
  get parentNode() {
    let t3 = this._$AA.parentNode;
    const i5 = this._$AM;
    return void 0 !== i5 && 11 === t3?.nodeType && (t3 = i5.parentNode), t3;
  }
  get startNode() {
    return this._$AA;
  }
  get endNode() {
    return this._$AB;
  }
  _$AI(t3, i5 = this) {
    t3 = M(this, t3, i5), a2(t3) ? t3 === A || null == t3 || "" === t3 ? (this._$AH !== A && this._$AR(), this._$AH = A) : t3 !== this._$AH && t3 !== E && this._(t3) : void 0 !== t3._$litType$ ? this.$(t3) : void 0 !== t3.nodeType ? this.T(t3) : d2(t3) ? this.k(t3) : this._(t3);
  }
  O(t3) {
    return this._$AA.parentNode.insertBefore(t3, this._$AB);
  }
  T(t3) {
    this._$AH !== t3 && (this._$AR(), this._$AH = this.O(t3));
  }
  _(t3) {
    this._$AH !== A && a2(this._$AH) ? this._$AA.nextSibling.data = t3 : this.T(l2.createTextNode(t3)), this._$AH = t3;
  }
  $(t3) {
    const { values: i5, _$litType$: s4 } = t3, e5 = "number" == typeof s4 ? this._$AC(t3) : (void 0 === s4.el && (s4.el = S2.createElement(V(s4.h, s4.h[0]), this.options)), s4);
    if (this._$AH?._$AD === e5) this._$AH.p(i5);
    else {
      const t4 = new R(e5, this), s5 = t4.u(this.options);
      t4.p(i5), this.T(s5), this._$AH = t4;
    }
  }
  _$AC(t3) {
    let i5 = C.get(t3.strings);
    return void 0 === i5 && C.set(t3.strings, i5 = new S2(t3)), i5;
  }
  k(t3) {
    u2(this._$AH) || (this._$AH = [], this._$AR());
    const i5 = this._$AH;
    let s4, e5 = 0;
    for (const h3 of t3) e5 === i5.length ? i5.push(s4 = new _k(this.O(c3()), this.O(c3()), this, this.options)) : s4 = i5[e5], s4._$AI(h3), e5++;
    e5 < i5.length && (this._$AR(s4 && s4._$AB.nextSibling, e5), i5.length = e5);
  }
  _$AR(t3 = this._$AA.nextSibling, s4) {
    for (this._$AP?.(false, true, s4); t3 !== this._$AB; ) {
      const s5 = i3(t3).nextSibling;
      i3(t3).remove(), t3 = s5;
    }
  }
  setConnected(t3) {
    void 0 === this._$AM && (this._$Cv = t3, this._$AP?.(t3));
  }
};
var H = class {
  get tagName() {
    return this.element.tagName;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  constructor(t3, i5, s4, e5, h3) {
    this.type = 1, this._$AH = A, this._$AN = void 0, this.element = t3, this.name = i5, this._$AM = e5, this.options = h3, s4.length > 2 || "" !== s4[0] || "" !== s4[1] ? (this._$AH = Array(s4.length - 1).fill(new String()), this.strings = s4) : this._$AH = A;
  }
  _$AI(t3, i5 = this, s4, e5) {
    const h3 = this.strings;
    let o6 = false;
    if (void 0 === h3) t3 = M(this, t3, i5, 0), o6 = !a2(t3) || t3 !== this._$AH && t3 !== E, o6 && (this._$AH = t3);
    else {
      const e6 = t3;
      let n5, r6;
      for (t3 = h3[0], n5 = 0; n5 < h3.length - 1; n5++) r6 = M(this, e6[s4 + n5], i5, n5), r6 === E && (r6 = this._$AH[n5]), o6 || (o6 = !a2(r6) || r6 !== this._$AH[n5]), r6 === A ? t3 = A : t3 !== A && (t3 += (r6 ?? "") + h3[n5 + 1]), this._$AH[n5] = r6;
    }
    o6 && !e5 && this.j(t3);
  }
  j(t3) {
    t3 === A ? this.element.removeAttribute(this.name) : this.element.setAttribute(this.name, t3 ?? "");
  }
};
var I = class extends H {
  constructor() {
    super(...arguments), this.type = 3;
  }
  j(t3) {
    this.element[this.name] = t3 === A ? void 0 : t3;
  }
};
var L = class extends H {
  constructor() {
    super(...arguments), this.type = 4;
  }
  j(t3) {
    this.element.toggleAttribute(this.name, !!t3 && t3 !== A);
  }
};
var z = class extends H {
  constructor(t3, i5, s4, e5, h3) {
    super(t3, i5, s4, e5, h3), this.type = 5;
  }
  _$AI(t3, i5 = this) {
    if ((t3 = M(this, t3, i5, 0) ?? A) === E) return;
    const s4 = this._$AH, e5 = t3 === A && s4 !== A || t3.capture !== s4.capture || t3.once !== s4.once || t3.passive !== s4.passive, h3 = t3 !== A && (s4 === A || e5);
    e5 && this.element.removeEventListener(this.name, this, s4), h3 && this.element.addEventListener(this.name, this, t3), this._$AH = t3;
  }
  handleEvent(t3) {
    "function" == typeof this._$AH ? this._$AH.call(this.options?.host ?? this.element, t3) : this._$AH.handleEvent(t3);
  }
};
var Z = class {
  constructor(t3, i5, s4) {
    this.element = t3, this.type = 6, this._$AN = void 0, this._$AM = i5, this.options = s4;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  _$AI(t3) {
    M(this, t3);
  }
};
var B = t2.litHtmlPolyfillSupport;
B?.(S2, k), (t2.litHtmlVersions ?? (t2.litHtmlVersions = [])).push("3.3.3");
var D = (t3, i5, s4) => {
  const e5 = s4?.renderBefore ?? i5;
  let h3 = e5._$litPart$;
  if (void 0 === h3) {
    const t4 = s4?.renderBefore ?? null;
    e5._$litPart$ = h3 = new k(i5.insertBefore(c3(), t4), t4, void 0, s4 ?? {});
  }
  return h3._$AI(t3), h3;
};

// node_modules/lit-element/lit-element.js
var s3 = globalThis;
var i4 = class extends y {
  constructor() {
    super(...arguments), this.renderOptions = { host: this }, this._$Do = void 0;
  }
  createRenderRoot() {
    var _a;
    const t3 = super.createRenderRoot();
    return (_a = this.renderOptions).renderBefore ?? (_a.renderBefore = t3.firstChild), t3;
  }
  update(t3) {
    const r6 = this.render();
    this.hasUpdated || (this.renderOptions.isConnected = this.isConnected), super.update(t3), this._$Do = D(r6, this.renderRoot, this.renderOptions);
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
var r4 = (t3 = o5, e5, r6) => {
  const { kind: n5, metadata: i5 } = r6;
  let s4 = globalThis.litPropertyMetadata.get(i5);
  if (void 0 === s4 && globalThis.litPropertyMetadata.set(i5, s4 = /* @__PURE__ */ new Map()), "setter" === n5 && ((t3 = Object.create(t3)).wrapped = true), s4.set(r6.name, t3), "accessor" === n5) {
    const { name: o6 } = r6;
    return { set(r7) {
      const n6 = e5.get.call(this);
      e5.set.call(this, r7), this.requestUpdate(o6, n6, t3, true, r7);
    }, init(e6) {
      return void 0 !== e6 && this.C(o6, void 0, t3, e6), e6;
    } };
  }
  if ("setter" === n5) {
    const { name: o6 } = r6;
    return function(r7) {
      const n6 = this[o6];
      e5.call(this, r7), this.requestUpdate(o6, n6, t3, true, r7);
    };
  }
  throw Error("Unsupported decorator location: " + n5);
};
function n4(t3) {
  return (e5, o6) => "object" == typeof o6 ? r4(t3, e5, o6) : ((t4, e6, o7) => {
    const r6 = e6.hasOwnProperty(o7);
    return e6.constructor.createProperty(o7, t4), r6 ? Object.getOwnPropertyDescriptor(e6, o7) : void 0;
  })(t3, e5, o6);
}

// node_modules/@lit/reactive-element/decorators/state.js
function r5(r6) {
  return n4({ ...r6, state: true, attribute: false });
}

// src/const.ts
var CARD_VERSION = "4.5.0";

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
  Object.entries(FILES).map(([path2, table]) => [path2.replace(/^.*\/|\.json$/g, "").toLowerCase(), table])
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
var lookPlot = /* @__PURE__ */ (() => i`
    .look-plot {
        position: relative;
        box-sizing: border-box;
        overflow: hidden;
        border: 1px solid var(--plot-border, color-mix(in srgb, var(--secondary-text-color) 22%, transparent));
        border-radius: var(--plot-radius, 7px);
        background: var(--plot-ground, color-mix(in srgb, var(--secondary-text-color) 6%, transparent));
    }

    .look-plate {
        position: absolute;
        padding: 0 3px;
        border-radius: 3px;
        font-size: 10.5px;
        line-height: 15px;
        white-space: nowrap;
        color: var(--secondary-text-color);
        background: color-mix(in srgb, var(--card-background-color, #fff) 85%, transparent);
        pointer-events: none;
    }

    .look-plate.look-legend {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 0 5px;
        font-size: 11px;
        line-height: 18px;
    }

    .look-axis-in {
        position: absolute;
        inset: auto 3px 3px;
        height: 15px;
        pointer-events: none;
    }

    .look-axis-in > .look-plate {
        bottom: 0;
        transform: translateX(-50%);
    }

    .look-axis-in > .look-plate:first-child {
        transform: none;
    }

    .look-axis-in > .look-plate:last-child {
        transform: translateX(-100%);
    }
`)();
var lookTip = /* @__PURE__ */ (() => i`
    .look-tip {
        position: absolute;
        z-index: 2;
        box-sizing: border-box;
        padding: 6px 8px;
        border-radius: 8px;
        border: 1px solid var(--divider-color, rgba(127, 127, 127, 0.25));
        background: var(--card-background-color, #fff);
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.3);
        color: var(--primary-text-color);
        font-size: 11px;
        line-height: 15px;
        white-space: nowrap;
        pointer-events: none;
    }

    .look-tip[hidden] {
        display: none;
    }
`)();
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
function message(classes, icon, text, ids) {
  return b2`<div class="look-message ${classes}">
        <ha-icon icon=${icon}></ha-icon>
        <div class="look-message-text">
            <span class="look-message-words" title=${classes.includes("look-beside") ? text : A}>${text}</span>
            ${ids.length ? idsInfo(ids) : A}
        </div>
    </div>`;
}
function problem(kind, text, { ids = [], beside = false } = {}) {
  return message(beside ? "look-middle look-beside" : "look-middle", PROBLEM_ICONS[kind], text, ids);
}

// src/sea-ice.ts
var DEFAULT_ICON = "mdi:snowflake";
var EARLIER_WINTERS = 5;
function showsEarlier(config) {
  return config.show_earlier_winters !== false;
}
function rowsOf(config) {
  return showsEarlier(config) ? 7 : 5;
}
function iceSensors(hass) {
  return Object.keys(hass.states).filter((id) => {
    const { query_id: query, parameter } = hass.states[id]?.attributes ?? {};
    return typeof query === "string" && query.startsWith("fmi::observations::seaice::manual") && parameter === "ICE_PT1S_INSTANT";
  }).sort();
}
function restrictionSensors(hass) {
  return Object.values(hass.entities ?? {}).filter((entry) => entry?.platform === "digitraffic_live" && entry.translation_key === "port_restriction").map((entry) => entry.entity_id).sort();
}
function deviceName(hass, entityId) {
  const device = hass.devices?.[hass.entities?.[entityId]?.device_id ?? ""];
  return device?.name_by_user || device?.name || String(hass.states[entityId]?.attributes.friendly_name ?? "");
}

// src/editor-parts.ts
function helperOf(text, name, title = "") {
  const key = `editor.${name}_helper`;
  const helper = text(key);
  return helper === key ? void 0 : helper.replace("{title}", () => title);
}
var TYPING_MS = 350;
function typedOnly(after, before, texts) {
  const a3 = after ?? {};
  const b3 = before ?? {};
  const changed = [.../* @__PURE__ */ new Set([...Object.keys(a3), ...Object.keys(b3)])].filter((key) => JSON.stringify(a3[key]) !== JSON.stringify(b3[key]));
  return changed.length > 0 && changed.every((key) => texts.includes(key));
}
var Typing = class {
  constructor(host, send) {
    this.send = send;
    host.addEventListener("focusout", () => {
      if (this.pending !== void 0) this.now();
    });
  }
  /** A change made: a typed one waits, any other goes now. */
  changed(typed) {
    window.clearTimeout(this.pending);
    if (typed) this.pending = window.setTimeout(() => this.now(), TYPING_MS);
    else this.now();
  }
  now() {
    window.clearTimeout(this.pending);
    this.pending = void 0;
    this.send();
  }
};

// src/sea-ice-editor.ts
var DEFAULTS = { icon: DEFAULT_ICON, show_earlier_winters: true };
var FmiSeaIceCardEditor = class extends i4 {
  constructor() {
    super(...arguments);
    this.config = { type: "custom:fmi-sea-ice-card", entity: "" };
    this.typing = new Typing(this, () => this.send());
  }
  setConfig(config) {
    this.config = { ...config };
  }
  render() {
    const { hass } = this;
    if (!hass) {
      return A;
    }
    const text = (key) => this.text(key);
    return b2`<ha-form
            .hass=${hass}
            .data=${{ ...DEFAULTS, ...this.config }}
            .schema=${this.schema(hass)}
            .computeLabel=${(entry) => text(`editor.${entry.name}`)}
            .computeHelper=${(entry) => helperOf(text, entry.name, text("title"))}
            @value-changed=${this.valueChanged}
        ></ha-form>`;
  }
  /** The fields, made again only when the entity registry changes, as finding the sensors reads every state. */
  schema(hass) {
    if (!this.fields || this.fields.registry !== hass.entities) {
      const schema = [
        { name: "title", selector: { text: {} } },
        { name: "icon", selector: { icon: {} } },
        { name: "entity", required: true, selector: { entity: { include_entities: iceSensors(hass) } } },
        { name: "name", selector: { text: {} } },
        { name: "restriction_entity", selector: { entity: { include_entities: restrictionSensors(hass) } } },
        { name: "show_earlier_winters", selector: { boolean: {} } }
      ];
      this.fields = { registry: hass.entities, schema };
    }
    return this.fields.schema;
  }
  valueChanged(event) {
    event.stopPropagation();
    const { value } = event.detail;
    const order = [...Object.keys(this.config).filter((key) => key in value), ...Object.keys(value)];
    const config = Object.fromEntries(order.map((key) => [key, value[key]]));
    config.icon ?? (config.icon = "");
    for (const [key, set] of Object.entries(config)) {
      if (set === void 0 || set === null || set === "" && key !== "icon" || set === DEFAULTS[key]) {
        delete config[key];
      }
    }
    const waits = typedOnly(config, this.config, ["title", "name"]);
    this.config = config;
    this.typing.changed(waits);
  }
  send() {
    this.dispatchEvent(new CustomEvent("config-changed", { detail: { config: this.config }, bubbles: true, composed: true }));
  }
  text(key) {
    const own = `sea_ice.${key}`;
    const text = translate(this.hass?.locale?.language ?? this.hass?.language ?? browserLanguage(), own);
    return text === own ? key : text;
  }
};
__decorateClass([
  n4({ attribute: false })
], FmiSeaIceCardEditor.prototype, "hass", 2);
__decorateClass([
  r5()
], FmiSeaIceCardEditor.prototype, "config", 2);
if (!customElements.get("fmi-sea-ice-card-editor")) {
  customElements.define("fmi-sea-ice-card-editor", FmiSeaIceCardEditor);
}

// src/warnings.ts
var formatters = /* @__PURE__ */ new Map();
function formatter(language, options) {
  const key = JSON.stringify([language, options]);
  const kept = formatters.get(key) ?? new Intl.DateTimeFormat(language, options);
  formatters.set(key, kept);
  return kept;
}

// src/winter.ts
var DAY_MS = 864e5;
var FRESH_MS = 14 * DAY_MS;
var WINTER_STARTS = 7;
function winterOf(time) {
  const date = new Date(time);
  return date.getUTCMonth() >= WINTER_STARTS ? date.getUTCFullYear() : date.getUTCFullYear() - 1;
}
function winterName(winter) {
  return [winter, winter + 1].map((year) => String(year % 100).padStart(2, "0")).join("\u2013");
}
function spanOf(winter) {
  return [Date.UTC(winter, 10, 1), Date.UTC(winter + 1, 4, 16)];
}
function shareOf(winter, time) {
  const [from, to] = spanOf(winter);
  return (time - from) / (to - from);
}
function monthsOf(winter) {
  return [0, 1, 2, 3, 4, 5].map((month) => Date.UTC(winter, 11 + month, 1));
}
function measurementsByWinter({ winters }) {
  return new Map(
    winters.map(({ winter, measurements }) => [
      winter,
      measurements.map(({ time, ice, snow }) => ({ time: Date.parse(time), ice, ...snow === null ? {} : { snow } }))
    ])
  );
}
function periodsOf(attribute) {
  if (!Array.isArray(attribute)) return [];
  return attribute.map(({ start, end, restriction }) => ({
    from: Date.parse(start),
    ...end ? { to: Date.parse(end) } : {},
    text: restriction
  }));
}
function periodAt(periods, time) {
  return periods.find(({ from, to }) => from <= time && (to === void 0 || time < to));
}
function periodsIn(periods, winter, now) {
  const [from, to] = spanOf(winter);
  return periods.map((period) => ({ ...period, until: period.to ?? Math.max(now, period.from) })).filter((period) => period.from < to && period.until > from);
}
function restrictionNow(periods, winter, now) {
  const ofWinter = periodsIn(periods, winter, now);
  const current = periodAt(periods, now);
  if (current) return { kind: "in_force", text: current.text, from: current.from };
  const coming = ofWinter.find(({ from }) => from > now);
  if (coming) return { kind: "coming", text: coming.text, from: coming.from };
  return ofWinter.length ? { kind: "over", last: lastDay(Math.max(...ofWinter.map(({ until }) => until))) } : { kind: "none" };
}
function lastDay(end) {
  return end - 1;
}
function isFresh(measurement, now) {
  return now - measurement.time <= FRESH_MS;
}
function thickest(measurements) {
  return measurements.length ? Math.max(...measurements.map(({ ice }) => ice)) : void 0;
}
function nearest(measurements, time) {
  const gap = (index) => Math.abs(measurements[index].time - time);
  return measurements.reduce((best, _2, index) => gap(index) < gap(best) ? index : best, 0);
}

// src/fmi-sea-ice-card.ts
var REFRESH_MS = 60 * 6e4;
var RETRY_MS = 6e4;
var ICE_CHART = "https://cdn.fmi.fi/marine-observations/products/ice-charts/latest-full-color-ice-chart.pdf";
var TIME_ZONE = "Europe/Helsinki";
var BAND = 16;
var LANE = 22;
var FOOT = 4;
var TOP = 26;
var LANE_TOP = 3;
var LEAST_TOP = 40;
function path(measurements, x2, y3) {
  return measurements.map(({ time, ice }, index) => `${index ? "L" : "M"}${x2(time).toFixed(1)},${y3(ice).toFixed(1)}`).join("");
}
var FmiSeaIceCard = class extends i4 {
  constructor() {
    super(...arguments);
    this.winters = /* @__PURE__ */ new Map();
    this.size = { width: 0, height: 0 };
    this.now = Date.now();
    this.asked = 0;
    this.resizes = typeof ResizeObserver === "undefined" ? void 0 : new ResizeObserver(() => this.measure());
    this.pointAt = (event) => {
      const target = event.target.closest("[data-winter]");
      if (!target) return;
      const chart = Number(target.dataset.winter);
      const box = target.getBoundingClientRect();
      const share = (event.clientX - box.left) / box.width;
      if (chart === this.winter && event.clientY >= box.bottom - BAND - 1) {
        const [from, to] = spanOf(chart);
        const time = from + share * (to - from);
        const period = periodsIn(this.periods, chart, this.now).find((drawn) => drawn.from <= time && time < drawn.until);
        if (period) {
          this.point({ period });
          return;
        }
      }
      this.point(this.nearestOn(chart, share));
    };
    this.leave = (event) => {
      if (event.pointerType !== "touch") this.pointed = void 0;
    };
    /** Left and right go through a winter's measurements, up and down through the winters. */
    this.moveAlong = (event) => {
      if (event.key === "Escape") this.pointed = void 0;
      const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -1, ArrowDown: 1 }[event.key];
      if (!step) return;
      event.preventDefault();
      const shown = this.pointed && "chart" in this.pointed ? this.pointed : void 0;
      if (!shown) {
        this.pointed = this.nearestOn(this.winter, 1);
        return;
      }
      const measurements = this.measurementsOn(shown.chart);
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        const index = shown.index + step;
        if (measurements[index]) this.pointed = { chart: shown.chart, index };
        return;
      }
      const charts = [this.winter, ...this.earlier].filter((chart2) => this.measurementsOn(chart2).length);
      const chart = charts[charts.indexOf(shown.chart) + step];
      if (chart !== void 0) this.pointed = this.nearestOn(chart, shareOf(this.drawnOn(shown.chart), measurements[shown.index].time));
    };
  }
  static getConfigElement() {
    return document.createElement("fmi-sea-ice-card-editor");
  }
  /** Offers the first ice thickness sensor there is when the card is added from the picker. */
  static getStubConfig(hass) {
    return { entity: hass ? iceSensors(hass)[0] ?? "" : "" };
  }
  setConfig(config) {
    if (!config || [config.entity, config.restriction_entity].some((entity) => entity != null && typeof entity !== "string")) {
      throw new Error(translate(browserLanguage(), "sea_ice.invalid_configuration"));
    }
    if (config.show_earlier_winters != null && typeof config.show_earlier_winters !== "boolean") {
      throw new Error(translate(browserLanguage(), "sea_ice.invalid_show_earlier_winters"));
    }
    const before = this.config;
    this.config = {
      ...config,
      entity: config.entity ?? "",
      // YAML reads a title such as 2026 as a number.
      title: config.title == null ? void 0 : String(config.title),
      name: config.name == null ? void 0 : String(config.name),
      icon: typeof config.icon === "string" ? config.icon : void 0
    };
    if (before && before.entity === this.config.entity && showsEarlier(before) === showsEarlier(this.config)) {
      return;
    }
    this.winters = /* @__PURE__ */ new Map();
    this.failed = void 0;
    this.pointed = void 0;
    if (this.hasUpdated && this.isConnected) {
      void this.load();
    }
  }
  /** In units of 50 px, for a masonry view. */
  getCardSize() {
    return Math.ceil((this.rows * 64 - 8) / 50);
  }
  /**
   * The height follows from what the card shows, so its rows can't be changed. Narrower than a section, the port's
   * restriction would be cut off. A wider card has a longer chart.
   */
  getGridOptions() {
    return { columns: 12, min_columns: 12, rows: this.rows, min_rows: this.rows, max_rows: this.rows };
  }
  connectedCallback() {
    super.connectedCallback();
    if (this.hasUpdated) {
      void this.load();
    }
  }
  disconnectedCallback() {
    super.disconnectedCallback();
    clearTimeout(this.timer);
    this.resizes?.disconnect();
    this.asked++;
  }
  shouldUpdate(changed) {
    const before = changed.get("hass");
    if (changed.size > 1 || !before || !this.hass || !this.config) {
      return true;
    }
    const { entity, restriction_entity: restriction } = this.config;
    return before.locale !== this.hass.locale || before.language !== this.hass.language || before.entities !== this.hass.entities || before.devices !== this.hass.devices || before.states[entity] !== this.hass.states[entity] || restriction !== void 0 && before.states[restriction] !== this.hass.states[restriction];
  }
  willUpdate(changed) {
    if (changed.has("hass")) {
      this.now = Date.now();
    }
  }
  updated(changed) {
    if (changed.has("hass") && this.config && this.hass) {
      const before = changed.get("hass");
      const { entity } = this.config;
      if (!before || before.states[entity] !== this.hass.states[entity]) {
        void this.load();
      }
    }
    const plot = this.renderRoot.querySelector(".now");
    if (plot) {
      this.resizes?.observe(plot);
      this.measure();
    }
  }
  measure() {
    const plot = this.renderRoot.querySelector(".now");
    if (!plot) {
      return;
    }
    const { clientWidth: width, clientHeight: height } = plot;
    if (width !== this.size.width || height !== this.size.height) {
      this.size = { width, height };
    }
  }
  /** Reads the winters, and again in an hour. What the card has stays when a read fails. Off the page nothing is read. */
  async load() {
    clearTimeout(this.timer);
    const { config, hass } = this;
    if (!this.isConnected || !config?.entity || !hass?.callWS || !hass.states[config.entity]) {
      return;
    }
    const ask = ++this.asked;
    let failed;
    try {
      const answer = await hass.callWS({
        type: "fmi_open_data/sea_ice",
        entity_id: config.entity,
        earlier_winters: showsEarlier(config) ? EARLIER_WINTERS : 0
      });
      if (ask !== this.asked) {
        return;
      }
      this.winters = measurementsByWinter(answer);
    } catch (error) {
      if (ask !== this.asked) {
        return;
      }
      const { code } = error ?? {};
      failed = code === "not_found" || code === "not_supported" ? "not_ice" : "unavailable";
    }
    this.failed = failed;
    this.now = Date.now();
    this.timer = setTimeout(() => void this.load(), failed ? RETRY_MS : REFRESH_MS);
  }
  get rows() {
    return this.config ? rowsOf(this.config) : 7;
  }
  get winter() {
    return winterOf(this.now);
  }
  /** The winters on the lanes, the newest first, whether read yet or not. */
  get earlier() {
    return this.config && showsEarlier(this.config) ? Array.from({ length: EARLIER_WINTERS }, (_2, back) => this.winter - 1 - back) : [];
  }
  get restrictions() {
    return this.hass?.states[this.config?.restriction_entity ?? ""]?.attributes.restrictions;
  }
  get periods() {
    return periodsOf(this.restrictions);
  }
  /** Whether the port's sensor is telling its restrictions, of which there may be none. */
  get knowsPeriods() {
    return Array.isArray(this.restrictions);
  }
  /** The winter a chart draws: its own, but on this winter's chart the last one until this one has a measurement. */
  drawnOn(chart) {
    return chart === this.winter && !this.winters.get(chart)?.length ? chart - 1 : chart;
  }
  measurementsOn(chart) {
    return this.winters.get(this.drawnOn(chart)) ?? [];
  }
  // ---- Texts ----
  language() {
    return this.hass?.locale?.language ?? this.hass?.language ?? browserLanguage();
  }
  /** A text in the viewer's language, with `{name}` in it replaced. */
  text(key, values = {}) {
    return translate(this.language(), `sea_ice.${key}`).replace(/\{(\w+)\}/g, (match, name) => values[name] ?? match);
  }
  date(time) {
    return formatter(this.language(), { day: "numeric", month: "numeric", timeZone: TIME_ZONE }).format(time);
  }
  fullDate(time) {
    return formatter(this.language(), { day: "numeric", month: "numeric", year: "numeric", timeZone: TIME_ZONE }).format(time);
  }
  number(value) {
    return value.toLocaleString(this.language(), { maximumFractionDigits: 1 });
  }
  // ---- Pointing ----
  /** Changes what is pointed at only when it is something else, as each change draws the card again. */
  point(to) {
    if (JSON.stringify(to) !== JSON.stringify(this.pointed)) this.pointed = to;
  }
  nearestOn(chart, share) {
    const measurements = this.measurementsOn(chart);
    const [from, to] = spanOf(this.drawnOn(chart));
    return measurements.length ? { chart, index: nearest(measurements, from + share * (to - from)) } : void 0;
  }
  moreInfo(entityId) {
    this.dispatchEvent(new CustomEvent("hass-more-info", { detail: { entityId }, bubbles: true, composed: true }));
  }
  // ---- The card ----
  render() {
    const { config, hass } = this;
    if (!config || !hass) {
      return A;
    }
    const height = this.layout === "grid" ? "100%" : `${this.rows * 64 - 8}px`;
    return b2`<ha-card style="height: ${height}">${this.renderProblem(config, hass) ?? this.renderIce(config, hass)}</ha-card>`;
  }
  renderDisc(icon) {
    return icon?.trim() ? b2`<span class="look-disc"><ha-icon .icon=${icon}></ha-icon></span>` : A;
  }
  /** What keeps the card from showing anything, under only the title and the icon that the settings have. */
  renderProblem(config, hass) {
    const message2 = !config.entity ? problem("setup", this.text("no_entity")) : !hass.states[config.entity] ? problem("missing", this.text("not_found"), { ids: [config.entity] }) : this.failed === "not_ice" ? problem("missing", this.text("not_ice"), { ids: [config.entity] }) : this.failed && !this.winters.size ? problem("unavailable", this.text("unavailable")) : void 0;
    if (!message2) {
      return void 0;
    }
    const title = config.title?.trim();
    const disc = this.renderDisc(config.icon);
    return b2`${title || disc !== A ? b2`<div class="look-header">${disc}<span class="look-title" title=${title ?? A}>${title}</span></div>` : A}${message2}`;
  }
  renderIce(config, hass) {
    const title = config.title?.trim() ?? this.text("title");
    const loaded = this.winters.size > 0;
    const latest = this.winters.get(this.winter)?.at(-1);
    const fresh = latest && isFresh(latest, this.now);
    const state = this.text(latest ? "not_fresh" : "no_measurements");
    const station = [
      config.name?.trim() || deviceName(hass, config.entity),
      latest ? this.text(fresh ? "measured" : "latest", { ice: this.number(latest.ice), date: this.date(latest.time) }) : void 0
    ].filter(Boolean).join(" \xB7 ");
    return b2`<div class="look-header">
                ${this.renderDisc(config.icon ?? DEFAULT_ICON)}
                <span class="look-title" title=${title}>${title}</span>
                ${!loaded ? A : fresh ? b2`<button class="reading" @click=${() => this.moreInfo(config.entity)}>
                                ${this.number(latest.ice)}<span class="unit"> cm</span>
                            </button>` : b2`<span class="pill" title=${state}>${state}</span>`}
            </div>
            <div class="look-sub" title=${station}>${station}</div>
            ${this.renderWinters()}${this.renderFooter(config, hass)}`;
  }
  renderWinters() {
    const { winter } = this;
    return b2`<div
            class="winters"
            tabindex="0"
            role="img"
            aria-label=${this.text("winters")}
            @pointerdown=${this.pointAt}
            @pointermove=${this.pointAt}
            @pointerleave=${this.leave}
            @keydown=${this.moveAlong}
            @blur=${() => this.pointed = void 0}
        >
            <div class="chart" data-winter=${winter}>
                <div class="now look-plot">${this.size.width ? this.renderNow() : A}</div>
                ${this.renderTip(winter)}
            </div>
            <div class="axis">
                ${monthsOf(winter).map((time) => b2`<span style="left: ${shareOf(winter, time) * 100}%">${this.date(time)}</span>`)}
            </div>
            ${this.earlier.map((year) => this.renderLane(year))}
        </div>`;
  }
  renderNow() {
    const { width, height } = this.size;
    const { winter } = this;
    const drawn = this.drawnOn(winter);
    const measurements = this.measurementsOn(winter);
    const ghost = drawn !== winter;
    const restricted = Boolean(this.config?.restriction_entity);
    const ground = height - (restricted ? BAND : FOOT);
    const top = Math.max(LEAST_TOP, thickest(measurements) ?? 0);
    const x2 = (time, of = winter) => shareOf(of, time) * width;
    const y3 = (ice) => ground - ice / top * (ground - TOP);
    const lines = Array.from({ length: Math.floor(top / 20) }, (_2, index) => (index + 1) * 20);
    const periods = periodsIn(this.periods, winter, this.now);
    const inForce = periodAt(periods, this.now);
    const today = x2(this.now);
    return b2`<svg width=${width} height=${height} aria-hidden="true">
                ${lines.map((ice) => w`<line class="grid" x1="0" x2=${width} y1=${y3(ice)} y2=${y3(ice)}></line>`)}
                ${restricted ? w`<line class="ground" x1="0" x2=${width} y1=${ground} y2=${ground}></line>` : A}
                ${periods.map(({ from, until, text }) => {
      const [left, right] = [Math.max(0, x2(from)), Math.min(width, x2(until))];
      const name = text.split(" ")[0];
      return w`<rect
                            class="period ${from === inForce?.from ? "in-force" : ""}"
                            x=${left} y=${ground} width=${Math.max(3, right - left - 1)} height=${BAND}></rect>
                        ${right - left > name.length * 7 + 5 ? w`<text class="class" x=${(left + right) / 2} y=${ground + 11.8}>${name}</text>` : A}`;
    })}
                ${today >= 0 && today <= width ? w`<line class="today" x1=${today} x2=${today} y1="0" y2=${height}></line>` : A}
                ${measurements.length ? w`<path class=${ghost ? "ghost" : "measured"} d=${path(measurements, (time) => x2(time, drawn), y3)}></path>` : A}
                ${ghost ? A : measurements.map(({ time, ice }) => w`<circle class="point" cx=${x2(time)} cy=${y3(ice)} r="3.5"></circle>`)}
                ${this.renderMark(winter, (time) => x2(time, drawn), y3, ground)}
            </svg>
            ${lines.map((ice) => b2`<span class="look-plate number" style="top: ${y3(ice) - 7.5}px">${ice}</span>`)}
            ${measurements.length ? b2`<span class="look-plate look-legend"
                          ><span
                              ><i class="key ${ghost ? "ghost" : ""}"></i>${ghost ? this.text("last_winter") : this.text("winter", { winter: winterName(winter) })}</span
                          ></span
                      >` : A}
            ${this.knowsPeriods && !periods.length ? b2`<span class="unrestricted">${this.text("unrestricted")}</span>` : A}`;
  }
  renderLane(winter) {
    const { width } = this.size;
    const measurements = this.winters.get(winter) ?? [];
    const top = Math.max(LEAST_TOP, ...[...this.winters.values()].map((all) => thickest(all) ?? 0));
    const x2 = (time) => shareOf(winter, time) * width;
    const y3 = (ice) => LANE - ice / top * (LANE - LANE_TOP);
    const line = path(measurements, x2, y3);
    const ends = [measurements[0], measurements.at(-1)].map((end) => end ? x2(end.time).toFixed(1) : "");
    const peak = thickest(measurements);
    return b2`<div class="chart" data-winter=${winter}>
            <div class="lane look-plot">
                <svg width=${width} height=${LANE} aria-hidden="true">
                    ${measurements.length ? w`<path class="area" d="${line}L${ends[1]},${LANE}L${ends[0]},${LANE}Z"></path><path class="earlier" d=${line}></path>` : A}
                    ${periodsIn(this.periods, winter, this.now).map(
      ({ from, until }) => w`<rect class="period" x=${x2(from)} y=${LANE - 3} width=${Math.max(1, x2(until) - x2(from))} height="3"></rect>`
    )}
                    ${this.renderMark(winter, x2, y3, LANE)}
                </svg>
                <span class="look-plate name">${winterName(winter)}</span>
                <span class="look-plate peak">${peak === void 0 ? "\u2013" : `${this.number(peak)} cm`}</span>
            </div>
            ${this.renderTip(winter)}
        </div>`;
  }
  renderMark(chart, x2, y3, ground) {
    const { pointed } = this;
    const measurement = pointed && "chart" in pointed && pointed.chart === chart && this.measurementsOn(chart)[pointed.index];
    if (!measurement) return A;
    const at = x2(measurement.time);
    return w`<line class="hover" x1=${at} x2=${at} y1="0" y2=${ground}></line>
            <circle class="hovered" cx=${at} cy=${y3(measurement.ice)} r=${ground === LANE ? 3 : 4.5}></circle>`;
  }
  /** The popup beside what is pointed at on the chart. */
  renderTip(chart) {
    const { pointed, winter } = this;
    if (!pointed) return A;
    const box = (share, lines2, place) => {
      const side = share < 0.5 ? `left: calc(${share * 100}% + 10px)` : `right: calc(${(1 - share) * 100}% + 10px)`;
      return b2`<div class="look-tip ${place}" style=${side}>
                <b>${lines2[0]}</b>${lines2.slice(1).map((line) => b2`<div>${line}</div>`)}
            </div>`;
    };
    if ("period" in pointed) {
      if (chart !== winter) return A;
      const { from, to, until, text } = pointed.period;
      const middle = (Math.max(0, shareOf(winter, from)) + Math.min(1, shareOf(winter, until))) / 2;
      return box(
        middle,
        [text, to ? `${this.date(from)}\u2013${this.date(lastDay(to))}` : this.text("from", { date: this.date(from) })],
        "over-band"
      );
    }
    const measurement = pointed.chart === chart && this.measurementsOn(chart)[pointed.index];
    if (!measurement) return A;
    const { time, ice, snow } = measurement;
    const period = periodAt(this.periods, time);
    const lines = [
      this.fullDate(time),
      this.text("ice", { ice: this.number(ice) }),
      ...snow === void 0 ? [] : [this.text("snow", { snow: this.number(snow) })],
      ...period ? [this.text("restriction", { restriction: period.text })] : []
    ];
    return box(shareOf(this.drawnOn(chart), time), lines, chart === winter ? "" : "beside");
  }
  // ---- The footer ----
  renderFooter(config, hass) {
    const { restriction_entity: restriction } = config;
    return b2`<div class="footer">
            ${restriction ? this.renderPort(hass, restriction) : A}
            <a class="link" href=${ICE_CHART} target="_blank" rel="noreferrer"
                ><ha-icon icon="mdi:map-outline"></ha-icon><span>${this.text("ice_chart")}</span></a
            >
        </div>`;
  }
  renderPort(hass, entityId) {
    if (!hass.states[entityId]) {
      const text2 = this.text("port_not_found");
      return b2`<span class="missing"><span class="pill" title=${text2}>${text2}</span>${idsInfo([entityId])}</span>`;
    }
    const port = deviceName(hass, entityId);
    const now = restrictionNow(this.periods, this.winter, this.now);
    const text = !this.knowsPeriods ? this.text("port_unknown", { port }) : now.kind === "none" ? this.text("port_none", { port }) : now.kind === "over" ? this.text("port_over", { port, date: this.date(now.last) }) : this.text(`port_${now.kind}`, { port, restriction: now.text, date: this.date(now.from) });
    return b2`<button class="pill ${now.kind === "in_force" ? "ice" : ""}" title=${text} @click=${() => this.moreInfo(entityId)}>
            ${text}
        </button>`;
  }
};
FmiSeaIceCard.styles = [
  lookHeader,
  lookMessage,
  lookPlot,
  lookTip,
  i`
            :host {
                display: block;
                height: 100%;
                container-type: inline-size;
                --measured: var(--orange-color, #ff9800);
                --restricted: var(--cyan-color, #00bcd4);
                --quiet: var(--secondary-text-color);
            }

            ha-card {
                box-sizing: border-box;
                display: flex;
                flex-direction: column;
                padding: 16px;
                overflow: hidden;
                color: var(--primary-text-color);
                transition: none;
            }

            @container (max-width: 399px) {
                ha-card {
                    padding: 12px;
                }
            }

            button {
                margin: 0;
                border: 0;
                font: inherit;
                cursor: pointer;
            }

            .reading {
                flex: none;
                padding: 0;
                border-radius: 4px;
                background: none;
                color: var(--primary-text-color);
                font-size: 24px;
                line-height: 30px;
                white-space: nowrap;
            }

            .unit {
                font-size: 14px;
                color: var(--quiet);
            }

            .look-sub {
                overflow: hidden;
                text-overflow: ellipsis;
                white-space: nowrap;
            }

            .pill {
                box-sizing: border-box;
                min-width: 0;
                overflow: hidden;
                text-overflow: ellipsis;
                white-space: nowrap;
                padding: 0 8px;
                border-radius: 99px;
                font-size: 12px;
                line-height: 18px;
                color: var(--quiet);
                background: color-mix(in srgb, var(--quiet) 12%, transparent);
            }

            .pill.ice {
                color: var(--restricted);
                background: color-mix(in srgb, var(--restricted) 15%, transparent);
            }

            /* ---- The winters ---- */

            .winters {
                flex: 1 1 0;
                min-height: 0;
                display: flex;
                flex-direction: column;
                gap: 4px;
                margin-top: 10px;
                border-radius: 7px;
                touch-action: pan-y;
                user-select: none;
                -webkit-user-select: none;
            }

            .chart {
                position: relative;
                flex: none;
            }

            .chart:first-child {
                flex: 1 1 0;
                min-height: 0;
            }

            .now {
                height: 100%;
            }

            .lane {
                height: 24px;
            }

            svg {
                position: absolute;
                top: 0;
                left: 0;
            }

            .axis {
                flex: none;
                position: relative;
                height: 18px;
                margin-top: -4px;
                font-size: 10.5px;
                line-height: 18px;
                color: var(--quiet);
            }

            .axis span {
                position: absolute;
                transform: translateX(-50%);
            }

            .grid {
                stroke: color-mix(in srgb, var(--quiet) 14%, transparent);
            }

            .ground {
                stroke: color-mix(in srgb, var(--quiet) 30%, transparent);
            }

            .today {
                stroke: var(--quiet);
                stroke-dasharray: 2 3;
            }

            .hover {
                stroke: var(--quiet);
                opacity: 0.6;
            }

            path {
                fill: none;
                stroke-linejoin: round;
            }

            .measured {
                stroke: var(--measured);
                stroke-width: 2;
            }

            .ghost {
                stroke: var(--quiet);
                stroke-width: 2;
                stroke-dasharray: 2 2;
                opacity: 0.8;
            }

            .earlier {
                stroke: color-mix(in srgb, var(--quiet) 90%, transparent);
                stroke-width: 1.5;
            }

            .area {
                fill: color-mix(in srgb, var(--quiet) 35%, transparent);
            }

            .point {
                fill: var(--measured);
                stroke: var(--card-background-color, #fff);
                stroke-width: 1.5;
            }

            .hovered {
                fill: var(--primary-text-color);
                stroke: var(--card-background-color, #fff);
                stroke-width: 1.5;
            }

            .period {
                fill: color-mix(in srgb, var(--restricted) 35%, transparent);
            }

            .period.in-force {
                fill: color-mix(in srgb, var(--restricted) 60%, transparent);
            }

            .lane .period {
                fill: var(--restricted);
            }

            .class {
                fill: var(--primary-text-color);
                font-size: 10.5px;
                text-anchor: middle;
            }

            .number {
                left: 3px;
            }

            .look-legend {
                top: 3px;
                right: 3px;
            }

            .key {
                display: inline-block;
                width: 14px;
                margin-inline-end: 4px;
                vertical-align: middle;
                border-top: 2px solid var(--measured);
            }

            .key.ghost {
                border-top: 2px dotted var(--quiet);
            }

            .unrestricted {
                position: absolute;
                inset: auto 0 0;
                height: 16px;
                font-size: 10.5px;
                line-height: 16px;
                text-align: center;
                color: var(--quiet);
                pointer-events: none;
            }

            .name,
            .peak {
                top: 3px;
                font-size: 11px;
                line-height: 16px;
            }

            .name {
                left: 3px;
            }

            .peak {
                right: 3px;
            }

            .look-tip {
                top: 4px;
            }

            .look-tip b {
                font-weight: 600;
            }

            .look-tip.over-band {
                top: auto;
                bottom: 22px;
            }

            .look-tip.beside {
                top: 50%;
                transform: translateY(-50%);
            }

            /* ---- The footer ---- */

            .footer {
                flex: none;
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 8px;
                height: 18px;
                margin-top: 10px;
            }

            .missing {
                min-width: 0;
                display: flex;
                align-items: center;
                gap: 4px;
                color: var(--quiet);
            }

            .link {
                flex: none;
                margin-inline-start: auto;
                display: flex;
                align-items: center;
                gap: 4px;
                border-radius: 4px;
                font-size: 12px;
                line-height: 18px;
                color: var(--quiet);
                text-decoration: none;
                --mdc-icon-size: 16px;
            }

            .link ha-icon {
                display: flex;
            }

            .winters:focus-visible,
            .reading:focus-visible,
            .pill:focus-visible,
            .link:focus-visible {
                outline: 2px solid var(--primary-color);
                outline-offset: 1px;
            }

            .winters:focus-visible {
                outline-offset: -2px;
            }

            @media (hover: hover) {
                .link:hover {
                    color: var(--primary-text-color);
                }

                button.pill:hover {
                    color: var(--primary-text-color);
                }

                .reading:hover .unit {
                    color: var(--primary-text-color);
                }
            }
        `
];
__decorateClass([
  n4({ attribute: false })
], FmiSeaIceCard.prototype, "hass", 2);
__decorateClass([
  n4({ attribute: false })
], FmiSeaIceCard.prototype, "layout", 2);
__decorateClass([
  r5()
], FmiSeaIceCard.prototype, "config", 2);
__decorateClass([
  r5()
], FmiSeaIceCard.prototype, "winters", 2);
__decorateClass([
  r5()
], FmiSeaIceCard.prototype, "failed", 2);
__decorateClass([
  r5()
], FmiSeaIceCard.prototype, "size", 2);
__decorateClass([
  r5()
], FmiSeaIceCard.prototype, "pointed", 2);
__decorateClass([
  r5()
], FmiSeaIceCard.prototype, "now", 2);
if (!customElements.get("fmi-sea-ice-card")) {
  console.info(
    `%c  FMI-SEA-ICE-CARD 
%c  ${CARD_VERSION}    `,
    "color: orange; font-weight: bold; background: black",
    "color: white; font-weight: bold; background: dimgray"
  );
  const registry = window;
  registry.customCards = registry.customCards ?? [];
  registry.customCards.push({
    type: "fmi-sea-ice-card",
    name: translate(browserLanguage(), "sea_ice.name"),
    description: translate(browserLanguage(), "sea_ice.description"),
    documentationURL: "https://github.com/jesmak/fmi#sea-ice-card",
    preview: true
  });
  customElements.define("fmi-sea-ice-card", FmiSeaIceCard);
}
export {
  FmiSeaIceCard
};
