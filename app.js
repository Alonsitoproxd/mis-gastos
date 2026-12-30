let gastos = JSON.parse(localStorage.getItem("gastos")) || [];

const $ = (id) => document.getElementById(id);

function guardar() {
  localStorage.setItem("gastos", JSON.stringify(gastos));
}

function anotar(tipo, monto, categoria, billetera) {
  gastos.push({ tipo, monto, categoria, billetera, fecha: new Date().toISOString() });
  guardar();
  mostrar();
}

function mostrar() {
  $("lista").innerHTML = "";
  const saldo = { Yape: 0, Efectivo: 0 };
  let gastado = 0;

  gastos.forEach((g, i) => {
    const centimos = Math.round(g.monto * 100);
    const esIngreso = g.tipo === "Ingreso";

    if (esIngreso) {
      saldo[g.billetera] += centimos;
    } else {
      saldo[g.billetera] -= centimos;
      gastado += centimos;
    }

    const item = document.createElement("li");
    const fecha = new Date(g.fecha).toLocaleDateString("es-PE");
    const signo = esIngreso ? "+" : "-";
    item.textContent = `${fecha} - ${g.categoria} ${signo}S/ ${g.monto.toFixed(2)} (${g.billetera})`;

    const borrar = document.createElement("button");
    borrar.textContent = "Borrar";
    borrar.addEventListener("click", () => {
      gastos.splice(i, 1);
      guardar();
      mostrar();
    });

    item.appendChild(borrar);
    $("lista").appendChild(item);
  });

  $("saldoYape").textContent = (saldo.Yape / 100).toFixed(2);
  $("saldoEfectivo").textContent = (saldo.Efectivo / 100).toFixed(2);
  $("total").textContent = (gastado / 100).toFixed(2);
  actualizarTopes(saldo);
}

function actualizarTopes(saldo) {
    actualizarResumen();
  const topeSemana = Number(localStorage.getItem("topeSemana") ?? 60);
  const topeMes = Number(localStorage.getItem("topeMes") ?? 200);
  $("topeSemana").value = topeSemana;
  $("topeMes").value = topeMes;

  const ahora = new Date();
  const lunes = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate() - ((ahora.getDay() + 6) % 7));

  let semana = 0;
  let mes = 0;
  gastos.forEach((g) => {
    if (g.tipo === "Ingreso" || g.categoria !== "Salida") return;
    const f = new Date(g.fecha);
    if (f >= lunes) semana += g.monto;
    if (f.getMonth() === ahora.getMonth() && f.getFullYear() === ahora.getFullYear()) mes += g.monto;
  });

  const tengo = (saldo.Yape + saldo.Efectivo) / 100;
  const hoy = Math.max(0, Math.min(topeSemana - semana, topeMes - mes, tengo));

  $("hoy").textContent = hoy.toFixed(2);
  $("infoSemana").textContent = `Esta semana: S/ ${semana.toFixed(2)} de S/ ${topeSemana}`;
  $("infoMes").textContent = `Este mes: S/ ${mes.toFixed(2)} de S/ ${topeMes}`;
}

// Botones rápidos
const rapidos = [
  { nombre: "Taxi", monto: 12, categoria: "Salida", billetera: "Yape" },
  { nombre: "Pasaje", monto: 1, categoria: "Pasajes", billetera: "Efectivo" },
  { nombre: "Snack", monto: 5, categoria: "Comida", billetera: "Yape" }
];

rapidos.forEach((r) => {
  const boton = document.createElement("button");
  boton.textContent = `${r.nombre} S/ ${r.monto}`;
  boton.addEventListener("click", () => anotar("Gasto", r.monto, r.categoria, r.billetera));
  $("rapidos").appendChild(boton);
});

$("tipo").addEventListener("change", () => {
  $("categoria").hidden = $("tipo").value === "Ingreso";
});

$("formulario").addEventListener("submit", (evento) => {
  evento.preventDefault();
  const tipo = $("tipo").value;
  const categoria = tipo === "Ingreso" ? "Ingreso" : $("categoria").value;
  anotar(tipo, Number($("monto").value), categoria, $("billetera").value);
  $("monto").value = "";
});

["topeSemana", "topeMes"].forEach((id) => {
  $(id).addEventListener("change", () => {
    localStorage.setItem(id, $(id).value);
    mostrar();
  });
});

mostrar();
function actualizarResumen() {
  const hoy = new Date();
  if (!$("mesElegido").value) {
    $("mesElegido").value = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, "0")}`;
  }
  const [anio, mes] = $("mesElegido").value.split("-").map(Number);

  let entro = 0;
  let salio = 0;
  const categorias = {};

  gastos.forEach((g) => {
    const f = new Date(g.fecha);
    if (f.getFullYear() !== anio || f.getMonth() + 1 !== mes) return;
    if (g.tipo === "Ingreso") {
      entro += g.monto;
    } else {
      salio += g.monto;
      categorias[g.categoria] = (categorias[g.categoria] || 0) + g.monto;
    }
  });

  $("balance").textContent = `Entró: S/ ${entro.toFixed(2)} | Salió: S/ ${salio.toFixed(2)}`;
  $("porCategoria").innerHTML = "";

  // Ordena de mayor a menor gasto
  const orden = Object.entries(categorias).sort((a, b) => b[1] - a[1]);
  orden.forEach(([nombre, monto]) => {
    const item = document.createElement("li");
    item.textContent = `${nombre}: S/ ${monto.toFixed(2)} (${Math.round((monto / salio) * 100)}%)`;
    $("porCategoria").appendChild(item);
  });

  $("consejo").textContent = orden.length
    ? `Donde más se te va: ${orden[0][0]}. Ahí puedes ahorrar más.`
    : "Aún no hay gastos este mes.";
}

$("mesElegido").addEventListener("change", actualizarResumen);

$("exportar").addEventListener("click", () => {
    let csv = "Fecha;Tipo;Categoría;Billetera;Monto\n";
  gastos.forEach((g) => {
    const fecha = new Date(g.fecha).toLocaleDateString("es-PE");
    csv += `${fecha};${g.tipo || "Gasto"};${g.categoria};${g.billetera};${g.monto.toFixed(2)}\n`;  });

  // "\uFEFF" hace que Excel lea bien las tildes
  const archivo = new Blob(["\uFEFF" + csv], { type: "text/csv" });
  const enlace = document.createElement("a");
  enlace.href = URL.createObjectURL(archivo);
  enlace.download = "mis-gastos.csv";
  enlace.click();
});