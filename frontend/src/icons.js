import * as T from "react";
const _ = (e) =>
  (e.match(/\d+[xX]\d+|[A-Z]?[a-z]+|[A-Z]|\d+/g) ?? []).join(`-`).toLowerCase();
function v(e, t, n = []) {
  if (t == null)
    throw Error(`[lucide]: iconNode is required when icon name is used`);
  return {
    name: _(e),
    size: 24,
    node: t,
    ...(n.length > 0 ? { aliases: n } : {}),
  };
}
var y = (e) => {
    let t = ``,
      n = !1;
    for (let r of e)
      r === `-` || r === `_` || r <= ` `
        ? (n = t.length > 0)
        : (t.length === 0
            ? (t += r.toLowerCase())
            : (t += n ? r.toUpperCase() : r),
          (n = !1));
    return t;
  },
  b = (e) => {
    let t = y(e);
    return t.charAt(0).toUpperCase() + t.slice(1);
  },
  x = (...e) => {
    let t = new Set();
    for (let n of e)
      if (typeof n == `string`) for (let e of n.split(/\s+/)) e && t.add(e);
    return [...t].join(` `);
  },
  S = {
    xmlns: `http://www.w3.org/2000/svg`,
    width: 24,
    height: 24,
    viewBox: `0 0 24 24`,
    fill: `none`,
    stroke: `currentColor`,
    "stroke-width": 2,
    "stroke-linecap": `round`,
    "stroke-linejoin": `round`,
  };
function ee(e) {
  return e != null;
}
function C(e, t = {}) {
  let n = t.attributeNames ?? {},
    r = (e) => n[e] ?? e,
    i = e.size ?? e.width ?? S.width,
    a = e.size ?? e.height ?? S.height,
    o =
      e.aliases
        ?.filter((e) => typeof e == `string` && e.trim() !== ``)
        .map((e) => `lucide-${e}`) ?? [],
    s = [...(e.name ? [`lucide-${e.name}`] : []), ...o],
    c = t.className?.split(` `).filter(Boolean) ?? [],
    l = t.includeDefaultClasses === !1 ? x(...c) : x(`lucide`, ...s, ...c),
    u = t.strokeWidth ?? S[`stroke-width`];
  if (t.absoluteStrokeWidth) {
    let n =
      (Number(u) * Number(e.size ?? e.width ?? S.width)) /
      Number(t.size ?? t.width ?? S.width);
    Number.isFinite(n) && (u = n);
  }
  return [
    `svg`,
    {
      ...Object.entries(S).reduce((e, [t, n]) => ((e[r(t)] = n), e), {}),
      ...(`color` in t && t.color && { [r(`stroke`)]: t.color }),
      ...(`size` in t &&
        ee(t.size) && { [r(`width`)]: t.size, [r(`height`)]: t.size }),
      ...(`width` in t && ee(t.width) && { [r(`width`)]: t.width }),
      ...(`height` in t && ee(t.height) && { [r(`height`)]: t.height }),
      [r(`stroke-width`)]: u,
      ...(l && { [r(`class`)]: l }),
      [r(`viewBox`)]: `0 0 ${i} ${a}`,
      ...(t.hasA11yProp === !1 ? { [r(`aria-hidden`)]: `true` } : {}),
      ...(`attributes` in t && t.attributes),
    },
    e.node.map((e) => {
      let [n, i, a] = e,
        o = t.nonScalingStroke
          ? { [r(`vector-effect`)]: `non-scaling-stroke`, ...i }
          : i;
      return a ? [n, o, a] : [n, o];
    }),
  ];
}
function te(e, t = {}) {
  return C(e, {
    ...t,
    attributeNames: {
      ...t.attributeNames,
      class: `className`,
      "stroke-width": `strokeWidth`,
      "stroke-linecap": `strokeLinecap`,
      "stroke-linejoin": `strokeLinejoin`,
      "vector-effect": `vectorEffect`,
    },
  });
}
var w = (e) => {
    if (typeof e != `object` || !e) return !1;
    for (let t in e)
      if (
        Object.prototype.hasOwnProperty.call(e, t) &&
        (t.startsWith(`aria-`) || t === `role` || t === `title`) &&
        e[t] != null
      )
        return !0;
    return !1;
  },
  ne = T.createContext({}),
  E = () => T.useContext(ne),
  re = T.forwardRef(
    (
      {
        color: e,
        size: t,
        width: n,
        height: r,
        strokeWidth: i,
        absoluteStrokeWidth: a,
        nonScalingStroke: o,
        className: s = ``,
        children: c,
        iconNode: l = [],
        icon: u = { node: l, aliases: [], size: 24 },
        ...d
      },
      f,
    ) => {
      let {
          size: p = 24,
          strokeWidth: m = 2,
          absoluteStrokeWidth: h = !1,
          nonScalingStroke: g = !1,
          color: _ = `currentColor`,
          className: v = ``,
        } = E() ?? {},
        y = w(d),
        [b, S, ee = []] = te(u, {
          color: e ?? _,
          width: n ?? t ?? p,
          height: r ?? t ?? p,
          strokeWidth: i ?? m,
          absoluteStrokeWidth: a ?? h,
          nonScalingStroke: o ?? g,
          className: x(v, s),
          hasA11yProp: y,
          attributes: d,
        });
      return T.createElement(b, { ref: f, ...S }, [
        ...ee.map(([e, t]) => T.createElement(e, t)),
        ...(Array.isArray(c) ? c : [c]),
      ]);
    },
  );
