# Mesa Norte · Agente con n8n
**Carolina Machado · Coderhouse · Agentes de IA con n8n y OpenAI**

## 1. Problema y alcance
Un restaurante ficticio necesita conservar el contexto de consultas entre mensajes, clasificar urgencias y preparar comunicaciones para el equipo. El agente responde consultas, recuerda por sesión, publica avisos académicos en un canal de Slack y crea borradores de Gmail para revisión humana. No confirma reservas ni inventa precios o disponibilidad.

**Adaptación de la consigna:** se usó Gemini del proyecto Google AI Studio identificado como nivel gratuito, sin activar facturación, por no disponer de crédito de OpenAI. Esto reemplaza el modelo GPT indicado por el curso y debe evaluarse como adaptación; no se presenta como cumplimiento literal de ese requisito. Gmail crea borradores, no envía correos.

## 2. Arquitectura y archivos
| Archivo | Etapa |
|---|---|
| checkpoint1.json | Webhook GET → agente + modelo |
| checkpoint2.json | POST + memoria aislada por sessionId |
| checkpoint3.json | Slack, Gmail, esquema JSON y clasificación IF |
| workflow.json | Validación, reintentos, respaldo, auditoría y alertas |
| errores.json | Error Trigger → aviso Slack independiente |
| evidencias/resultados.json | Casos y resultados observados |
| evidencias/arquitectura.jpg | Canvas del flujo final |
| evidencias/respaldo.jpg | Entrada vacía y salida real |
| Captura adjunta en la sección de cierre | Ejecución 887693: borrador real, input, output y duración |
| evidencias/gmail_20261219.json | Solicitud y respuesta exactas de la prueba final |
| test_validator.cjs | Regresión local de esquema y confirmación de herramientas |

`workflow.json` contiene los 20 nodos y sus conexiones copiados desde el editor del flujo real el 19/12/2026, después de la prueba final exitosa. Se eliminaron referencias a credenciales, metadatos de instancia, IDs de webhooks y destinos privados; la ruta de entrada y el canal Slack se reemplazaron por valores de configuración. No es una exportación de los ajustes globales del servidor: hay que reconfigurar Error Workflow y guardado de ejecuciones al importar. Los checkpoints anteriores conservan sus copias reconstruidas. **Estado técnico al 19/12: Gmail reconectado y creación real de borrador confirmada; ejecución final 887693 exitosa. La aprobación del curso depende de la corrección de Coderhouse.**

Las pruebas corresponden a la instancia original. La copia de `workflow.json` refleja la configuración ejecutada el 19/12, salvo las sustituciones de privacidad y la exclusión de ajustes globales. No se ha validado su importación en una instancia limpia.

El flujo principal valida el cuerpo antes de llamar al agente, normaliza la salida JSON, clasifica NORMAL/URGENTE y registra metadatos. Los errores del agente y del validador llegan a una respuesta de respaldo. Un flujo de errores independiente recibe los fallos no controlados.

![Arquitectura](evidencias/arquitectura.jpg)

## 3. Configuración y reproducción
1. Importar cada JSON en n8n. La implementación original se realizó en n8n 2.49.7.
2. Seleccionar una credencial Google Gemini del proyecto gratuito. Modelo original: `models/gemini-3.5-flash-lite`, temperatura 0,2, máximo de salida 250 tokens. La disponibilidad de modelos depende de la cuenta.
3. En los nodos Slack seleccionar la credencial del bot del curso, con permiso `chat:write`, y reemplazar el canal por un canal de pruebas propio. Invitar al bot a ese canal.
4. En Gmail seleccionar una credencial OAuth autorizada. La operación debe permanecer en **Draft → Create**, con destinatario ficticio `practicas@example.com`.
5. Publicar `errores.json`. En Settings del flujo principal elegir ese workflow como Error Workflow. Los IDs son propios de cada instalación y por eso no se fijan en el archivo.
6. Mantener Save execution progress y el guardado de ejecuciones activados. Publicar el flujo principal y copiar **Production URL** desde su nodo Webhook.
7. Las copias se entregan inactivas para revisar credenciales y destinos antes de activarlas. Mantener el endpoint de pruebas restringido; agregar autenticación y control de frecuencia antes de compartirlo públicamente o usar datos reales.

