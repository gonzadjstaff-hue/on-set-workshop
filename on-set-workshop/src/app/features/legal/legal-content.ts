import { metaPixelEnabled } from '../../core/tracking.config';

/**
 * Textos legales (borradores acordados con Antonella; pendientes de revisión legal profesional).
 * Quedaron afuera, a propósito, los pasajes sobre seña y saldo: la seña todavía no está implementada.
 */
export type LegalBlock =
  | { t: 'h2'; text: string }
  | { t: 'h3'; text: string }
  | { t: 'p'; text: string }
  | { t: 'ul'; items: string[] };

export interface LegalPage {
  title: string;
  blocks: LegalBlock[];
}

const h2 = (text: string): LegalBlock => ({ t: 'h2', text });
const h3 = (text: string): LegalBlock => ({ t: 'h3', text });
const p = (text: string): LegalBlock => ({ t: 'p', text });
const ul = (...items: string[]): LegalBlock => ({ t: 'ul', items });

export const TERMS: LegalPage = {
  title: 'Términos y condiciones',
  blocks: [
    p('ON SET. — by Antonella Garcez'),
    p('La inscripción al workshop implica la lectura y aceptación de los siguientes términos y condiciones.'),
    h2('1. Inscripción y reserva de cupo'),
    p('La inscripción es personal e intransferible, salvo autorización expresa de la organización.'),
    p(
      'Una vez vencido el plazo legal de arrepentimiento, las cancelaciones voluntarias por parte del participante no darán lugar al reintegro del importe abonado, salvo en los casos contemplados por la legislación vigente y la política de cancelación y arrepentimiento disponible en esta página web.',
    ),
    h2('2. Material educativo y propiedad intelectual'),
    p('Los contenidos, videos, presentaciones y materiales educativos proporcionados durante el workshop son de uso personal e intransferible.'),
    p('Queda prohibida su reproducción, distribución, divulgación, comercialización o reventa, total o parcial, sin autorización previa de la organización.'),
    p('Se permite compartir fragmentos breves de la experiencia en redes sociales, siempre que no impliquen la divulgación sustancial del contenido educativo.'),
    p('Las fotografías realizadas por los participantes durante las jornadas prácticas podrán ser editadas y utilizadas libremente en sus portfolios profesionales, redes sociales y materiales de autopromoción, siempre que se respeten la imagen, la integridad y la dignidad de las personas fotografiadas.'),
    p('No se permitirá la manipulación o utilización de dichas imágenes de manera denigrante, ofensiva ni en contextos que desvirtúen la naturaleza de la producción fotográfica realizada.'),
    h2('3. Cambios y cancelaciones'),
    p('La organización podrá realizar modificaciones en los horarios, locaciones o actividades programadas por cuestiones climáticas, operativas o de fuerza mayor, procurando preservar la calidad y el contenido de la experiencia.'),
    p('Cualquier modificación será comunicada a los participantes. Las cancelaciones y los reintegros se regirán por la política de cancelación y la legislación vigente, sin limitar los derechos del consumidor.'),
    h2('4. Autorización de uso de imagen'),
    p('Durante el desarrollo del workshop se realizarán registros fotográficos, audiovisuales y sonoros de las actividades y sus participantes.'),
    p('Mediante su consentimiento expreso, el participante autoriza a ON SET. y a Antonella Garcez a captar, reproducir, editar, publicar, distribuir y utilizar su imagen y voz con fines comerciales, publicitarios, promocionales e institucionales, en cualquier medio, soporte o plataforma de comunicación, sin limitación territorial ni temporal y sin que ello genere derecho a compensación económica.'),
    p('Esta autorización se otorga sin perjuicio de los derechos de revocación reconocidos por la legislación vigente.'),
    h2('5. Aceptación'),
    p('Al aceptar los presentes términos y condiciones, el participante declara haber leído y comprendido las condiciones de inscripción y participación en el workshop.'),
  ],
};