function D(e, t = [], n = []) {
  let r = typeof e == `string` ? v(e, t, n) : e,
    i = T.forwardRef(({ className: e, ...t }, n) =>
      T.createElement(re, { ref: n, icon: r, className: e, ...t }),
    );
  return (r.name && (i.displayName = b(r.name)), i);
}
var ie = {
  name: `bell`,
  size: 24,
  node: [
    [`path`, { d: `M10.268 21a2 2 0 0 0 3.464 0`, key: `vwvbt9` }],
    [
      `path`,
      {
        d: `M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326`,
        key: `11g9vi`,
      },
    ],
  ],
};
ie.node;
var ae = D(ie),
  O = {
    name: `boxes`,
    size: 24,
    node: [
      [
        `path`,
        {
          d: `M2.97 12.92A2 2 0 0 0 2 14.63v3.24a2 2 0 0 0 .97 1.71l3 1.8a2 2 0 0 0 2.06 0L12 19v-5.5l-5-3z`,
          key: `1qlbk4`,
        },
      ],
      [`path`, { d: `m7 16.5-4.74-2.85`, key: `1o9zyk` }],
      [`path`, { d: `m7 16.5 5-3`, key: `va8pkn` }],
      [`path`, { d: `M7 16.5v5.17`, key: `jnp8gn` }],
      [
        `path`,
        {
          d: `M12 13.5V19l3.97 2.38a2 2 0 0 0 2.06 0l3-1.8a2 2 0 0 0 .97-1.71v-3.24a2 2 0 0 0-.97-1.71L17 10.5z`,
          key: `5rf302`,
        },
      ],
      [`path`, { d: `m17 16.5-5-3`, key: `8arw3v` }],
      [`path`, { d: `m17 16.5 4.74-2.85`, key: `8rfmw` }],
      [`path`, { d: `M17 16.5v5.17`, key: `k6z78m` }],
      [
        `path`,
        {
          d: `M7.97 4.42A2 2 0 0 0 7 6.13v4.37l5 3 5-3V6.13a2 2 0 0 0-.97-1.71l-3-1.8a2 2 0 0 0-2.06 0z`,
          key: `l0qva1`,
        },
      ],
      [`path`, { d: `M12 8 7.26 5.15`, key: `1vbdud` }],
      [`path`, { d: `m12 8 4.74-2.85`, key: `3rx089` }],
      [`path`, { d: `M12 13.5V8`, key: `1io7kd` }],
    ],
  };
O.node;
var oe = D(O),
  se = {
    name: `cake-slice`,
    size: 24,
    node: [
      [`path`, { d: `M16 13H3`, key: `1wpj08` }],
      [`path`, { d: `M16 17H3`, key: `3lvfcd` }],
      [
        `path`,
        {
          d: `m7.2 7.9-3.388 2.5A2 2 0 0 0 3 12.01V20a1 1 0 0 0 1 1h16a1 1 0 0 0 1-1v-8.654c0-2-2.44-6.026-6.44-8.026a1 1 0 0 0-1.082.057L10.4 5.6`,
          key: `1gmhf7`,
        },
      ],
      [`circle`, { cx: `9`, cy: `7`, r: `2`, key: `1305pl` }],
    ],
  };
