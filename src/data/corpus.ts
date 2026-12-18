import { Doc } from "../types/common.types.js";

export const CORPUS: Doc[] = [
  {
    id: "doc-01",
    title: "Quiénes somos: Vitalcore Nutrición Deportiva",
    date: "2025-01-15",
    text: "Vitalcore Nutrición Deportiva es una tienda online de suplementos para deportistas fundada en 2019 en Zaragoza. Vendemos proteínas, creatinas, pre-entrenos, aminoácidos y vitaminas, siempre de marca propia o de proveedores auditados. Nuestro equipo de atención al cliente responde de lunes a viernes de 9:00 a 18:00 en hola@vitalcore.example.",
  },
  {
    id: "doc-02",
    title: "Catálogo: proteínas y creatinas",
    date: "2025-02-01",
    text: "Gama de proteínas: IronWhey Isolate (bote de 1 kg, 29,90 EUR, sabores chocolate y vainilla) y VeganPower (bote de 900 g, 27,50 EUR, proteína de guisante y arroz). Gama de creatinas: Kreator Mono 500 (500 g de creatina monohidrato, 19,90 EUR). Las proteínas IronWhey las suministra el proveedor Nutrilab Iberia. La creatina Kreator Mono 500 la suministra el proveedor Laboratorios Aldemar.",
  },
  {
    id: "doc-03",
    title: "Ficha de proveedor: Laboratorios Aldemar",
    date: "2024-11-20",
    text: "Laboratorios Aldemar es el proveedor de nuestras creatinas desde 2021. Todos los productos que nos entrega se envasan y controlan en su Planta Norte, la única planta del grupo con certificación de calidad Informed Sport. Cada lote sale de fábrica con un código que empieza por AN-. Las incidencias de calidad se gestionan directamente con el responsable de la Planta Norte.",
  },
  {
    id: "doc-04",
    title: "Planta Norte de Aldemar: instalaciones y capacidad",
    date: "2024-11-25",
    text: "La Planta Norte está situada en Vitoria-Gasteiz, en el polígono industrial de Jundiz. Cuenta con 4.200 m2 de producción y un laboratorio propio de análisis de pureza. Produce hasta 60 toneladas de suplementos al mes y abastece a clientes de España, Portugal y Francia.",
  },
  {
    id: "doc-05",
    title: "Política de desistimiento y reembolso",
    date: "2026-02-01",
    text: "A partir del 1 de febrero de 2026, el consumidor dispone de un plazo de desistimiento de 14 días naturales desde la recepción del pedido para solicitar la resolución del contrato y la restitución del importe abonado. El producto debe conservar el precinto de seguridad intacto. La restitución se efectuará por el mismo medio de pago empleado en la compra en un plazo máximo de 5 días hábiles desde la recepción de la mercancía devuelta. Los costes de devolución serán asumidos por Vitalcore en pedidos superiores a 40 EUR; por debajo de ese importe correrán a cargo del consumidor salvo producto defectuoso.",
  },
  {
    id: "doc-06",
    title: "Envíos y plazos de entrega",
    date: "2025-01-20",
    text: "Enviamos con transportista urgente a toda la España peninsular en 24-48 horas laborables. Los pedidos superiores a 49 EUR tienen envío gratuito; por debajo, el envío cuesta 3,95 EUR. Los pedidos hechos antes de las 14:00 salen el mismo día. Para Baleares y Canarias el plazo es de 3 a 5 días laborables y el coste es de 7,50 EUR.",
  },
  {
    id: "doc-07",
    title: "Programa de fidelización Vitalcore Club",
    date: "2025-03-05",
    text: "El Vitalcore Club es gratuito. Por cada euro gastado se acumula un punto, y cada 500 puntos se canjean por un cupón de 10 EUR. Al llegar a 2.000 puntos en un año se pasa al nivel Plata, con un 5% de descuento permanente y acceso anticipado a lanzamientos. Los puntos caducan a los 12 meses de su obtención.",
  },
  {
    id: "doc-08",
    title: "Guía de uso de la creatina Kreator Mono 500",
    date: "2025-02-12",
    text: "La dosis recomendada de Kreator Mono 500 es de 3 a 5 g diarios (una cucharada rasa), todos los días, también los de descanso. No es necesaria una fase de carga. Se disuelve en agua o zumo y conviene beber abundante líquido durante el día. No está indicada para menores de 18 años ni para embarazadas, y las personas con problemas renales deben consultar antes a su médico.",
  },
  {
    id: "doc-09",
    title: "Información de alérgenos y seguridad alimentaria",
    date: "2025-01-30",
    text: "IronWhey Isolate contiene leche y puede contener trazas de soja. VeganPower no contiene lácteos ni gluten pero se elabora en una instalación que manipula frutos secos. Kreator Mono 500 no contiene alérgenos de declaración obligatoria. Conserve todos los botes en un lugar fresco y seco, y consúmalos dentro de los 60 días siguientes a su apertura.",
  },
  {
    id: "doc-10",
    title: "Garantía de calidad y gestión de lotes defectuosos",
    date: "2025-02-18",
    text: "Si un producto llega en mal estado, con el precinto roto o con un sabor u olor anómalo, Vitalcore lo repone sin coste y sin necesidad de devolver el bote. Basta con enviar una foto del bote y del código de lote a calidad@vitalcore.example en un plazo de 15 días desde la recepción. Si se confirma un defecto de lote, se retiran todas las unidades afectadas y se avisa a los clientes que las compraron.",
  },
  {
    id: "doc-11",
    title: "Nuevo lanzamiento: NocturMag, magnesio bisglicinato",
    date: "2026-03-15",
    text: "NocturMag es el nuevo complemento de magnesio bisglicinato de Vitalcore, pensado para favorecer la recuperación muscular y el descanso nocturno. Se presenta en un bote de 120 cápsulas a 16,90 EUR. La dosis recomendada es de 2 cápsulas al día, preferiblemente por la noche, con un vaso de agua. Lo fabrica Laboratorios Aldemar y no contiene alérgenos de declaración obligatoria. Estará disponible desde el 1 de abril de 2026.",
  },

  // ── Fichas de producto con SKU exacto ─────────────────────────────────────
  {
    id: "doc-12",
    title: "Ficha de producto SKU-WHY-ISO1K: IronWhey Isolate 1 kg chocolate",
    date: "2026-01-10",
    text: "Código SKU-WHY-ISO1K. IronWhey Isolate, proteína de suero aislada, bote de 1 kg, sabor chocolate. Precio: 29,90 EUR (IVA incluido). Stock: 142 unidades. Disponible para envío inmediato.",
  },
  {
    id: "doc-13",
    title: "Ficha de producto SKU-WHY-ISO1V: IronWhey Isolate 1 kg vainilla",
    date: "2026-01-10",
    text: "Código SKU-WHY-ISO1V. IronWhey Isolate, proteína de suero aislada, bote de 1 kg, sabor vainilla. Precio: 29,90 EUR (IVA incluido). Stock: 0 unidades. Agotado; reposición prevista en 3 semanas.",
  },
  {
    id: "doc-14",
    title: "Ficha de producto SKU-CRE-KM500: Kreator Mono 500 g",
    date: "2026-01-10",
    text: "Código SKU-CRE-KM500. Kreator Mono, creatina monohidrato, bote de 500 g sin sabor. Precio: 19,90 EUR (IVA incluido). Stock: 87 unidades. Disponible para envío inmediato.",
  },
  {
    id: "doc-15",
    title: "Ficha de producto SKU-CRE-KM250: Kreator Mono 250 g",
    date: "2026-01-10",
    text: "Código SKU-CRE-KM250. Kreator Mono, creatina monohidrato, bote de 250 g sin sabor. Precio: 11,50 EUR (IVA incluido). Stock: 215 unidades. Disponible para envío inmediato.",
  },
  {
    id: "doc-16",
    title: "Ficha de producto SKU-PRE-BLZ300: pre-entreno Blaze 300",
    date: "2026-01-15",
    text: "Código SKU-PRE-BLZ300. Blaze 300, pre-entreno con 300 mg de cafeína por dosis, bote de 360 g, sabor frutos rojos. Precio: 24,90 EUR (IVA incluido). Stock: 58 unidades. No recomendado a menores de 18 años ni a personas sensibles a la cafeína.",
  },
  {
    id: "doc-17",
    title: "Ficha de producto SKU-VEG-VP900: VeganPower 900 g",
    date: "2026-01-10",
    text: "Código SKU-VEG-VP900. VeganPower, proteína vegetal de guisante y arroz, bote de 900 g, sabor cacao. Precio: 27,50 EUR (IVA incluido). Stock: 35 unidades. Disponible para envío inmediato.",
  },

  // ── Políticas con vocabulario formal ──────────────────────────────────────
  {
    id: "doc-18",
    title:
      "Incidencias en la entrega: mercancía con desperfectos por el transportista",
    date: "2025-04-02",
    text: "Cuando el paquete presente a la recepción signos evidentes de manipulación o deterioro imputables al transporte, el destinatario deberá consignar la reserva en el albarán del transportista y comunicar la incidencia a hola@vitalcore.example en un plazo máximo de 48 horas, aportando fotografías del embalaje y del contenido. Verificada la incidencia, Vitalcore procederá a la reexpedición de la mercancía a su cargo, sin coste alguno para el consumidor.",
  },
  {
    id: "doc-19",
    title: "Garantía legal de conformidad de los productos",
    date: "2025-04-10",
    text: "El vendedor responde de las faltas de conformidad que se manifiesten en un plazo de tres años desde la entrega del bien. Esta garantía legal alcanza a los accesorios (shakers, mezcladores y dosificadores) y a cualquier producto que no se ajuste a la descripción ofrecida. Ante una falta de conformidad, el consumidor podrá optar entre la reparación o la sustitución del bien y, subsidiariamente, la rebaja del precio o la resolución del contrato.",
  },
  {
    id: "doc-20",
    title: "Procedimiento de reclamación por defecto de origen",
    date: "2025-05-06",
    text: "Se entiende por defecto de origen toda deficiencia de fabricación o de envasado anterior a la puesta a disposición del producto al consumidor, tales como cierre deficiente, rotura del envase o ausencia de precinto. La reclamación se formulará por escrito a calidad@vitalcore.example, identificando el número de pedido y el código de lote. Admitida la reclamación, el consumidor podrá elegir entre la reposición del producto o la restitución íntegra del precio, incluidos los gastos de envío.",
  },
  {
    id: "doc-21",
    title: "Medios de pago y facturación",
    date: "2025-03-20",
    text: "Aceptamos tarjeta de crédito o débito, Bizum, PayPal y transferencia bancaria. El cargo se realiza en el momento de confirmar el pedido, salvo en la transferencia, que debe recibirse en 3 días hábiles. La factura se emite automáticamente y se remite al correo electrónico del cliente; también puede descargarse desde el área de cliente.",
  },
  {
    id: "doc-22",
    title: "Guía de uso del pre-entreno Blaze 300",
    date: "2026-01-20",
    text: "Mezcle un cacito (12 g) de Blaze 300 con 250 ml de agua y tómelo entre 20 y 30 minutos antes de entrenar. No supere una dosis al día ni lo tome después de las 17:00 para no afectar al sueño. Contiene 300 mg de cafeína por dosis: evite combinarlo con otras bebidas con cafeína. Empiece con media dosis para valorar la tolerancia.",
  },
  {
    id: "doc-23",
    title: "Cancelación y modificación de pedidos",
    date: "2025-03-25",
    text: "El cliente podrá cancelar o modificar su pedido, sin penalización alguna, hasta el momento en que este sea entregado al transportista. Para ello deberá comunicarlo a hola@vitalcore.example indicando el número de pedido. Una vez expedido, la cancelación no será posible y resultará de aplicación la política de desistimiento. El reembolso por cancelación se abonará en un plazo de 3 días hábiles.",
  },
  {
    id: "doc-24",
    title: "Política de protección de datos personales",
    date: "2025-01-05",
    text: "Vitalcore Nutrición Deportiva, como responsable del tratamiento, trata los datos personales facilitados con la finalidad de gestionar pedidos, facturación y atención al cliente. El interesado podrá ejercer sus derechos de acceso, rectificación, supresión, oposición, limitación y portabilidad escribiendo a hola@vitalcore.example. Los datos se conservan mientras dure la relación comercial y durante los plazos legales aplicables.",
  },
  {
    id: "doc-25",
    title: "Ficha de producto SKU-WHY-ISO2K: IronWhey Isolate 2 kg chocolate",
    date: "2026-01-12",
    text: "Código SKU-WHY-ISO2K. IronWhey Isolate, proteína de suero aislada, bote de 2 kg, sabor chocolate. Precio: 52,90 EUR (IVA incluido). Stock: 31 unidades. Disponible para envío inmediato.",
  },
  {
    id: "doc-26",
    title: "Ficha de producto SKU-WHY-ISO2V: IronWhey Isolate 2 kg vainilla",
    date: "2026-01-12",
    text: "Código SKU-WHY-ISO2V. IronWhey Isolate, proteína de suero aislada, bote de 2 kg, sabor vainilla. Precio: 52,90 EUR (IVA incluido). Stock: 12 unidades. Disponible para envío inmediato.",
  },
  {
    id: "doc-27",
    title: "Ficha de producto SKU-WHY-ISO1F: IronWhey Isolate 1 kg fresa",
    date: "2026-01-12",
    text: "Código SKU-WHY-ISO1F. IronWhey Isolate, proteína de suero aislada, bote de 1 kg, sabor fresa. Precio: 29,90 EUR (IVA incluido). Stock: 76 unidades. Disponible para envío inmediato.",
  },
  {
    id: "doc-28",
    title: "Ficha de producto SKU-CRE-KM1K: Kreator Mono 1 kg",
    date: "2026-01-12",
    text: "Código SKU-CRE-KM1K. Kreator Mono, creatina monohidrato, bote de 1 kg sin sabor. Precio: 34,90 EUR (IVA incluido). Stock: 19 unidades. Disponible para envío inmediato.",
  },
  {
    id: "doc-29",
    title: "Ficha de producto SKU-VEG-VP900V: VeganPower 900 g vainilla",
    date: "2026-01-12",
    text: "Código SKU-VEG-VP900V. VeganPower, proteína vegetal de guisante y arroz, bote de 900 g, sabor vainilla. Precio: 27,50 EUR (IVA incluido). Stock: 0 unidades. Agotado; reposición prevista en 2 semanas.",
  },
  {
    id: "doc-30",
    title: "Ficha de producto SKU-VEG-VP2K: VeganPower 2 kg cacao",
    date: "2026-01-12",
    text: "Código SKU-VEG-VP2K. VeganPower, proteína vegetal de guisante y arroz, bote de 2 kg, sabor cacao. Precio: 54,90 EUR (IVA incluido). Stock: 8 unidades. Disponible para envío inmediato.",
  },
];