export const PRIVACY: LegalPage = {
  title: 'Política de privacidad',
  blocks: [
    p('ON SET. — by Antonella Garcez'),
    p('ON SET. es un proyecto independiente de formación fotográfica creado y organizado por María Antonella Garcez.'),
    p('El tratamiento de los datos personales recopilados a través de este sitio web se realiza de conformidad con la Ley N.º 25.326 de Protección de Datos Personales de la República Argentina.'),
    h2('1. Recopilación de datos personales'),
    p('A través de nuestro sitio web y formulario de inscripción, recopilamos los siguientes datos:'),
    ul(
      'Nombre y apellido.',
      'Correo electrónico.',
      'Teléfono de contacto (WhatsApp).',
      'Edad.',
      'Ciudad de residencia.',
      'Nivel de experiencia en fotografía.',
      'Equipo fotográfico utilizado.',
      'Preferencias alimentarias.',
      'Comprobante de pago.',
    ),
    p('Los datos solicitados en el formulario de inscripción son necesarios para gestionar la participación en el workshop y organizar adecuadamente la experiencia.'),
    p('Este sitio utiliza Google Analytics para obtener estadísticas de uso, como páginas visitadas, tipo de dispositivo y origen de la visita. Para ello puede utilizar cookies. Estos datos se usan únicamente con fines estadísticos. A través de Google Analytics no se recopilan la edad, datos sensibles ni la información cargada en el formulario de inscripción.'),
    ...(metaPixelEnabled()
      ? [
          p('Este sitio utiliza el píxel de Meta (Facebook e Instagram) para medir los resultados de la publicidad y mostrar anuncios a personas que puedan estar interesadas. Para ello, Meta puede utilizar cookies y recibir información sobre la visita, como las páginas vistas, la apertura del formulario, la reserva y el pago, incluido el importe. No se le envían el nombre, el correo, el teléfono, la edad ni las demás respuestas cargadas en el formulario.'),
        ]
      : []),
    h2('2. Finalidad del tratamiento de los datos'),
    p('La información proporcionada será utilizada para:'),
    ul(
      'Gestionar las inscripciones y reservas de cupos.',
      'Verificar los pagos correspondientes.',
      'Enviar información relacionada con el workshop.',
      'Organizar las actividades y personalizar la experiencia de los participantes.',
      'Enviar novedades, promociones e información sobre futuras actividades, cuando el usuario haya autorizado dichas comunicaciones.',
    ),
    h2('3. Comunicaciones y novedades'),
    p('Los datos de contacto de los usuarios que autoricen la recepción de comunicaciones promocionales podrán conservarse para el envío de novedades, promociones e información sobre futuras ediciones, workshops y actividades de ON SET.'),
    p('El usuario podrá solicitar la baja de estas comunicaciones en cualquier momento, sin que ello afecte su inscripción ni su participación en el workshop.'),
    h2('4. Acceso de terceros a los datos'),
    p('Los datos personales no serán vendidos ni comercializados a terceros.'),
    p('Únicamente podrán acceder a ellos las personas autorizadas por la organización y los proveedores de servicios tecnológicos, administrativos o de pago que resulten necesarios para el funcionamiento del sitio web y la realización del workshop, así como las autoridades competentes cuando exista una obligación legal.'),
    h2('5. Seguridad de la información'),
    p('ON SET. adoptará las medidas técnicas y organizativas necesarias para proteger los datos personales de sus usuarios, de conformidad con la legislación vigente.'),
    p('No obstante, ningún sistema de transmisión o almacenamiento de información digital puede garantizar una seguridad absoluta frente a eventuales incidentes informáticos o accesos no autorizados.'),
    p('En caso de producirse un incidente de seguridad, ON SET. adoptará las medidas correspondientes conforme a la normativa aplicable.'),
    h2('6. Derechos del titular de los datos'),
    p('Los usuarios podrán solicitar el acceso, rectificación, actualización o supresión de sus datos personales, así como revocar su consentimiento para la recepción de comunicaciones promocionales, de conformidad con la legislación vigente.'),
    p('Para ejercer estos derechos, podrán comunicarse a través del correo electrónico de contacto de ON SET.'),
    p('La Agencia de Acceso a la Información Pública, como autoridad de aplicación de la Ley N.º 25.326, recibe denuncias y reclamos relacionados con el incumplimiento de la normativa de protección de datos personales.'),
    h2('7. Responsable del tratamiento de los datos'),
    p('Responsable: María Antonella Garcez.'),
    p('Nombre del proyecto: ON SET.'),
    p('Correo electrónico de contacto: mantogarcez123@gmail.com'),
  ],
};

