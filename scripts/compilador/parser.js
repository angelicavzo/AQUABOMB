// ===== parser.js =====  FASE 2: ANÁLISIS SINTÁCTICO (descendente recursivo LL(1))
// Python y C producen el MISMO tipo de árbol. Nodos:
// asig, sumasig, agregar, ordenar, print, si, foreach (Python), para (C)
// Expresiones: num, str, bool, var, idx, llamada, lista, tupla, bin, not
class Parser {
  constructor(tokens, lenguaje) { this.tk = tokens; this.p = 0; this.len = lenguaje; }
  get act() { return this.tk[this.p]; }
  esV(v) { const t = this.act; return t.t !== "STR" && t.t !== "NUM" && t.v === v; }
  tomar() { return this.tk[this.p++]; }
  acepta(v) { if (this.esV(v)) { this.p++; return true; } return false; }
  linea() { const t = this.act; return (["NEWLINE", "EOF", "DEDENT", "INDENT"].includes(t.t) && this.p > 0) ? this.tk[this.p - 1].l : t.l; }
  desc(t) { return t.t === "EOF" ? "el final del programa" : t.t === "NEWLINE" ? "el fin de la línea" : `«${t.v}»`; }
  error(msg) { return new ErrorCompilador("sintáctico", this.linea(), msg); }
  espera(v, extra) {
    if (!this.esV(v)) throw this.error(`falta «${v}»${extra ? " " + extra : ""} (se encontró ${this.desc(this.act)}).`);
    return this.tomar();
  }
  idTok() { if (this.act.t !== "ID") throw this.error(`se esperaba un nombre de variable y se encontró ${this.desc(this.act)}.`); return this.tomar(); }
 
  programa() { const s = []; while (this.act.t !== "EOF") s.push(this.sentencia()); return s; }
 
  sentencia() {
    if (this.esV("for")) return this.len === "python" ? this.paraPy() : this.paraC();
    if (this.esV("if")) return this.si();
    if (this.len === "python") {
      const s = this.simplePy();
      if (this.act.t !== "NEWLINE") throw this.error(`sobra ${this.desc(this.act)} al final de la instrucción.`);
      this.p++; return s;
    }
    const s = this.simpleC(); this.espera(";"); return s;
  }
 
  // ---------- Python ----------
  simplePy() {
    const t = this.act, l = t.l;
    if (t.t === "INDENT") throw this.error("sangría inesperada: esta línea no debería estar más a la derecha.");
    if (this.esV("print")) { this.p++; this.espera("("); const e = this.expr(); this.espera(")"); return { k: "print", e, fmt: null, l }; }
    if (t.t === "ID") {
      const n = this.tomar().v;
      if (this.acepta("=")) return { k: "asig", n, e: this.expr(), l };
      if (this.acepta("+=")) return { k: "sumasig", n, e: this.expr(), l };
      if (this.acepta(".")) {
        const m = this.idTok().v; this.espera("(");
        if (m === "append") { const e = this.expr(); this.espera(")"); return { k: "agregar", n, e, l }; }
        if (m === "sort") {
          let desc = false;
          if (this.acepta("reverse")) { this.espera("="); this.espera("True"); desc = true; }
          this.espera(")"); return { k: "ordenar", n, desc, l };
        }
        throw new ErrorCompilador("sintáctico", l, `el método «${m}» no está disponible en el juego. Usa append o sort.`);
      }
      throw this.error(`después de «${n}» se esperaba «=», «+=» o un método, y se encontró ${this.desc(this.act)}.`);
    }
    throw this.error(`instrucción no reconocida: ${this.desc(t)}.`);
  }
  paraPy() {
    const l = this.tomar().l; const vars = [this.idTok().v];
    while (this.acepta(",")) vars.push(this.idTok().v);
    this.espera("in"); const it = this.expr();
    return { k: "foreach", vars, it, cuerpo: this.bloquePy("al final del for"), l };
  }
  bloquePy(donde) {
    this.espera(":", donde);
    if (this.act.t !== "NEWLINE") throw this.error("después de «:» debe ir un salto de línea.");
    this.p++;
    if (this.act.t !== "INDENT") throw this.error("falta la sangría (4 espacios) después de «:».");
    this.p++;
    const s = [];
    while (this.act.t !== "DEDENT" && this.act.t !== "EOF") s.push(this.sentencia());
    if (this.act.t === "DEDENT") this.p++;
    return s;
  }
 
