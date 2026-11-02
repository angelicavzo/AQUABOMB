// ===== generador.js =====  FASE 4: CÓDIGO INTERMEDIO DE TRES DIRECCIONES
// Operandos: nombre de variable ("t1", "n") o literal {lit: valor}
function generar(ast) {
  const cod = []; let nt = 0, nl = 0, lin = 0;
  const T = () => "t" + (++nt), L = () => "L" + (++nl);
  const em = o => cod.push({ ...o, l: lin });
  const lit = v => ({ lit: v });
 
  function ex(e) {
    switch (e.k) {
      case "num": case "str": case "bool": return lit(e.v);
      case "var": return e.n;
      case "lista": case "tupla": { const it = e.items.map(ex), d = T(); em({ op: "lista", d, items: it }); return d; }
      case "idx": { const o = ex(e.o), i = ex(e.i), d = T(); em({ op: "idx", d, x: o, y: i }); return d; }
      case "not": { const a = ex(e.a), d = T(); em({ op: "not", d, x: a }); return d; }
      case "llamada": { const a = e.args.map(ex), d = T(); em({ op: "call", d, f: e.f, args: a }); return d; }
      case "bin": {
        if (e.op === "and" || e.op === "or") { // cortocircuito
          const d = T(), f = L();
          em({ op: "copy", d, x: ex(e.a) });
          em({ op: e.op === "and" ? "iffalse" : "iftrue", x: d, L: f });
          em({ op: "copy", d, x: ex(e.b) });
          em({ op: "label", L: f }); return d;
        }
        const a = ex(e.a), b = ex(e.b), d = T(); em({ op: "bin", d, x: a, o: e.op, y: b }); return d;
      }
    }
  }
  function st(s) {
    lin = s.l;
    switch (s.k) {
      case "asig": em({ op: "copy", d: s.n, x: ex(s.e) }); break;
      case "sumasig": { const v = ex(s.e), t = T(); em({ op: "bin", d: t, x: s.n, o: "+", y: v }); em({ op: "copy", d: s.n, x: t }); break; }
      case "agregar": em({ op: "append", n: s.n, x: ex(s.e) }); break;
      case "ordenar": em({ op: "sort", n: s.n, desc: s.desc }); break;
      case "print": em({ op: "print", x: s.e ? ex(s.e) : null, fmt: s.fmt }); break;
      case "si": {
        const c = ex(s.c), Le = L(), Lf = L();
        em({ op: "iffalse", x: c, L: Le }); s.a.forEach(st);
        if (s.b) { em({ op: "goto", L: Lf }); em({ op: "label", L: Le }); s.b.forEach(st); em({ op: "label", L: Lf }); }
        else em({ op: "label", L: Le });
        break;
      }
      case "foreach": { // for n in lista  ->  contador + comparación + saltos
        const it = ex(s.it), i = "_i" + (++nt), n = T(), c = T(), x = T(), L1 = L(), L2 = L();
        em({ op: "copy", d: i, x: lit(0) }); em({ op: "label", L: L1 });
        em({ op: "len", d: n, x: it }); em({ op: "bin", d: c, x: i, o: "<", y: n }); em({ op: "iffalse", x: c, L: L2 });
        if (s.vars.length === 1) em({ op: "idx", d: s.vars[0], x: it, y: i });
        else { em({ op: "idx", d: x, x: it, y: i }); s.vars.forEach((v, k) => em({ op: "idx", d: v, x, y: lit(k) })); }
        s.cuerpo.forEach(st); lin = s.l;
        em({ op: "bin", d: i, x: i, o: "+", y: lit(1) }); em({ op: "goto", L: L1 }); em({ op: "label", L: L2 });
        break;
      }
      case "para": { // for (init; cond; paso)
        const L1 = L(), L2 = L();
        st(s.init); lin = s.l; em({ op: "label", L: L1 });
        const c = ex(s.c); em({ op: "iffalse", x: c, L: L2 });
        s.cuerpo.forEach(st); st(s.paso); lin = s.l;
        em({ op: "goto", L: L1 }); em({ op: "label", L: L2 });
        break;
      }
    }
  }
  ast.forEach(st);
  return cod;
}
 
// Para mostrar el código intermedio en el panel "Ver compilación"
function textoInstruccion(i) {
  const f = v => (v && typeof v === "object" && "lit" in v) ? JSON.stringify(v.lit) : v;
  switch (i.op) {
    case "copy": return `${i.d} = ${f(i.x)}`;
    case "bin": return `${i.d} = ${f(i.x)} ${i.o} ${f(i.y)}`;
    case "idx": return `${i.d} = ${f(i.x)}[${f(i.y)}]`;
    case "len": return `${i.d} = len ${f(i.x)}`;
    case "not": return `${i.d} = not ${f(i.x)}`;
    case "lista": return `${i.d} = [${i.items.map(f).join(", ")}]`;
    case "call": return `${i.d} = call ${i.f}, ${i.args.map(f).join(", ")}`;
    case "iffalse": return `ifFalse ${f(i.x)} goto ${i.L}`;
    case "iftrue": return `ifTrue ${f(i.x)} goto ${i.L}`;
    case "goto": return `goto ${i.L}`;
    case "label": return `${i.L}:`;
    case "append": return `append ${i.n}, ${f(i.x)}`;
    case "sort": return `sort ${i.n}, ${i.desc ? "desc" : "asc"}`;
    case "print": return `print ${i.x === null ? "" : f(i.x)}`;
  }
}