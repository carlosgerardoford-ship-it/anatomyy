# Dispensador de Flores de Bach (Eneagrama + Zodiaco)

App Flask que sugiere una fórmula de Flores de Bach combinando:

- **Una flor fija por signo zodiacal.**
- **Una flor fija por eneatipo** (personalidad dominante según el Eneagrama).
- Un **compuesto floral** (hasta 6 flores) con la flor principal del eneatipo + sus flores de
  apoyo, respetando la regla de que la "flor trampa" de cada eneatipo nunca debe administrarse
  a esa personalidad (si la flor del signo coincide con la flor trampa del eneatipo, se excluye
  automáticamente y se avisa).

## Fuente de los datos

- `data/enneagram.json`: eneatipos 1-9, flor principal, flores de apoyo, flor trampa y flor de
  salida, extraídos de *"Eneagrama y Flores de Bach"* (Eliane Ganem).
- `data/quiz.json`: las 9 listas de 20 rasgos del Apéndice 1 del mismo libro, usadas para
  diagnosticar el eneatipo dominante (se cuenta cuál lista suma más marcas).
- `data/zodiac.json`: tabla signo → flor.
- `data/flowers.json`: las 38 flores de Bach con estado negativo/positivo y descripción breve.

## Correr localmente

```bash
pip install -r requirements.txt
python app.py
```

Abrir `http://localhost:5000`.

## Flujo

1. El usuario indica su signo (o fecha de nacimiento si no lo sabe) y su eneatipo (o hace el
   test de 9 bloques si no lo sabe).
2. `/resultado` calcula la fórmula y la muestra con descripciones y dosis sugerida.

Uso orientativo / educativo — no reemplaza una consulta con un terapeuta floral.