se.node;
var ce = D(se),
  le = {
    name: `calendar-clock`,
    size: 24,
    node: [
      [`path`, { d: `M16 2v3`, key: `otl347` }],
      [`path`, { d: `M17 15.5v1.7l1 .625`, key: `100ewj` }],
      [
        `path`,
        {
          d: `M21 8.936V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h3.935`,
          key: `bb81qd`,
        },
      ],
      [`path`, { d: `M3 9h9.873`, key: `7y8bi6` }],
      [`path`, { d: `M8 2v3`, key: `1ioesn` }],
      [`circle`, { cx: `17`, cy: `17`, r: `5`, key: `1op1d2` }],
    ],
  };
le.node;
var ue = D(le),
  de = {
    name: `calendar-days`,
    size: 24,
    node: [
      [`path`, { d: `M8 2v3`, key: `1ioesn` }],
      [`path`, { d: `M16 2v3`, key: `otl347` }],
      [
        `rect`,
        { x: `3`, y: `3`, width: `18`, height: `18`, rx: `2`, key: `h1oib` },
      ],
      [`path`, { d: `M3 9h18`, key: `1pudct` }],
      [`path`, { d: `M8 13h.01`, key: `1sbv64` }],
      [`path`, { d: `M12 13h.01`, key: `y0uutt` }],
      [`path`, { d: `M16 13h.01`, key: `wip0gl` }],
      [`path`, { d: `M8 17h.01`, key: `p3bg7i` }],
      [`path`, { d: `M12 17h.01`, key: `p32p05` }],
      [`path`, { d: `M16 17h.01`, key: `ql8jdd` }],
    ],
  };
de.node;
var fe = D(de),
  pe = {
    name: `chart-column`,
    size: 24,
    node: [
      [`path`, { d: `M3 3v16a2 2 0 0 0 2 2h16`, key: `c24i48` }],
      [`path`, { d: `M18 17V9`, key: `2bz60n` }],
      [`path`, { d: `M13 17V5`, key: `1frdt8` }],
      [`path`, { d: `M8 17v-3`, key: `17ska0` }],
    ],
    aliases: [`bar-chart-3`],
  };
pe.node;
var me = D(pe),
  he = {
    name: `chevron-left`,
    size: 24,
    node: [[`path`, { d: `m15 18-6-6 6-6`, key: `1wnfg3` }]],
  };
he.node;
var ge = D(he),
  _e = {
    name: `chevron-right`,
    size: 24,
    node: [[`path`, { d: `m9 18 6-6-6-6`, key: `mthhwq` }]],
  };
_e.node;
var ve = D(_e),
  ye = {
    name: `clock-3`,
    size: 24,
    node: [
      [`circle`, { cx: `12`, cy: `12`, r: `10`, key: `1mglay` }],
      [`path`, { d: `M12 6v6h4`, key: `135r8i` }],
    ],
  };
ye.node;
var be = D(ye),
  k = {
    name: `ellipsis`,
    size: 24,
    node: [
      [`circle`, { cx: `12`, cy: `12`, r: `1`, key: `41hilf` }],
      [`circle`, { cx: `19`, cy: `12`, r: `1`, key: `1wjl8i` }],
      [`circle`, { cx: `5`, cy: `12`, r: `1`, key: `1pcz8c` }],
    ],
    aliases: [`more-horizontal`],
  };
k.node;
var A = D(k),
  xe = {
    name: `list-checks`,
    size: 24,
    node: [
      [`path`, { d: `M13 5h8`, key: `a7qcls` }],
      [`path`, { d: `M13 12h8`, key: `h98zly` }],
      [`path`, { d: `M13 19h8`, key: `c3s6r1` }],
      [`path`, { d: `m3 17 2 2 4-4`, key: `1jhpwq` }],
      [`path`, { d: `m3 7 2 2 4-4`, key: `1obspn` }],
    ],
  };
xe.node;
var Se = D(xe),
  Ce = {
    name: `log-out`,
    size: 24,
    node: [
      [`path`, { d: `m16 17 5-5-5-5`, key: `1bji2h` }],
      [`path`, { d: `M21 12H9`, key: `dn1m92` }],
      [`path`, { d: `M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4`, key: `1uf3rs` }],
    ],
  };
Ce.node;
var we = D(Ce),
  Te = {
    name: `play`,
    size: 24,
    node: [
      [
        `path`,
        {
          d: `M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z`,
          key: `10ikf1`,
        },
      ],
    ],
  };
