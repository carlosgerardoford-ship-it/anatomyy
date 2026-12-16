import random

from flask import Flask, render_template, request

from eneagrama_data import QUESTIONS, TYPE_INFO

app = Flask(__name__)

TYPE_COUNTS = {t: 0 for t in range(1, 10)}
for _num, _texto, _tipo in QUESTIONS:
    TYPE_COUNTS[_tipo] += 1

QUESTIONS_BY_NUM = {num: (texto, tipo) for num, texto, tipo in QUESTIONS}


@app.route("/")
def index():
    preguntas = QUESTIONS[:]
    random.shuffle(preguntas)
    return render_template("index.html", preguntas=preguntas, total=len(preguntas))


@app.route("/resultado", methods=["POST"])
def resultado():
    nombre = (request.form.get("nombre") or "").strip() or "Anónimo"

    puntajes = {t: 0 for t in range(1, 10)}
    faltantes = []
    for num in QUESTIONS_BY_NUM:
        valor = request.form.get(f"q{num}")
        if valor is None:
            faltantes.append(num)
            continue
        _texto, tipo = QUESTIONS_BY_NUM[num]
        puntajes[tipo] += int(valor)

    if faltantes:
        return render_template(
            "index.html",
            preguntas=QUESTIONS,
            total=len(QUESTIONS),
            error=f"Te faltaron {len(faltantes)} afirmaciones por responder. Por favor completá el test entero.",
            nombre=nombre,
        )

    ranking = sorted(puntajes.items(), key=lambda kv: kv[1], reverse=True)
    resultados = []
    for tipo, puntos in ranking:
        nombre_tipo, descripcion = TYPE_INFO[tipo]
        max_tipo = TYPE_COUNTS[tipo] * 3
        pct = round(puntos / max_tipo * 100, 1) if max_tipo else 0
        resultados.append(
            {
                "tipo": tipo,
                "nombre_tipo": nombre_tipo,
                "descripcion": descripcion,
                "puntos": puntos,
                "max": max_tipo,
                "pct": pct,
            }
        )

    principal = resultados[0]
    secundario = resultados[1]

    return render_template(
        "resultado.html",
        nombre=nombre,
        resultados=resultados,
        principal=principal,
        secundario=secundario,
    )


if __name__ == "__main__":
    app.run(debug=True)
