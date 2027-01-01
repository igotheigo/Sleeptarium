/* As cinco carinhas: a mesma batatinha (bulbo) em cinco momentos, de murcha a florida. Servem para "como acordei" e para os ciclos.
   Padrao de arte (vale tambem para o terrario): formas chapadas, sem contorno, tres tons, luz de cima. */
export const NOMES = ['', 'Acabado', 'Cansado', 'Mais ou menos', 'Bem', 'Ótimo'];
const T = '#2b2118';
const olhos = {
  fechado: `<path d="M21 49.500l6.500 2M43 49.500l-6.500 2" stroke="${T}" stroke-width="2.400" stroke-linecap="round" fill="none"/>`,
  pesado: `<path d="M21.500 46.500h7a3.500 3.500 0 0 1-7 0zM35.500 46.500h7a3.500 3.500 0 0 1-7 0z" fill="${T}"/>`,
  aberto: `<circle cx="25" cy="46.500" r="2.700" fill="${T}"/><circle cx="39" cy="46.500" r="2.700" fill="${T}"/>`,
  feliz: `<path d="M21 47.500q4-5 8 0M35 47.500q4-5 8 0" stroke="${T}" stroke-width="2.600" stroke-linecap="round" fill="none"/>`,
};
const boca = (d, e = 'none') => `<path d="${d}" stroke="${T}" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round" fill="${e}"/>`;
const corpo = (a, b) => `<path d="M32 29C44 29 53 37.500 53 49.500 53 60 44 67 32 67S11 60 11 49.500C11 37.500 20 29 32 29z" fill="${a}"/><path d="M11 49.500C11 60 20 67 32 67s21-7 21-17.500c0 0-3 11.500-21 11.500S11 49.500 11 49.500z" fill="${b}"/>`;
const folha = (x, y, g, l, a, b) => `<g transform="translate(${x} ${y}) rotate(${g})"><path d="M0 0Q${l * 0.42} ${-l * 0.5} 0 ${-l}Q${-l * 0.42} ${-l * 0.5} 0 0z" fill="${a}"/><path d="M0 0Q${l * 0.42} ${-l * 0.5} 0 ${-l}z" fill="${b}"/></g>`;
const petala = (g) => `<ellipse cx="0" cy="-8.200" rx="5" ry="6.800" transform="rotate(${g})"/>`;
const ARTE = [null,
  `<path d="M32 42C46 42 56 47 56 55.500 56 63 46 67 32 67S8 63 8 55.500C8 47 18 42 32 42z" fill="#a58d7a"/><path d="M8 55.500C8 63 18 67 32 67s24-4 24-11.500c0 0-6 6.500-24 6.500S8 55.500 8 55.500z" fill="#8a7362"/>
   <path d="M32 43C31 32 38 27 45 31.500" stroke="#7d6a52" stroke-width="2.800" stroke-linecap="round" fill="none"/>${folha(45, 31, 152, 15, '#8f7c58', '#7a6948')}<g transform="translate(0 4)">${olhos.fechado}${boca('M28.500 58.500q3.500-3 7 0')}</g>`,
  `${corpo('#c2a878', '#a68d5f')}<path d="M32 30C31 22 34 17 40 17" stroke="#8c8a4e" stroke-width="2.800" stroke-linecap="round" fill="none"/>${folha(39.500, 17, 118, 14, '#a5a35c', '#8c8a4e')}${olhos.pesado}${boca('M28 56.500q4-2.500 8 0')}`,
  `${corpo('#b3bb6c', '#949d52')}<path d="M32 30V19" stroke="#6f8a45" stroke-width="2.800" stroke-linecap="round"/>${folha(32, 20, -58, 15, '#86a354', '#6f8a45')}${folha(32, 20, 58, 15, '#86a354', '#6f8a45')}${olhos.aberto}${boca('M28 55.500h8')}`,
  `${corpo('#8dbb6e', '#6d9c55')}<path d="M32 30V13" stroke="#4f8050" stroke-width="2.800" stroke-linecap="round"/>${folha(32, 24, -64, 15, '#6fa85c', '#4f8050')}${folha(32, 22, 64, 15, '#6fa85c', '#4f8050')}<path d="M32 2.500C37 6 37.500 11 32 15 26.500 11 27 6 32 2.500z" fill="#e796a8"/><path d="M32 2.500C37 6 37.500 11 32 15z" fill="#cf7890"/>${olhos.aberto}${boca('M27 54q5 4.500 10 0')}`,
  `${corpo('#6cb37f', '#4f9364')}<path d="M32 30V16" stroke="#3d7a55" stroke-width="2.800" stroke-linecap="round"/>${folha(32, 29, -66, 15, '#58a06c', '#3d7a55')}${folha(32, 29, 66, 15, '#58a06c', '#3d7a55')}<g transform="translate(32 15)"><g fill="#ee9fb2">${[0, 72, 144, 216, 288].map(petala).join('')}</g><circle r="4.600" fill="#f4c65f"/></g>${olhos.feliz}<circle cx="18.500" cy="53" r="2.600" fill="#e796a8"/><circle cx="45.500" cy="53" r="2.600" fill="#e796a8"/>${boca('M27 52.500q5 7.500 10 0z', '#7a3030')}`];
export const cara = (n, t = '') => `<svg class="cara ${t}" viewBox="0 0 64 70" aria-hidden="true">${ARTE[n]}</svg>`;