  // ---------- C ----------
  simpleC() {
    const t = this.act, l = t.l;
    if (this.esV("int") || this.esV("char")) return this.declC();
    if (t.t === "ID") {
      const sig = this.tk[this.p + 1];
      if (sig.t === "SIGNO" && sig.v === "(") { // llamada como instrucción
        const n = this.tomar().v; this.p++;
        const args = this.args(); this.espera(")");
        if (n === "printf") {
          if (!args.length || args[0].k !== "str") throw new ErrorCompilador("sintáctico", l, "printf debe empezar con un texto, por ejemplo printf(\"%d \", x);");
          return { k: "print", e: args[1] || null, fmt: args[0].v, l };
        }
        if ((n === "ordenar" || n === "ordenar_desc") && args[0] && args[0].k === "var") return { k: "ordenar", n: args[0].n, desc: n === "ordenar_desc", l };
        throw new ErrorCompilador("sintáctico", l, `la función «${n}» no está disponible en el juego. Usa printf, ordenar u ordenar_desc.`);
      }
      const n = this.tomar().v;
      if (this.acepta("=")) return { k: "asig", n, e: this.expr(), l };
      if (this.acepta("+=")) return { k: "sumasig", n, e: this.expr(), l };
      if (this.acepta("++")) return { k: "sumasig", n, e: { k: "num", v: 1, l }, l };
      throw this.error(`después de «${n}» se esperaba «=», «+=» o «++», y se encontró ${this.desc(this.act)}.`);
    }
    throw this.error(`instrucción no reconocida: ${this.desc(t)}.`);
  }
  declC() {
    const l = this.act.l, tipo = this.tomar().v;
    const ptr = this.acepta("*"); const n = this.idTok().v; let arr = false;
    if (this.acepta("[")) { arr = true; if (this.act.t === "NUM") this.p++; this.espera("]"); }
    let e = null; if (this.acepta("=")) e = this.expr();
    if (!e) e = { k: "num", v: 0, l };
    const simple = !arr && !ptr;
    return { k: "asig", n, e, decl: true, tipoDecl: simple ? (tipo === "int" ? "int" : "str") : null, l };
  }
  paraC() {
    const l = this.tomar().l; this.espera("(");
    const init = this.simpleC(); this.espera(";");
    const c = this.expr(); this.espera(";");
    const paso = this.simpleC(); this.espera(")");
    return { k: "para", init, c, paso, cuerpo: this.bloqueC(), l };
  }
  bloqueC() {
    if (this.acepta("{")) { const s = []; while (!this.esV("}") && this.act.t !== "EOF") s.push(this.sentencia()); this.espera("}"); return s; }
    return [this.sentencia()];
  }
 
  // ---------- común ----------
  si() {
    const l = this.tomar().l; let c;
    if (this.len === "python") c = this.expr(); else { this.espera("("); c = this.expr(); this.espera(")"); }
    const bloque = () => this.len === "python" ? this.bloquePy("al final del if") : this.bloqueC();
    const a = bloque(); let b = null;
    if (this.acepta("else")) b = this.len === "python" ? this.bloquePy("después de else") : this.bloqueC();
    return { k: "si", c, a, b, l };
  }
  args() { return this.lista(")"); }
  lista(cierre) {
    const it = [];
    if (!this.esV(cierre)) { it.push(this.expr()); while (this.acepta(",")) { if (this.esV(cierre)) break; it.push(this.expr()); } }
    return it;
  }
  // precedencia: or < and < not < comparación < suma < % *
  expr() { let a = this.conj(); while (this.esV("or") || this.esV("||")) { const l = this.tomar().l; a = { k: "bin", op: "or", a, b: this.conj(), l }; } return a; }
  conj() { let a = this.neg(); while (this.esV("and") || this.esV("&&")) { const l = this.tomar().l; a = { k: "bin", op: "and", a, b: this.neg(), l }; } return a; }
  neg() { if (this.esV("not") || this.esV("!")) { const l = this.tomar().l; return { k: "not", a: this.neg(), l }; } return this.comp(); }
  comp() {
    const a = this.suma();
    if (this.esV("=")) throw this.error("en una condición se compara con «==», no con «=».");
    if (["==", "!=", "<", "<=", ">", ">="].some(o => this.esV(o))) { const t = this.tomar(); return { k: "bin", op: t.v, a, b: this.suma(), l: t.l }; }
    return a;
  }
  suma() { let a = this.term(); while (this.esV("+") || this.esV("-")) { const t = this.tomar(); a = { k: "bin", op: t.v, a, b: this.term(), l: t.l }; } return a; }
  term() { let a = this.factor(); while (this.esV("%") || this.esV("*")) { const t = this.tomar(); a = { k: "bin", op: t.v, a, b: this.factor(), l: t.l }; } return a; }
  factor() {
    const t = this.act, l = t.l;
    if (t.t === "NUM") { this.p++; return { k: "num", v: Number(t.v), l }; }
    if (t.t === "STR") { this.p++; return { k: "str", v: t.v, l }; }
    if (this.esV("True") || this.esV("False")) { this.p++; return { k: "bool", v: t.v === "True", l }; }
    if (t.t === "ID") {
      this.p++; let e = { k: "var", n: t.v, l };
      for (;;) {
        if (this.acepta("[")) { const i = this.expr(); this.espera("]"); e = { k: "idx", o: e, i, l }; }
        else if (this.acepta(".")) { const m = this.idTok().v; this.espera("(", `después del método «${m}»`); const a = this.args(); this.espera(")"); e = { k: "llamada", f: m, args: [e, ...a], l }; }
        else if (e.k === "var" && this.esV("(")) { this.p++; const a = this.args(); this.espera(")"); e = { k: "llamada", f: t.v, args: a, l }; }
        else break;
      }
      return e;
    }
    if (this.acepta("(")) {
      const items = [this.expr()]; let tupla = false;
      while (this.acepta(",")) { tupla = true; items.push(this.expr()); }
      this.espera(")"); return tupla ? { k: "tupla", items, l } : items[0];
    }
    if (this.esV("[") || this.esV("{")) { const cierre = this.tomar().v === "[" ? "]" : "}"; const items = this.lista(cierre); this.espera(cierre); return { k: "lista", items, l }; }
    throw this.error(`no se esperaba ${this.desc(t)} en este lugar.`);
  }
}