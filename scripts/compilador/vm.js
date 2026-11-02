// ===== vm.js =====  FASE 5: MÁQUINA VIRTUAL (ejecuta el código intermedio)
const LIMITE_INSTRUCCIONES = 10000;
 
function formatear(x) {
  if (Array.isArray(x)) return "[" + x.map(e => typeof e === "string" ? `'${e}'` : formatear(e)).join(", ") + "]";
  if (x === true) return "True";
  if (x === false) return "False";
  return String(x);
}
 
function ejecutar(cod) {
  const v = {}, etq = {};
  cod.forEach((i, k) => { if (i.op === "label") etq[i.L] = k; });
  let out = "", pc = 0, pasos = 0;
  const val = x => (x && typeof x === "object" && "lit" in x) ? x.lit : v[x];
  const cmp = (a, b) => a < b ? -1 : a > b ? 1 : 0;
 
  while (pc < cod.length) {
    if (++pasos > LIMITE_INSTRUCCIONES) throw new ErrorCompilador("ejecución", cod[pc].l, "el programa ejecutó demasiadas instrucciones. Revisa si el ciclo termina.");
    const i = cod[pc++];
    const err = m => new ErrorCompilador("ejecución", i.l, m);
    switch (i.op) {
      case "copy": v[i.d] = val(i.x); break;
      case "lista": v[i.d] = i.items.map(val); break;
      case "len": v[i.d] = val(i.x).length; break;
      case "not": v[i.d] = !val(i.x); break;
      case "idx": {
        const o = val(i.x), k = val(i.y);
        if (!(k >= 0 && k < o.length)) throw err(`la posición ${k} no existe (la lista tiene ${o.length} elementos).`);
        v[i.d] = o[k]; break;
      }
      case "bin": {
        const a = val(i.x), b = val(i.y);
        switch (i.o) {
          case "+": v[i.d] = a + b; break; case "-": v[i.d] = a - b; break; case "*": v[i.d] = a * b; break;
          case "%": if (b === 0) throw err("división entre cero."); v[i.d] = ((a % b) + b) % b; break;
          case "==": v[i.d] = a === b; break; case "!=": v[i.d] = a !== b; break;
          case "<": v[i.d] = a < b; break; case ">": v[i.d] = a > b; break;
          case "<=": v[i.d] = a <= b; break; case ">=": v[i.d] = a >= b; break;
        }
        break;
      }
      case "call": {
        const a = i.args.map(val), s = a[0];
        const F = {
          isalpha: () => /^[A-Za-z]$/.test(s), isdigit: () => /^[0-9]$/.test(s),
          upper: () => s.toUpperCase(), toupper: () => s.toUpperCase(),
          lower: () => s.toLowerCase(), tolower: () => s.toLowerCase(),
          len: () => s.length, strlen: () => s.length, strcmp: () => cmp(a[0], a[1]),
        };
        v[i.d] = F[i.f](); break;
      }
      case "append": v[i.n].push(val(i.x)); break;
      case "sort": v[i.n].sort((a, b) => i.desc ? cmp(b, a) : cmp(a, b)); break;
      case "iffalse": if (!val(i.x)) pc = etq[i.L]; break;
      case "iftrue": if (val(i.x)) pc = etq[i.L]; break;
      case "goto": pc = etq[i.L]; break;
      case "print": {
        const x = i.x === null ? null : val(i.x);
        if (i.fmt === null) out += formatear(x) + "\n";
        else out += i.fmt.replace(/%[dcsi]/, () => x === null ? "" : formatear(x));
        break;
      }
    }
  }
  return { salida: out };
}