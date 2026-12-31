# Contador Celeste

[![Verificación y publicación](https://github.com/diegonais/cb_dias_sin_habilitar/actions/workflows/fifa.yml/badge.svg?branch=main)](https://github.com/diegonais/cb_dias_sin_habilitar/actions/workflows/fifa.yml)

**¿Cuántos días lleva Bolívar sin poder habilitar jugadores?** Me cansé de buscar al club en la lista de la FIFA y de sacar la cuenta a mano. Así nació Contador Celeste.

[**Abrir el contador**](https://diegonais.github.io/cb_dias_sin_habilitar/) · [Consultar la FIFA](https://knowledge.fifa.com/registration-bans) · [Ver el último registro](https://diegonais.github.io/cb_dias_sin_habilitar/estado.json)

## Cómo leer la portada

El contador sigue la prohibición de registro del equipo masculino del Club Bolívar que comenzó el **18 de noviembre de 2026**. Ese día cuenta como día cero. La cifra cambia a medianoche en La Paz, estés donde estés.

El reloj de arriba muestra la hora en Bolivia. Al pie aparece la fecha de la última consulta válida. Pulsa **Ver registro FIFA** para abrir la ficha con el inicio y la duración de la sanción. Para contrastarla, copia `BOLIVAR` desde la ficha, pega el nombre en el campo de club internacional de la FIFA y pulsa **Buscar**.

| Estado | Qué significa |
| --- | --- |
| Sanción en la lista | La última consulta encontró el registro del 18 de noviembre. |
| Ausencia pendiente de confirmar | El registro dejó de aparecer. El contador sigue corriendo. |
| Ya no figura en la lista | Dos consultas válidas separadas por al menos cinco horas confirmaron la ausencia. El contador se detiene en la primera ausencia observada. |
| Sin actualizar | Hubo un error o pasaron más de nueve horas desde la última consulta válida. Conviene revisar la fuente oficial. |

### Cuando termina el conteo

Tras confirmar la ausencia del registro, la portada cambia a **«¡Se acabó la espera!»**. Muestra el total de días y las fechas de inicio y primera ausencia. El confeti aparece al entrar, salvo que tengas activada la opción de reducir el movimiento.

Pulsa **Ver resumen FIFA** para consultar el historial. La primera ausencia indica cuándo dejamos de ver el registro. **La fecha oficial del levantamiento puede ser distinta.** Si el registro original reaparece, la portada vuelve al conteo activo.

## Compartir y recibir avisos

Los cuatro accesos se agrupan debajo del contador. A partir de 1320 px de ancho se muestran en una fila y en pantallas más pequeñas se distribuyen en dos columnas.

| Acceso | Qué hace |
| --- | --- |
| WhatsApp | Abre un mensaje editable con el enlace al contador. |
| Telegram | Abre el [canal de avisos](https://t.me/ContadorCeleste) para suscribirte. |
| X | Abre el editor de publicaciones con un texto y el enlace. |
| Facebook | Abre el diálogo para compartir la página. |

Cuando termina el conteo, los textos de WhatsApp y X incluyen el total de días. Tú decides si los envías. La [imagen de vista previa](docs/compartir.png) es la misma para WhatsApp, Facebook y X. No incluye una cifra fija para evitar que quede desactualizada si la red guarda la imagen.

## Cómo se actualiza

cron-job.org solicita la ejecución de [GitHub Actions](.github/workflows/fifa.yml) a las **00:00, 06:00, 12:00 y 18:00** de Bolivia (America/La_Paz) mediante workflow_dispatch con origen `cron-job.org` en main. GitHub programa un respaldo a las **00:30, 06:30, 12:30 y 18:30**. Ambos omiten el turno si Pages ya registra una consulta válida en ese bloque de seis horas y no quedan avisos públicos pendientes. Las ejecuciones manuales con origen manual y los cambios en main fuerzan la consulta.

Para renovar el acceso, genera un token limitado a este repositorio con Actions de lectura y escritura, actualiza el encabezado Authorization de la tarea y prueba la conexión antes de revocar el anterior.

```mermaid
flowchart TD
    A[GitHub Actions] --> B{¿Se recuperó el estado de Pages?}
    B -->|No| C[Conservar la publicación anterior]
    B -->|Sí| D{¿La lista de la FIFA es válida?}
    D -->|Sí| E[Actualizar el registro de Bolívar]
    D -->|No| F[Conservar los datos y marcar el error]
    E --> H[Enviar aviso al canal si corresponde]
    H --> G[Publicar en GitHub Pages]
    F --> G
```

[El verificador](verificar.mjs) busca a Bolívar por nombre, asociación, categoría y fecha de inicio. Si solo encuentra otra fecha, pide una revisión manual. El flujo publica desde `docs/` sin crear commits. La página abierta vuelve a leer el estado publicado cada cinco minutos.

> GitHub puede retrasar las ejecuciones y [desactiva las tareas programadas tras 60 días de inactividad](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule) en repositorios públicos. Si la fecha deja de avanzar, revisa [el historial de ejecuciones](https://github.com/diegonais/cb_dias_sin_habilitar/actions/workflows/fifa.yml).

## Ejecutar en local

La portada usa HTML, CSS y JavaScript. Para probarla necesitas Git y Node.js 22 o posterior. No hay dependencias que instalar.

```sh
git clone https://github.com/diegonais/cb_dias_sin_habilitar.git
cd cb_dias_sin_habilitar
node local.mjs
```

Abre [127.0.0.1:4173](http://127.0.0.1:4173/). El servidor lee `docs/estado.json` del repositorio, que puede ser anterior al publicado.

Para consultar la FIFA y actualizar tu copia, abre otra terminal en la raíz del proyecto, ejecuta el siguiente comando y recarga la página.

```sh
node verificar.mjs
```

### Probar la vista de cierre

Con el servidor local en marcha, abre la [simulación de cierre](http://127.0.0.1:4173/?vista=cierre). Verás **Simulación local** en el encabezado. La página toma como ejemplo una primera ausencia seis horas antes de abrirla.

1. Comprueba que el total de días coincida con el de **Ver resumen FIFA**.
2. Recarga para repetir el confeti o activa la opción de reducir el movimiento para probar la vista sin animación.
3. Vuelve a la [portada habitual](http://127.0.0.1:4173/) para salir de la simulación.

La simulación solo funciona en `localhost` y `127.0.0.1`. No modifica `docs/estado.json`, no envía avisos a Telegram y mantiene los mensajes habituales de WhatsApp y X para evitar compartir un cierre ficticio.

## Avisos en Telegram

[Contador Celeste](https://t.me/ContadorCeleste) recibe el conteo en la primera consulta válida del día en La Paz si el registro sigue presente. Si la tarea de medianoche se retrasa o falla, la siguiente ejecución (programada, manual o por cambios en `main`) recupera el aviso pendiente. Con una ausencia pendiente o un error se omite el aviso diario. La ausencia confirmada genera un aviso de cierre en la ejecución que confirma el cambio. La hora efectiva depende de GitHub Actions.

El flujo usa el secreto de Actions `TELEGRAM_BOT_TOKEN` y conserva las fechas de envío en el estado publicado en Pages. Si Telegram acepta un mensaje y falla el despliegue posterior, revisa el canal antes de repetir la ejecución. Para probar la lógica sin enviar mensajes, ejecuta `node --test telegram.test.mjs`.

### Alertas privadas

El bot avisa de fallos de verificación, publicación o envío y de la recuperación posterior por chat privado al creador del canal. Este debe iniciar antes una conversación con [el bot](https://t.me/ContadorCelesteBot). Si no puede verificar el destino privado, el envío se cancela. El canal solo recibe el conteo y el aviso de cierre.

Si Actions no arranca o Telegram está caído, este mecanismo no puede avisar por sí solo.

## Fuentes y créditos

Proyecto independiente de un hincha, sin afiliación oficial con el Club Bolívar ni la FIFA.

- **Datos** · [Lista de prohibiciones de registro de la FIFA](https://knowledge.fifa.com/registration-bans).
- **Escudo** · Identifica al [Club Bolívar](https://clubbolivar.com/). El proyecto no concede permisos de reutilización sobre el escudo.
- **Logos de WhatsApp, Telegram, X y Facebook** · [Simple Icons v14](https://github.com/simple-icons/simple-icons/tree/14.0.0/icons).
- **Tipografía** · Anton, de The Anton Project Authors, distribuida bajo la [SIL Open Font License 1.1](docs/OFL.txt).

---

Hecho en La Paz por [@diegonais](https://github.com/diegonais).
