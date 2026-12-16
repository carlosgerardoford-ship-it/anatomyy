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

    principal_tipo = max(range(1, 10), key=lambda t: puntajes[t])

    def vecinos(tipo):
        izquierda = 9 if tipo == 1 else tipo - 1
        derecha = 1 if tipo == 9 else tipo + 1
        return izquierda, derecha

    izquierda, derecha = vecinos(principal_tipo)
    ala_tipo = izquierda if puntajes[izquierda] >= puntajes[derecha] else derecha

    resultados = []
    for tipo in range(1, 10):
        nombre_tipo, descripcion = TYPE_INFO[tipo]
        puntos = puntajes[tipo]
        max_tipo = TYPE_COUNTS[tipo] * 3
        pct = puntos / max_tipo * 100 if max_tipo else 0
        resultados.append(
            {
                "tipo": tipo,
                "nombre_tipo": nombre_tipo,
                "descripcion": descripcion,
                "puntos": puntos,
                "max": max_tipo,
                "pct": pct,
                "es_principal": tipo == principal_tipo,
                "es_ala": tipo == ala_tipo,
            }
        )

    principal = resultados[principal_tipo - 1]
    secundario = resultados[ala_tipo - 1]

    return render_template(
        "resultado.html",
        nombre=nombre,
        resultados=resultados,
        principal=principal,
        secundario=secundario,
    )


if __name__ == "__main__":
    app.run(debug=True)
