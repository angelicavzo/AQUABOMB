// ===== semantico.js =====  FASE 3: ANÁLISIS SEMÁNTICO (tabla de símbolos y tipos)
// Tipos: "int", "str", "bool", "lista:int", "lista:str", "lista:tupla:int,str", "tupla:int,str", "?"
const FUNCIONES = {
  isalpha: { t: "bool", arg: "str" }, isdigit: { t: "bool", arg: "str" },
  upper: { t: "str", arg: "str" }, lower: { t: "str", arg: "str" },
  toupper: { t: "str", arg: "str" }, tolower: { t: "str", arg: "str" },
  len: { t: "int", arg: "any" }, strlen: { t: "int", arg: "str" },
  strcmp: { t: "int", arg: "str", n: 2 },
};
const nombreTipo = t => t === "int" ? "un número" : t === "str" ? "un texto" : t === "bool" ? "un verdadero/falso" : t.startsWith("lista") ? "una lista" : "un dato";
const compatible = (a, b) => a === b || a.includes("?") || b.includes("?");
 
function distancia(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++)
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}
 
function analizar(ast, lenguaje) {
  const tabla = [];
  const ambitos = [{ nombre: "Global", vars: new Map() }];
  const tope = () => ambitos[ambitos.length - 1];
  const err = (l, m) => new ErrorCompilador("semántico", l, m);
  const buscar = n => { for (let i = ambitos.length - 1; i >= 0; i--) if (ambitos[i].vars.has(n)) return ambitos[i].vars.get(n); return null; };
  const definir = (n, tipo, l) => { const s = { nombre: n, tipo, linea: l, ambito: tope().nombre }; tope().vars.set(n, s); tabla.push(s); return s; };
  const existente = (n, l) => {
    const s = buscar(n); if (s) return s;
    const todos = ambitos.flatMap(a => [...a.vars.keys()]);
    const cerca = todos.find(m => distancia(n, m) <= 2);
    throw err(l, `la variable «${n}» no está definida.` + (cerca ? ` ¿Quisiste escribir «${cerca}»?` : ""));
  };
 
  function tipo(e) {
    switch (e.k) {
      case "num": return "int";
      case "str": return "str";
      case "bool": return "bool";
      case "var": return existente(e.n, e.l).tipo;
      case "lista": { const ts = e.items.map(tipo); return ts.length ? "lista:" + ts[0] : "lista:?"; }
      case "tupla": return "tupla:" + e.items.map(tipo).join(",");
      case "not": tipo(e.a); return "bool";
      case "idx": {
        const to = tipo(e.o), ti = tipo(e.i);
        if (ti !== "int" && ti !== "?") throw err(e.l, "la posición entre [ ] debe ser un número entero.");
        if (to === "str") return "str";
        if (to.startsWith("lista:")) return to.slice(6);
        if (to.startsWith("tupla:")) return to.slice(6).split(",")[e.i.v] || "?";
        throw err(e.l, `no se puede usar [ ] sobre ${nombreTipo(to)}.`);
      }
      case "llamada": {
        const f = FUNCIONES[e.f];
        const ts = e.args.map(tipo);
        if (!f) throw err(e.l, `«${e.f}» no está disponible en el juego.`);
        if (ts.length !== (f.n || 1)) throw err(e.l, `«${e.f}» necesita ${f.n || 1} dato(s) y recibió ${ts.length}.`);
        if (f.arg === "str" && ts.some(t => t !== "str" && t !== "?")) throw err(e.l, `«${e.f}» solo funciona con texto o caracteres, pero aquí recibió ${nombreTipo(ts.find(t => t !== "str"))}.`);
        if (f.arg === "any" && !(ts[0] === "str" || ts[0].startsWith("lista"))) throw err(e.l, "len solo funciona con listas o textos.");
        return f.t;
      }
      case "bin": {
        const a = tipo(e.a), b = tipo(e.b), op = e.op;
        if (op === "and" || op === "or") return "bool";
        if (["%", "*", "-"].includes(op)) { if (a !== "int" && a !== "?" || b !== "int" && b !== "?") throw err(e.l, `no se puede usar «${op}» con ${nombreTipo(a !== "int" ? a : b)}.`); return "int"; }
        if (op === "+") { if (a === "int" && b === "int") return "int"; if (a === "str" && b === "str") return "str"; throw err(e.l, `no se puede sumar ${nombreTipo(a)} con ${nombreTipo(b)}.`); }
        if (!compatible(a, b)) throw err(e.l, `no se puede comparar ${nombreTipo(a)} con ${nombreTipo(b)}.`);
        return "bool";
      }
    }
  }
 
  function st(s) {
    switch (s.k) {
      case "asig": {
        const te = tipo(s.e);
        if (s.decl) {
          if (tope().vars.has(s.n)) throw err(s.l, `la variable «${s.n}» ya fue declarada en este bloque.`);
          if (s.tipoDecl && !compatible(te, s.tipoDecl)) throw err(s.l, `no se puede guardar ${nombreTipo(te)} en una variable de tipo ${s.tipoDecl === "int" ? "int" : "char"}.`);
          definir(s.n, s.tipoDecl || te, s.l);
        } else {
          const ex = buscar(s.n);
          if (!ex) { if (lenguaje === "c") existente(s.n, s.l); definir(s.n, te, s.l); }
          else if (lenguaje === "c" && !compatible(ex.tipo, te)) throw err(s.l, `no se puede guardar ${nombreTipo(te)} en «${s.n}», que es ${nombreTipo(ex.tipo)}.`);
          else if (lenguaje === "python") ex.tipo = te;
        }
        break;
      }
      case "sumasig": { const v = existente(s.n, s.l), te = tipo(s.e); if (!compatible(v.tipo, te)) throw err(s.l, `no se puede sumar ${nombreTipo(te)} a «${s.n}», que es ${nombreTipo(v.tipo)}.`); break; }
      case "agregar": {
        const v = existente(s.n, s.l), te = tipo(s.e);
        if (v.tipo === "str") throw err(s.l, "append no funciona con un texto; para agregar a un texto usa «+=».");
        if (!v.tipo.startsWith("lista")) throw err(s.l, `«${s.n}» no es una lista.`);
        if (v.tipo === "lista:?") v.tipo = "lista:" + te;
        break;
      }
      case "ordenar": { const v = existente(s.n, s.l); if (!v.tipo.startsWith("lista")) throw err(s.l, `solo se puede ordenar una lista, y «${s.n}» es ${nombreTipo(v.tipo)}.`); break; }
      case "print": if (s.e) tipo(s.e); break;
      case "si": tipo(s.c); s.a.forEach(st); if (s.b) s.b.forEach(st); break;
      case "foreach": {
        const ti = tipo(s.it);
        let el = ti === "str" ? "str" : ti.startsWith("lista:") ? ti.slice(6) : null;
        if (!el) throw err(s.l, "solo se puede recorrer una lista o un texto.");
        ambitos.push({ nombre: "Ciclo for", vars: new Map() });
        if (s.vars.length === 1) definir(s.vars[0], el, s.l);
        else {
          const comp = el.startsWith("tupla:") ? el.slice(6).split(",") : [];
          if (comp.length !== s.vars.length) throw err(s.l, `cada elemento tiene ${comp.length} datos y el for pide ${s.vars.length} variables.`);
          s.vars.forEach((v, i) => definir(v, comp[i], s.l));
        }
        s.cuerpo.forEach(st); ambitos.pop(); break;
      }
      case "para": ambitos.push({ nombre: "Ciclo for", vars: new Map() }); st(s.init); tipo(s.c); s.cuerpo.forEach(st); st(s.paso); ambitos.pop(); break;
    }
  }
  ast.forEach(st);
  return { tabla };
}