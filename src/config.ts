import musica from './assets/musica.mp3'
import portada from './assets/portada.jpg'

/** Todo lo editable de la invitación está en este archivo. */
export const config = {
  novios: { ella: 'Patricia', el: 'César' },
  fecha: {
    iso: '2027-01-30',
    larga: 'Sábado 30 de enero de 2027',
    corta: '30 · 01 · 2027',
    zona: '-06:00', // Centro de México
  },
  mensaje:
    'Con la bendición de Dios y el amor que nos une, queremos dar el sí para toda la vida. Será un honor que nos acompañes.',
  // hora en formato 24 h ('16:00'). Vacío = "Horario por confirmar".
  ceremonia: {
    nombre: 'Templo del Señor de la Misericordia', ciudad: 'La Loma de Valladolid, Aguascalientes',
    hora: '16:00', maps: 'https://www.google.com/maps/search/?api=1&query=22.012028,-102.309056', foto: '',
  },
  recepcion: {
    nombre: 'Tendenza Terraza/Jardín', ciudad: 'San Miguel de Díaz 140, Jesús María, Ags.',
    hora: '18:00', maps: 'https://www.google.com/maps/search/?api=1&query=Tendenza+Terraza+Jardin+San+Miguel+de+Diaz+140+Jesus+Maria', foto: '',
  },
  itinerario: [
    { icono: 'anillos', titulo: 'Ceremonia religiosa', hora: '16:00' },
    { icono: 'copas', titulo: 'Recepción', hora: '18:00' },
    { icono: 'cena', titulo: 'Cena', hora: '18:15' },
    { icono: 'baile', titulo: 'Baile', hora: '20:00' },
  ],
  // Para cambiar la portada, reemplaza src/assets/portada.jpg
  portada,
  vestimenta: { titulo: 'Libre', nota: '' },
  regalos: { texto: '', enlace: '' }, // sección oculta si texto está vacío
  musica, // para cambiarla, reemplaza src/assets/musica.mp3
  confirmacion: {
    limite: '', // '' para no mostrar fecha límite
    // URL /exec de Apps Script (ver README). Sin ella no se guardan respuestas.
    servicio: 'https://script.google.com/macros/s/AKfycbwN7UeqoE6I7ieTTLJ6h22Vtp3D8mmrW5-MLSwgsTsnFHk_TnbSCptUle7DqXa4SCftSQ/exec',
  },
}
