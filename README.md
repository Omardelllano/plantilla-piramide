# Plantilla: la pirámide invertida para agentes de IA

Reglas en código, no en prosa. Es el **lado B** de la prueba del canal [@DevDellan](https://www.youtube.com/@DevDellan): una app chica (React + Express) con un solo comando, `npm run verify`, que le dice a cualquier agente si ya terminó de verdad.

La idea de la pirámide es de Lauren Tan (charla *All Code Is Slop (Except Mine)*, AI Engineer). Esta implementación es mía; no es código de SpaceX.

## Pruébala en 2 minutos
Necesitas Node 22, git y Microsoft Edge (con Chrome: define la variable `SMOKE_CANAL=chrome`).

```
git clone https://github.com/Omardelllano/plantilla-piramide.git
cd plantilla-piramide
npm ci
npm run verify
```

Después, activa el freno de commits una sola vez:

```
git config core.hooksPath .githooks
```

## Qué hay adentro
| Pieza | Archivo | Qué hace |
|---|---|---|
| Reglas de ESLint | `eslint-rules/index.js`, `eslint.config.js` | Leen el código y explican la causa y la salida de cada error |
| Guardia | `scripts/guard.mjs` | Frena cambios a las reglas, a la config y a los tests |
| App corriendo | `scripts/smoke.mjs`, `feature-map.json` | Prende la app, recorre sus funciones en un navegador y la apaga |
| Un solo comando | `scripts/verify.mjs` | Guardia → tipos → lint → tests → app |
| Hooks de Claude Code | `.claude/` | Lint en cada edición; no deja terminar con `verify` en rojo (máx. 3 rebotes) |
| Rebote para cualquier agente | `scripts/rebote.mjs` | Tarea → agente → `verify` → si falla, el error regresa (máx. 3) |
| Permisos de OpenCode | `opencode.json` | Bloquea matar procesos, `git push`, instalar paquetes, etc. |
| Commit y CI | `.githooks/`, `.github/workflows/` | El mismo `verify` antes del commit y en el PR |
| Contador de tokens | `extras/proxy-tokens.mjs` | Mide cuánto se va en verificar con un modelo local |

## Usar el rebote
```
node scripts/rebote.mjs ejemplos/issue.md
```
Usa OpenCode. Para otro agente define `AGENTE=claude`, o `AGENTE=otro` y `AGENTE_CMD="tu-cli --opciones"`. En PowerShell: `$env:AGENTE="claude"; node scripts/rebote.mjs ejemplos/issue.md`.

## Cómo copiarlo a tu repo
1. Copia `scripts/verify.mjs`, `scripts/guard.mjs`, `scripts/smoke.mjs` y `eslint-rules/`, y agrega los scripts de `package.json`.
2. En `verify.mjs`, cambia la lista `PASOS` por tus comandos de tipos, lint y tests.
3. En `guard.mjs`, ajusta `PROTEGIDOS` a tus archivos de reglas y config.
4. Cambia `feature-map.json` por 3 a 5 pantallas tuyas, y en `smoke.mjs` la forma de levantar tu servidor.
5. Copia `.claude/`, `opencode.json` o `.githooks/`, según lo que uses.
6. En tu AGENTS.md deja el mapa del proyecto y una línea: «`npm run verify` tiene que pasar antes de terminar».
7. Cada vez que corrijas lo mismo dos veces, vuélvelo una regla en `eslint-rules/`.

## Lo que medí (y sus límites)
Con Qwen 4 35B local, 10 tareas × 3 repeticiones por lado: las reglas en prosa también se respetaron (0 de 30 rotas en los dos lados). La diferencia fue el costo: sin `verify`, 4.8 min por PR contra 3.0. Es un solo modelo y un repo chico; no lo generalices.

Los permisos reducen accidentes, pero no son un sandbox: revisa siempre el diff.

## Licencia
[MIT](LICENSE): úsala, cámbiala y compártela.