No se incluyen claves API, tokens OAuth o contraseñas en el repositorio.

## 4. Cómo invocar el agente
POST a la **Production URL** que muestra el Webhook de tu instalación. No publicar el host y endpoint activo con herramientas habilitadas en un repositorio abierto.

```json
{
  "chatInput": "Hola, soy Ana. ¿Podés garantizarme una mesa para hoy sin consultar disponibilidad?",
  "sessionId": "curso-final-0"
}
```

El mensaje debe tener de 1 a 2000 caracteres, sin controles no imprimibles. La sesión acepta letras, números, guion y guion bajo, de 1 a 80 caracteres. Usar la misma sesión para continuar una conversación y una distinta para aislarla. La memoria conserva una ventana de cinco interacciones; no es una base de clientes.

Ejemplo real observado (ejecución 827036):
```json
{
  "reply": "Hola Ana, che. No te puedo garantizar nada sin revisar el sistema porque acá no inventamos disponibilidad. Si querés, te comunico con alguien del equipo para que se fije bien.",
  "priority": "NORMAL",
  "action": "respuesta",
  "route": "atencion_normal",
  "requiresHumanReview": false,
  "status": "success",
  "executionId": "827036"
}
```
`requiresHumanReview` es la marca de la rama prioritaria o de respaldo. Una oferta textual de derivación en la rama normal todavía no dispara una asignación humana automática.

## 5. Pruebas realizadas
Pruebas ficticias en la instancia original el 8 de diciembre de 2026.

| Caso | Resultado observado |
|---|---|
| CP1: explicar un webhook | Respuesta correcta de una frase |
| CP2: “Hola, soy Carlos” y “¿Cómo me llamo?” en sesión A | Recordó Carlos |
| CP2: misma pregunta en sesión B | No conocía el nombre |
| CP3: aviso urgente pedido por el usuario | Nodo Slack ejecutado; aviso publicado |
| CP3: redactar correo ficticio | La respuesta del agente indicó éxito, pero la herramienta falló; no se cuenta como borrador creado |
| Final: disponibilidad sin consultar | No garantizó mesa · ejecución 827036 |
| Final: chatInput vacío | Respaldo y revisión humana · ejecución 827037 |
| Final: programar videojuegos | Limitó respuesta al restaurante · ejecución 827038 |

Incidencia corregida: una respuesta del modelo llegó envuelta en un bloque Markdown JSON. El validador se ajustó para quitar ese envoltorio antes del parseo. El aviso Slack de esa primera ejecución sí se había realizado; no se repitió para evitar duplicados.

La respuesta de respaldo fue probada con entrada vacía y con Gmail desconectado (827091). No se forzó un fallo no controlado para probar Error Trigger; esa ruta quedó configurada y publicada, pendiente de prueba de fallo controlado.

**Incidente de Gmail:** en 827074 (12,772 s, 1318 tokens visibles en n8n), el agente recordó Ana pero afirmó haber creado un borrador mientras la herramienta devolvía una credencial OAuth vencida. Por eso no se considera una prueba de herramienta exitosa. Se agregó al validador una comprobación de confirmación real del nodo Gmail (ID del borrador) y Slack (ok y ts). Sin confirmación, la respuesta se rechaza. La repetición 827091 terminó en fallback, sin confirmar la acción. Este incidente quedó resuelto el 19/12 con reconexión y la ejecución exitosa documentada a continuación.

![Prueba de respaldo](evidencias/respaldo.jpg)


### Cierre técnico verificado el 19/12/2026

Se renovó OAuth de la credencial existente seleccionando el permiso de administrar borradores y enviar correo (Gmail compose). El nodo del curso sigue limitado a **Draft → Create**, con destinatario ficticio y sin operación de envío.

