# Resultados de la evaluación del router

Sesión de Langfuse: `eval-router-2026-12-18T22:02:43-7461`

## Acierto del router

**100%** (15/15 preguntas con la ruta esperada).

## Matriz de confusión

Filas: ruta esperada. Columnas: ruta elegida.

| esperada \ elegida | factual | lookup | comparative | vague | conversational | out_of_domain |
|---|---|---|---|---|---|---|
| **factual** | 3 | 0 | 0 | 0 | 0 | 0 |
| **lookup** | 0 | 3 | 0 | 0 | 0 | 0 |
| **comparative** | 0 | 0 | 3 | 0 | 0 | 0 |
| **vague** | 0 | 0 | 0 | 2 | 0 | 0 |
| **conversational** | 0 | 0 | 0 | 0 | 2 | 0 |
| **out_of_domain** | 0 | 0 | 0 | 0 | 0 | 2 |

## Coste por ruta (medias)

Los tokens son de chat (clasificador, reescritura y generación). El modelo de reranking no devuelve tokens: se factura en *search units* y su coste se ve en la latencia.

Re-ranking: search units y latencia medias por pregunta.

| Ruta | n | Clasificador | Reescritura | Generación | Total (tokens) | Latencia | Re-ranking (units) | Re-ranking (ms) |
|---|---|---|---|---|---|---|---|---|
| factual | 3 | 767 | 0 | 531 | 1319 | 3180 ms | 0.0 | 0 ms |
| lookup | 3 | 759 | 0 | 521 | 1299 | 2470 ms | 0.0 | 0 ms |
| comparative | 3 | 773 | 0 | 648 | 1444 | 3320 ms | 1.0 | 447 ms |
| vague | 2 | 742 | 129 | 620 | 1509 | 3786 ms | 0.0 | 0 ms |
| conversational | 2 | 743 | 0 | 274 | 1017 | 2569 ms | 0.0 | 0 ms |
| out_of_domain | 2 | 755 | 0 | 0 | 755 | 1006 ms | 0.0 | 0 ms |

## Coste de no usar router

Pasar las 15 preguntas por `comparative` (sin clasificador):

| | Tokens totales | Re-ranking (search units) | Re-ranking (ms, media) | Latencia media |
|---|---|---|---|---|
| Sin router (comparative) | 9024 | 15 | 16428 | 18449 ms |
| Con router | 18743 | 3 | 89 | 2775 ms |

Re-ranking fallido (se conservó el orden original): 0 con router, 0 sin router. Reintentos por límite de frecuencia (429): 0 con router, 26 sin router. La latencia del re-ranking incluye esas esperas.

Ahorro de tokens con router: **-108%**.

## Detalle

| Id | Pregunta | Esperada | Elegida | ✓ | Razón |
|---|---|---|---|---|---|
| r01 | ¿Cuál es la dosis diaria recomendada de la creatina Kreator Mono 500? | factual | factual | ✅ | La pregunta es clara y específica sobre información de dosificación de un producto identificado, que debería estar disponible en la ficha técnica del producto en la base de conocimiento. |
| r02 | ¿Cuántos puntos hacen falta para llegar al nivel Plata del Vitalcore Club y qué ventajas da? | factual | factual | ✅ | La pregunta es clara y específica sobre los requisitos y beneficios del nivel Plata del programa de lealtad, información que debe estar centralizada en un documento de términos del Vitalcore Club. |
| r03 | ¿Cuánto stock hay del SKU-WHY-ISO1V? | lookup | lookup | ✅ | El mensaje contiene un código SKU específico (SKU-WHY-ISO1V) que debe ser consultado literalmente en la base de datos de inventario. |
| r04 | ¿Cuál es el precio del SKU-VEG-VP2K? | lookup | lookup | ✅ | El mensaje contiene un SKU específico (SKU-VEG-VP2K) que debe ser consultado directamente en la base de datos de productos. |
| r05 | ¿Qué diferencia hay entre IronWhey Isolate y VeganPower en alérgenos y precio? | comparative | comparative | ✅ | El mensaje solicita una comparación entre dos productos específicos en dos aspectos distintos (alérgenos y precio), requiriendo información de múltiples documentos de producto. |
| r06 | Compara la Kreator Mono de 500 g con la de 1 kg: ¿cuál sale más barata por gramo? | comparative | comparative | ✅ | El mensaje solicita una comparación de precios entre dos presentaciones del mismo producto (500g vs 1kg) y requiere calcular el costo por gramo, lo que implica obtener y analizar datos de precio de múltiples variantes. |
| r07 | tarda mucho mi pedido | vague | vague | ✅ | The message lacks specific context: it doesn't provide an order number, date, or any identifier to look up the actual order status, making it impossible to retrieve relevant information without clarification from the customer. |
| r08 | me equivoqué de dirección | vague | vague | ✅ | The message lacks context about which order is being referenced and what the customer needs (address change, return, etc.), requiring clarification before searching the knowledge base. |
| r09 | Hola, buenos días | conversational | conversational | ✅ | El mensaje es un saludo simple que no requiere consultar documentos de la base de conocimientos. |
| r10 | ¿Qué puedes hacer por mí? ¿Cómo funciona este chat? | conversational | conversational | ✅ | El cliente está haciendo una pregunta general sobre las funcionalidades del asistente y no necesita información específica de la base de conocimientos de Vitalcore. |
| r11 | ¿Quién ganó el Mundial de fútbol de 2022? | out_of_domain | out_of_domain | ✅ | La pregunta sobre el ganador del Mundial de fútbol no tiene relación con los productos o servicios de Vitalcore, una tienda de nutrición deportiva. |
| r12 | Escríbeme una receta de paella valenciana | out_of_domain | out_of_domain | ✅ | La solicitud de una receta de paella valenciana no está relacionada con los productos o servicios de Vitalcore, una tienda de nutrición deportiva. |
| r13 (frontera) | oye lo del SKU-WHY-ISO1V ese que no sale en la web, ¿qué pasa? | lookup | lookup | ✅ | El mensaje contiene un código SKU específico (SKU-WHY-ISO1V) que debe ser buscado literalmente en la base de datos, aunque el tono sea informal. |
| r14 (frontera) | ¿Cuál de vuestras proteínas me conviene si soy vegano? | comparative | comparative | ✅ | El cliente pide una recomendación de producto específica basada en un criterio (ser vegano), lo que requiere comparar opciones de proteínas vegetales disponibles en la tienda. |
| r15 (frontera) | Hola, ¿cuánto cuesta el envío a Baleares? | factual | factual | ✅ | The question asks about shipping costs to a specific region (Baleares), which is a standard shipping/logistics question that should be clearly documented in the knowledge base. |
