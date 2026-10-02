// Textos de tempo para a lista de partidas abertas.

/** "agora", "há 5 min", "há 3 h" ou "há 2 dias", a partir de quantos segundos se passaram. */
export function haQuanto(segundos: number): string {
  if (segundos < 60) return 'agora';
  const minutos = Math.floor(segundos / 60);
  if (minutos < 60) return `há ${minutos} min`;
  const horas = Math.floor(minutos / 60);
  if (horas < 24) return `há ${horas} h`;
  const dias = Math.floor(horas / 24);
  return `há ${dias} ${dias === 1 ? 'dia' : 'dias'}`;
}
