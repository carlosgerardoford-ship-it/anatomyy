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

MIN_SELECCION = 2
MAX_SELECCION = 5

CATEGORIAS = [
    ("Temor", "Miedo, pánico, fobias, terror."),
    ("Incertidumbre", "Duda, indecisión, falta de confianza en las propias decisiones."),
    ("Falta de interés por las circunstancias actuales", "Apatía, desgano, vivir en el pasado o en la fantasía."),
    ("Soledad", "Aislamiento, impaciencia, necesidad excesiva de compañía."),
    ("Hipersensibilidad a influencias e ideas ajenas", "Se deja influenciar, no pone límites, envidia o resentimiento."),
    ("Desaliento o desesperación", "Desesperanza, culpa, shock, agotamiento, vergüenza."),
    ("Sobreprotección o excesiva preocupación por el bienestar ajeno", "Control, rigidez, intolerancia, exigencia hacia los demás."),
]
CATEGORIA_NOMBRES = {nombre for nombre, _ in CATEGORIAS}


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


def resolve_zodiac_and_ego(form):
    """Lee el signo y el eneatipo elegidos en el paso 1 (directo, test o fecha)."""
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
    return zodiac_key, ego_key, quiz_scores


def flores_seleccionables(zodiac_info, ego_info, categorias):
    """Catálogo de flores de los estados elegidos, sin las flores fijas ni la trampa."""
    excluidas = {zodiac_info["flor"], ego_info["principal"], ego_info["trampa"]}
    por_grupo = {}
    for nombre, info in FLOWERS.items():
        if nombre in excluidas or info["grupo"] not in categorias:
            continue
        por_grupo.setdefault(info["grupo"], []).append({"nombre": nombre, **info})
    for lista in por_grupo.values():
        lista.sort(key=lambda f: f["nombre"])
    # Mantener el orden de los estados tal como se eligieron en el paso anterior
    return [(nombre, por_grupo[nombre]) for nombre in categorias if nombre in por_grupo]


def render_estados_page(zodiac_key, ego_key, quiz_scores=None, motivo="", categorias=None, error=None):
    return render_template(
        "estados.html",
        zodiac=ZODIAC[zodiac_key],
        zodiac_key=zodiac_key,
        ego=ENNEAGRAM[ego_key],
        ego_key=ego_key,
        categorias_disponibles=CATEGORIAS,
        categorias_elegidas=categorias or set(),
        motivo=motivo,
        quiz_scores=quiz_scores,
        error=error,
    )


def render_flores_page(
    zodiac_key, ego_key, categorias, quiz_scores=None, motivo="", seleccionadas=None, error=None
):
    zodiac_info = ZODIAC[zodiac_key]
    ego_info = ENNEAGRAM[ego_key]
    return render_template(
        "flores.html",
        zodiac=zodiac_info,
        zodiac_key=zodiac_key,
        ego=ego_info,
        ego_key=ego_key,
        categorias=categorias,
        grupos=flores_seleccionables(zodiac_info, ego_info, categorias),
        apoyo=set(ego_info["apoyo"]),
        min_seleccion=MIN_SELECCION,
        max_seleccion=MAX_SELECCION,
        seleccionadas=seleccionadas or set(),
        motivo=motivo,
        quiz_scores=quiz_scores,
        error=error,
    )


def build_formula(zodiac_key: str, ego_key: str, seleccionadas):
    """Arma la fórmula floral: signo + eneatipo (fijas) más las flores elegidas según lo que necesita la persona."""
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

    # Flores elegidas según lo que necesita la persona ahora mismo
    for flower in seleccionadas:
        if flower == trampa_flower:
            continue  # nunca se usa la flor trampa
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


@app.route("/flores", methods=["POST"])
def flores():
    zodiac_key, ego_key, quiz_scores = resolve_zodiac_and_ego(request.form)
    return render_estados_page(zodiac_key, ego_key, quiz_scores=quiz_scores)


def _datos_comunes(form):
    zodiac_key = form.get("zodiac_key", "aries")
    zodiac_key = zodiac_key if zodiac_key in ZODIAC else "aries"
    ego_key = form.get("ego_key", "1")
    ego_key = ego_key if ego_key in ENNEAGRAM else "1"
    qs = {k[3:]: int(v) for k, v in form.items() if k.startswith("qs_")}
    quiz_scores = qs or None
    motivo = form.get("motivo", "").strip()
    return zodiac_key, ego_key, quiz_scores, motivo


@app.route("/flores/categorias", methods=["POST"])
def flores_categorias():
    form = request.form
    zodiac_key, ego_key, quiz_scores, motivo = _datos_comunes(form)

    categorias = [c for c in form.getlist("categoria") if c in CATEGORIA_NOMBRES]
    if not categorias:
        error = "Elegí al menos un estado emocional."
        return render_estados_page(
            zodiac_key, ego_key, quiz_scores=quiz_scores, motivo=motivo, categorias=set(), error=error
        )

    return render_flores_page(zodiac_key, ego_key, categorias, quiz_scores=quiz_scores, motivo=motivo)


@app.route("/resultado", methods=["POST"])
def resultado():
    form = request.form
    zodiac_key, ego_key, quiz_scores, motivo = _datos_comunes(form)
    categorias = [c for c in form.getlist("categoria") if c in CATEGORIA_NOMBRES]

    seleccionadas = []
    vistas = set()
    for flor in form.getlist("flor"):
        if flor in FLOWERS and flor not in vistas:
            vistas.add(flor)
            seleccionadas.append(flor)

    if not categorias or not (MIN_SELECCION <= len(seleccionadas) <= MAX_SELECCION):
        error = (
            f"Elegí entre {MIN_SELECCION} y {MAX_SELECCION} flores según lo que necesita "
            f"la persona ahora (elegiste {len(seleccionadas)})."
        )
        return render_flores_page(
            zodiac_key,
            ego_key,
            categorias or [c for c, _ in CATEGORIAS],
            quiz_scores=quiz_scores,
            motivo=motivo,
            seleccionadas=set(seleccionadas),
            error=error,
        )

    formula = build_formula(zodiac_key, ego_key, seleccionadas)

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
        motivo=motivo,
    )


if __name__ == "__main__":
    app.run(debug=True, host="0.0.0.0", port=5000)