export const CANCELLATION: LegalPage = {
  title: 'Botón de arrepentimiento',
  blocks: [
    h2('Política de cancelación y arrepentimiento'),
    p('ON SET. — by Antonella Garcez'),
    h3('1. Derecho de arrepentimiento'),
    p('De conformidad con el artículo 34 de la Ley N.º 24.240 de Defensa del Consumidor y el artículo 1110 del Código Civil y Comercial de la Nación, el participante podrá ejercer su derecho de arrepentimiento dentro del plazo legal de 10 días corridos desde la contratación del servicio.'),
    p('Para ejercer este derecho, no será necesario expresar el motivo de la cancelación.'),
    p('Cuando corresponda el ejercicio del derecho de arrepentimiento, se reintegrará la totalidad del importe abonado, sin penalizaciones ni gastos a cargo del participante.'),
    h3('2. Cancelaciones fuera del plazo de arrepentimiento'),
    p('Una vez vencido el plazo legal de arrepentimiento, las cancelaciones voluntarias por parte del participante no darán lugar al reintegro del importe abonado, salvo en los casos contemplados por la legislación vigente.'),
    h3('3. Cancelaciones por parte de la organización'),
    p('En caso de cancelación definitiva del workshop por parte de la organización, se reintegrará la totalidad del importe abonado por el participante.'),
    h3('4. Reprogramación de actividades'),
    p('En caso de que alguna de las clases deba ser reprogramada por cuestiones climáticas, operativas o de fuerza mayor, y el participante no pueda asistir a la nueva fecha, se ofrecerá el reintegro proporcional correspondiente a la clase reprogramada.'),
    p('A estos efectos, cada una de las tres instancias del workshop representará un tercio del valor total contratado.'),
    p('Esta alternativa se ofrecerá sin perjuicio de los derechos del consumidor reconocidos por la legislación vigente.'),
    h3('5. Procedimiento de arrepentimiento'),
    p('Para ejercer el derecho de arrepentimiento, el participante podrá completar el formulario disponible a continuación.'),
    p('Una vez enviada la solicitud, recibirá dentro de las 24 horas un código de identificación del trámite y la información correspondiente para gestionar el reintegro, cuando corresponda.'),
  ],
};

/** Introducción que va entre la política de cancelación y los campos del formulario. */
export const WITHDRAWAL_INTRO: LegalBlock[] = [
  h2('Botón de arrepentimiento'),
  p('De conformidad con el artículo 34 de la Ley N.º 24.240 de Defensa del Consumidor y el artículo 1110 del Código Civil y Comercial de la Nación, tenés derecho a cancelar tu inscripción dentro de los 10 días corridos posteriores a la contratación del workshop, sin necesidad de justificar tu decisión.'),
  p('Si el plazo vence en un día inhábil, se extenderá hasta el primer día hábil siguiente.'),
  p('Al ejercer este derecho dentro del plazo legal, recibirás el reintegro de la totalidad del importe abonado, sin penalizaciones ni gastos adicionales.'),
  p('Una vez vencido dicho plazo, las cancelaciones se regirán por nuestra política de cancelación y arrepentimiento, respetando los derechos reconocidos por la legislación vigente.'),
  p('Para solicitar el arrepentimiento de tu inscripción, completá el siguiente formulario. Recibirás por correo electrónico un código de identificación de tu solicitud dentro de las 24 horas posteriores a su envío.'),
];
