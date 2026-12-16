import json
from datetime import date
from pathlib import Path

from flask import Flask, render_template, request

BASE_DIR = Path(__file__).resolve().parent
DATA_DIR = BASE_DIR / "data"

app = Flask(__name__)


def load_json(name):
    with open(DATA_DIR / name, encoding="utf-8") as f:
        return json.load(f)


FLOWERS = load_json("flowers.json")
ENNEAGRAM = load_json("enneagram.json")
ZODIAC = load_json("zodiac.json")
QUIZ = load_json("quiz.json")

MAX_COMPOUND = 6


def zodiac_from_date(month: int, day: int) -> str:
    """Devuelve la clave del signo zodiacal para una fecha de nacimiento."""
    for key, info in ZODIAC.items():
        (m1, d1), (m2, d2) = info["rango"]
        if m1 <= m2:
            if (month, day) >= (m1, d1) and (month, day) <= (m2, d2):
                return key
        else:
            # Signo que cruza fin de año (Capricornio: 22 dic - 19 ene)
            if (month, day) >= (m1, d1) or (month, day) <= (m2, d2):
                return key
    raise ValueError("Fecha fuera de rango")


def ego_from_quiz(answers: dict) -> str:
    """answers: dict ego(str) -> cantidad de items marcados. Devuelve el ego con mayor puntaje."""
    return max(answers, key=lambda k: answers[k])


def build_formula(zodiac_key: str, ego_key: str):
    """Arma la fórmula floral combinando signo + eneatipo, respetando las flores trampa."""
    zodiac_info = ZODIAC[zodiac_key]
    ego_info = ENNEAGRAM[ego_key]

    zodiac_flower = zodiac_info["flor"]
    principal_flower = ego_info["principal"]
    trampa_flower = ego_info["trampa"]

    notas = []
    compound = []

    def add(flower):
        if flower not in compound:
            compound.append(flower)

    # Flor fija por eneatipo (siempre entra, es la flor de la personalidad)
    add(principal_flower)

    # Flor fija por signo zodiacal, salvo que sea la flor "trampa" del eneatipo
    zodiac_excluded = False
    if zodiac_flower == trampa_flower:
        zodiac_excluded = True
        notas.append(
            f"La flor de tu signo ({zodiac_flower}) es la flor trampa del {ego_info['titulo']} "
            f"y nunca debe administrarse a esta personalidad. "
            f"Se excluyó del compuesto final, aunque se muestra como referencia."
        )
    else:
        add(zodiac_flower)

    # Flores de apoyo del eneatipo, respetando el máximo de 6 flores por compuesto
    for flower in ego_info["apoyo"]:
        if flower == trampa_flower:
            continue  # nunca se usa la flor trampa
        if len(compound) >= MAX_COMPOUND:
            break
        add(flower)

    return {
        "zodiac_flower": zodiac_flower,
        "zodiac_excluded": zodiac_excluded,
        "principal_flower": principal_flower,
        "trampa_flower": trampa_flower,
        "compound": compound,
        "notas": notas,
    }


@app.route("/")
def index():
    return render_template("index.html", zodiac=ZODIAC, enneagram=ENNEAGRAM)


@app.route("/test", methods=["GET"])
def test():
    zodiac_mode = request.args.get("zodiac_mode", "select")
    zodiac_signo = request.args.get("zodiac_signo", "aries")
    zodiac_signo = zodiac_signo if zodiac_signo in ZODIAC else "aries"
    fecha_nacimiento = request.args.get("fecha_nacimiento", "")
    return render_template(
        "test.html",
        zodiac=ZODIAC,
        quiz=QUIZ,
        enneagram=ENNEAGRAM,
        zodiac_mode=zodiac_mode,
        zodiac_signo=zodiac_signo,
        fecha_nacimiento=fecha_nacimiento,
    )


@app.route("/resultado", methods=["POST"])
def resultado():
    form = request.form

    # --- Signo zodiacal ---
    zodiac_mode = form.get("zodiac_mode", "select")
    if zodiac_mode == "fecha":
        birth = form.get("fecha_nacimiento", "")
        try:
            y, m, d = (int(x) for x in birth.split("-"))
            zodiac_key = zodiac_from_date(m, d)
        except (ValueError, TypeError):
            zodiac_key = "aries"
    else:
        zodiac_key = form.get("zodiac_signo", "aries")
    zodiac_key = zodiac_key if zodiac_key in ZODIAC else "aries"

    # --- Eneatipo ---
    ego_mode = form.get("ego_mode", "test")
    quiz_scores = None
    if ego_mode == "directo":
        ego_key = form.get("ego_directo", "1")
    else:
        quiz_scores = {}
        for ego_num, items in QUIZ.items():
            checked = 0
            for i in range(len(items)):
                if form.get(f"q{ego_num}_{i}"):
                    checked += 1
            quiz_scores[ego_num] = checked
        ego_key = ego_from_quiz(quiz_scores)
    ego_key = ego_key if ego_key in ENNEAGRAM else "1"

    formula = build_formula(zodiac_key, ego_key)

    compound_details = [
        {"nombre": name, **FLOWERS.get(name, {})} for name in formula["compound"]
    ]

    return render_template(
        "resultado.html",
        zodiac=ZODIAC[zodiac_key],
        ego=ENNEAGRAM[ego_key],
        ego_num=ego_key,
        formula=formula,
        compound_details=compound_details,
        flowers=FLOWERS,
        quiz_scores=quiz_scores,
    )


if __name__ == "__main__":
    app.run(debug=True, host="0.0.0.0", port=5000)
