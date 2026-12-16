# Test de Eneagrama (web)

App Flask que sirve el test de eneagrama de 164 afirmaciones (135 originales + 29 propias para
mejorar la discriminación entre tipos vecinos) como página web mobile-friendly, sin JavaScript de
framework ni base de datos.

## Correr localmente

```bash
cd eneagrama-web
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
python3 app.py
```

Abrí `http://127.0.0.1:5000`.

## Deploy en Render (gratis)

1. Entrá a [render.com](https://render.com) y conectá tu cuenta de GitHub.
2. "New +" → "Web Service" → elegí el repo `anatomyy`.
3. Como este repo tiene varias carpetas, en "Root Directory" poné `eneagrama-web`
   (Render lee `render.yaml` de esta carpeta si lo detecta; si no, configurá a mano):
   - **Build Command**: `pip install -r requirements.txt`
   - **Start Command**: `gunicorn app:app`
   - **Plan**: Free
4. Deploy. La primera vez tarda unos minutos; el plan free "duerme" el servicio tras
   un rato sin uso y el primer request después tarda ~30-60s en responder.

## Deploy en Railway

1. [railway.app](https://railway.app) → "New Project" → "Deploy from GitHub repo" → `anatomyy`.
2. En settings del servicio, "Root Directory" → `eneagrama-web`.
3. Railway detecta Python automáticamente vía `requirements.txt`; si pide start command,
   usá `gunicorn app:app`.

## Estructura

- `app.py` — rutas Flask (`/` muestra el test, `/resultado` calcula el puntaje).
- `eneagrama_data.py` — las 164 afirmaciones y la info de cada eneatipo.
- `templates/` — HTML (Jinja2).
- `static/style.css` — estilos.