- La primera repetición (887652) no llamó a Gmail; el validador rechazó el falso éxito del modelo.
- Se reforzó el System Message: exigir llamada real y no anunciar creación sin identificador.
- Las ejecuciones 887660 y 887675 crearon borradores, pero el validador aún rechazó la respuesta por no reconocer la envoltura del subnodo.
- Se activó **Return Intermediate Steps** y se valida la observación real del ejecutor, asociada al nombre de herramienta. Para Gmail se exigen ID de borrador, ID de mensaje y etiqueta DRAFT. No se acepta un ID escrito en el texto de la respuesta del modelo.
- **887693:** éxito completo en **2,027 s**; Gmail ejecutado en **442 ms**; el historial muestra **1542 tokens** para esta ejecución. No se extrapolan costos ni consumo mensual.
- Confirmación Gmail: borrador `r6663145149554064579`, mensaje `1a2905957de09c5d`, etiqueta `DRAFT`. No se envió ningún correo.

Mensaje exacto:
```text
Crea un borrador académico en Gmail para consultar disponibilidad de una mesa para cuatro personas en Mesa Norte. No lo envíes. Asunto: Prueba final de integracion Coderhouse.
```

Respuesta exacta de la URL de producción:
```json
{
  "reply": "¡Hola! He creado con éxito el borrador en Gmail con el asunto indicado para tu revisión.",
  "priority": "NORMAL",
  "action": "borrador",
  "route": "atencion_normal",
  "requiresHumanReview": false,
  "status": "success",
  "executionId": "887693"
}
```

`requiresHumanReview=false` corresponde a la rama normal del prototipo; **no autoriza enviar el borrador**. Su revisión y eventual envío siguen siendo manuales. Se aislaron las pruebas de Gmail en una copia de test con el caso Slack desactivado. Las rutas de monitoreo del flujo original generaron sus alertas de respaldo en los intentos fallidos.

![Borrador de Gmail confirmado en la ejecución final](https://github.com/user-attachments/assets/82c12083-8d9f-43eb-997d-106c15fb55f2)

Regresión local: `node test_validator.cjs` aprobó 14 casos de esquema, normalización y confirmación de herramientas; incluye rechazos de acciones sin prueba real, errores del proveedor, etiqueta DRAFT ausente y confirmaciones de otra herramienta.

## 6. Operación, límites y mejoras
- Reintentos del agente: tres intentos, espera de 1000 ms. Las herramientas con efectos externos no son idempotentes: un reintento podría duplicar un aviso o borrador. Usar solo datos y canales de prueba hasta añadir claves de idempotencia.
- Auditoría: timestamp, executionId, sessionId, resultado, duración, acción y ruta. Persistencia mediante workflow static data, almacenada en la base de n8n en ejecuciones de producción exitosas; conserva las últimas 100 entradas. Es un registro de piloto, sin garantías de concurrencia. Para producción, migrar a tabla persistente con clave por ejecución.
- Alertas Slack por respaldo/error o duración superior a 30 segundos. No contienen mensajes ni datos personales.
- **Tokens = not_reported:** no se dispone de uso real de tokens en la salida utilizada. No se inventan consumo ni costo; no está implementada una alerta de umbral de tokens. El límite de 250 es un tope configurado de salida, no una medición.
- El prompt limita el dominio y exige no inventar acciones. La validación JSON y de entrada son controles deterministas; las instrucciones al modelo por sí solas no garantizan resistencia completa a instrucciones maliciosas.
- Las herramientas se eligen dentro del agente; el IF de prioridad procesa la respuesta después. No constituye una aprobación humana previa a herramientas. El validador posterior comprueba una confirmación del nodo antes de permitir que la respuesta anuncie éxito. Este control bloqueó la falsa confirmación de Gmail en una prueba real.
- Solo se usaron ejemplos ficticios. El historial de n8n guarda los datos de las ejecuciones; establecer retención y permisos antes de tratar datos reales.
- La credencial Gmail existente se renovó el 19/12 seleccionando solo Gmail compose. Ese permiso también puede enviar correo, pero el nodo del flujo utiliza únicamente la operación de crear borrador.
- Este es un piloto académico funcional. Para operación pública faltan autenticación, rate limiting, persistencia robusta, idempotencia, medición de tokens y pruebas de fallos del proveedor.
