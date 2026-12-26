# Procedimiento: control de plantillas y bancos no contemplados

Cómo se detecta, se avisa y se cierra cada caso en que la app deja de leer bien los correos de un banco
o le llegan correos de un banco que no conoce. Herramienta: la sección **Lectores** del panel
(menú *Correo y clasificación › Lectores*, o https://clmil0.github.io/agrupay-analytics/?s=lectores),
pestaña **Por revisar**.

## 1. Qué está automatizado

| Qué | Cada cuánto | Dónde queda |
|---|---|---|
| `reader_detect()` revisa los eventos de la app | Cada hora (minuto 5, pg_cron `reader-detect`) | Bandeja «Por revisar» |
| Correo a los administradores por cada caso nuevo | Revisión cada 10 min; recordatorio cada 24 h mientras siga «Nuevo» | Correo «Falla en AlTanto Analytics: …» |
| Correo si la revisión automática falla 2 veces en 3 h | Cada 10 min | Mismo correo |
| Al marcar una celda «se lee», se cierran las plantillas asignadas a ella | Al guardar | Bandeja y Historial |

Los correos salen sólo si la llave de Resend está cargada en Supabase (ver `sql/altanto_analytics_v29_alertas.sql`).
Sin llave, la bandeja se llena igual y hay que revisarla a mano.

## 2. Los tres tipos de caso

| Tipo en la bandeja | Qué lo dispara | Qué suele significar |
|---|---|---|
| **Cambió el formato** | Un banco con ≥ 5 % de correos «sin monto» en 3 días (y al menos 10 correos) | El banco cambió la plantilla de un correo que ya leíamos |
| **Banco nuevo** | La app lee correos de un banco que no está en la matriz, o llega un correo de un dominio que ningún banco tiene | Banco, billetera o comercio que no está contemplado |
| **Plantilla nueva** | Eventos `parser_miss` agrupados por huella (cuando la app los mande) | Un correo de un banco conocido que ningún lector entiende |

## 3. Qué hacer con cada caso

Responsable: quien mantenga los lectores de la app. Revisión: **cada día hábil**, o al llegar el correo.

### Cambió el formato
1. **Identificar el correo** (hoy la app no manda qué tipo de operación falla): buscar en un Gmail de prueba
   o pedir a un tester con ese banco `from:<dominio del banco> after:<fecha en que empezó>` y ubicar el correo
   de gasto o ingreso cuya forma es nueva.
2. En la bandeja: **Asignar** → banco y tipo de movimiento. La celda queda **pendiente** con el asunto en el detalle.
3. Pasar el correo de ejemplo (sin datos personales) a quien mantiene el lector y corregirlo en la app.
4. Al salir la versión con el arreglo: en la **Matriz**, abrir la celda, marcar **se lee** y anotar la versión.
   La plantilla se cierra sola.
5. Si en la semana siguiente vuelve a pasar del 5 %, `reader_detect()` lo vuelve a abrir.

**Plazo:** asignar en 1 día hábil; arreglo en la siguiente versión de la app.

### Banco nuevo
1. Decidir si se va a leer:
   - **Sí** → revisar su columna en la Matriz (empieza «sin probar»), completar dominios de correo del banco
     (botón editar banco) y marcar qué tipos de movimiento manda. Lo que falte leer: celda **pendiente**.
   - **No** (no es banco, o no vale la pena: p. ej. recibos de Apple) → **Editar u ocultar** → **Ocultar columna**.
2. Cerrar el caso con **Revisado**.

**Plazo:** decidir en 3 días hábiles.

### Plantilla nueva
1. Leer el asunto enmascarado y el dominio. **Asignar** a banco y tipo (si el banco no existe, agregarlo desde el mismo diálogo).
2. Seguir los pasos 3 y 4 de «Cambió el formato».
3. Si es un correo que no es un movimiento (publicidad, aviso de seguridad): **Ignorar**.

## 4. Estados de la bandeja

| Estado | Significa | Correo |
|---|---|---|
| **Nuevo** | Nadie lo miró | Aviso al aparecer y cada 24 h |
| **Asignado** | Tiene banco y tipo; la celda está pendiente | Se cierra el aviso («Resuelto») |
| **Resuelto** | El lector ya lo lee (se cierra solo al marcar la celda «se lee») | — |
| **Ignorado** | No se va a leer | — |

Un caso **Resuelto** que vuelve a aparecer en los eventos pasa solo a **Nuevo**.

## 5. Revisión semanal (lunes, 10 min)
- Bandeja vacía de «Nuevo».
- Celdas **pendiente** con más de 15 días: preguntar en qué versión salen.
- En el panel, *Motor de correo › Salud de los lectores por banco*: ningún banco en naranja.

## 6. Lo que falta para que el control diga *qué* correo falla
El panel ya está listo (`sql/altanto_lectores_v32_tipos.sql`, aplicado): en cuanto la app mande
`props.movement_type` en `email_parse` (id de `reader_movement_types`: `debito`, `credito`, `dolares`,
`yape_enviado`, `yape_recibido`, `transf_soles`, `transf_dolares`, `retiro_cajero`, `retiro_sin_tarjeta`,
`servicios`, `debito_auto`, `qr`, `devolucion`), sin tocar nada:
- *Motor de correo › Lecturas por tipo de operación* muestra leídos y «sin monto» por tipo y banco × tipo.
- La matriz de Lectores marca sola «la app lo lee» y pasa a «se lee» las celdas «sin probar».
- «Cambió el formato» sale también por banco × tipo, con el tipo ya puesto en el caso.
- Si la app manda un id que la matriz no tiene, aparece un caso «La app manda el tipo «…»»:
  agregar el tipo con ese id en la Matriz o pedir corregirlo en la app.

Falta además, en la app, el evento `parser_miss` con `sender_domain`, `subject` enmascarado
(números → `#`, montos → `$`), `fingerprint` y `reason` (ver cabecera de `sql/altanto_lectores_v26.sql`).