Te.node;
var j = D(Te),
  Ee = {
    name: `receipt-text`,
    size: 24,
    node: [
      [`path`, { d: `M13 16H8`, key: `wsln4y` }],
      [`path`, { d: `M14 8H8`, key: `1l3xfs` }],
      [`path`, { d: `M16 12H8`, key: `1fr5h0` }],
      [
        `path`,
        {
          d: `M4 3a1 1 0 0 1 1-1 1.3 1.3 0 0 1 .7.2l.933.6a1.3 1.3 0 0 0 1.4 0l.934-.6a1.3 1.3 0 0 1 1.4 0l.933.6a1.3 1.3 0 0 0 1.4 0l.933-.6a1.3 1.3 0 0 1 1.4 0l.934.6a1.3 1.3 0 0 0 1.4 0l.933-.6A1.3 1.3 0 0 1 19 2a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1 1.3 1.3 0 0 1-.7-.2l-.933-.6a1.3 1.3 0 0 0-1.4 0l-.934.6a1.3 1.3 0 0 1-1.4 0l-.933-.6a1.3 1.3 0 0 0-1.4 0l-.933.6a1.3 1.3 0 0 1-1.4 0l-.934-.6a1.3 1.3 0 0 0-1.4 0l-.933.6a1.3 1.3 0 0 1-.7.2 1 1 0 0 1-1-1z`,
          key: `ycz6yz`,
        },
      ],
    ],
  };
Ee.node;
var et = D(Ee),
  tt = {
    name: `refresh-cw`,
    size: 24,
    node: [
      [
        `path`,
        {
          d: `M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8`,
          key: `v9h5vc`,
        },
      ],
      [`path`, { d: `M21 3v5h-5`, key: `1q7to0` }],
      [
        `path`,
        {
          d: `M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16`,
          key: `3uifl3`,
        },
      ],
      [`path`, { d: `M8 16H3v5`, key: `1cv678` }],
    ],
  };
tt.node;
var nt = D(tt),
  rt = {
    name: `settings`,
    size: 24,
    node: [
      [
        `path`,
        {
          d: `M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915`,
          key: `1i5ecw`,
        },
      ],
      [`circle`, { cx: `12`, cy: `12`, r: `3`, key: `1v7zrd` }],
    ],
  };
rt.node;
var it = D(rt),
  at = {
    name: `smartphone`,
    size: 24,
    node: [
      [
        `rect`,
        {
          x: `6`,
          y: `2`,
          width: `12`,
          height: `20`,
          rx: `2`,
          ry: `2`,
          key: `681lq1`,
        },
      ],
      [`path`, { d: `M12 18h.01`, key: `mhygvu` }],
    ],
  };
at.node;
var ot = D(at),
  st = {
    name: `users`,
    size: 24,
    node: [
      [
        `path`,
        { d: `M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2`, key: `1yyitq` },
      ],
      [`path`, { d: `M16 3.128a4 4 0 0 1 0 7.744`, key: `16gr8j` }],
      [`path`, { d: `M22 21v-2a4 4 0 0 0-3-3.87`, key: `kshegd` }],
      [`circle`, { cx: `9`, cy: `7`, r: `4`, key: `nufk8` }],
    ],
  };
st.node;
var ct = D(st),
  lt = {
    name: `x`,
    size: 24,
    node: [
      [`path`, { d: `M18 6 6 18`, key: `1bl5f8` }],
      [`path`, { d: `m6 6 12 12`, key: `d8bk6v` }],
    ],
  };
lt.node;
var ut = D(lt),
  dt = {
    name: `zoom-in`,
    size: 24,
    node: [
      [`circle`, { cx: `11`, cy: `11`, r: `8`, key: `4ej97u` }],
      [`line`, { x1: `21`, x2: `16.65`, y1: `21`, y2: `16.65`, key: `13gj7c` }],
      [`line`, { x1: `11`, x2: `11`, y1: `8`, y2: `14`, key: `1vmskp` }],
      [`line`, { x1: `8`, x2: `14`, y1: `11`, y2: `11`, key: `durymu` }],
    ],
  };
dt.node;
var ft = D(dt),
  pt = {
    name: `zoom-out`,
    size: 24,
    node: [
      [`circle`, { cx: `11`, cy: `11`, r: `8`, key: `4ej97u` }],
      [`line`, { x1: `21`, x2: `16.65`, y1: `21`, y2: `16.65`, key: `13gj7c` }],
      [`line`, { x1: `8`, x2: `14`, y1: `11`, y2: `11`, key: `durymu` }],
    ],
  };
pt.node;
const mt = D(pt);
export {
  ae,
  oe,
  ce,
  ue,
  fe,
  me,
  ge,
  ve,
  be,
  A,
  Se,
  we,
  j,
  et,
  nt,
  it,
  ot,
  ct,
  ut,
  ft,
  mt,
};
