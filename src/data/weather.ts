/**
 * Meteorologia real — Open-Meteo (https://open-meteo.com).
 * ------------------------------------------------------------------
 * Escolhido em vez do OpenWeatherMap por não exigir chave de API
 * (nada de segredos a gerir) e por ser gratuito e sem limites práticos
 * para uso pessoal — alinhado com o princípio offline-first do projeto.
 * A meteorologia é obtida por coordenadas GPS (lat/lon do terreno).
 */

import type { IconName } from '@/components/ui';
import { t } from '@/i18n';

import type { DiaMeteo, Meteorologia } from './types';

/** Agrupamento do estado do tempo, para escolher conselho e ícone. */
type GrupoTempo = 'limpo' | 'nuvens' | 'nevoeiro' | 'chuva' | 'neve' | 'trovoada';

/** Descrição PT-PT + grupo para cada código WMO (weather_code). */
const CODIGOS_WMO: Record<number, { condicao: string; grupo: GrupoTempo }> = {
  0: { get condicao() { return t('meteo.wmo0'); }, grupo: 'limpo' },
  1: { get condicao() { return t('meteo.wmo1'); }, grupo: 'limpo' },
  2: { get condicao() { return t('meteo.wmo2'); }, grupo: 'nuvens' },
  3: { get condicao() { return t('meteo.wmo3'); }, grupo: 'nuvens' },
  45: { get condicao() { return t('meteo.wmo45'); }, grupo: 'nevoeiro' },
  48: { get condicao() { return t('meteo.wmo48'); }, grupo: 'nevoeiro' },
  51: { get condicao() { return t('meteo.wmo51'); }, grupo: 'chuva' },
  53: { get condicao() { return t('meteo.wmo53'); }, grupo: 'chuva' },
  55: { get condicao() { return t('meteo.wmo55'); }, grupo: 'chuva' },
  56: { get condicao() { return t('meteo.wmo56'); }, grupo: 'chuva' },
  57: { get condicao() { return t('meteo.wmo57'); }, grupo: 'chuva' },
  61: { get condicao() { return t('meteo.wmo61'); }, grupo: 'chuva' },
  63: { get condicao() { return t('meteo.wmo63'); }, grupo: 'chuva' },
  65: { get condicao() { return t('meteo.wmo65'); }, grupo: 'chuva' },
  66: { get condicao() { return t('meteo.wmo66'); }, grupo: 'chuva' },
  67: { get condicao() { return t('meteo.wmo67'); }, grupo: 'chuva' },
  71: { get condicao() { return t('meteo.wmo71'); }, grupo: 'neve' },
  73: { get condicao() { return t('meteo.wmo73'); }, grupo: 'neve' },
  75: { get condicao() { return t('meteo.wmo75'); }, grupo: 'neve' },
  77: { get condicao() { return t('meteo.wmo77'); }, grupo: 'neve' },
  80: { get condicao() { return t('meteo.wmo80'); }, grupo: 'chuva' },
  81: { get condicao() { return t('meteo.wmo81'); }, grupo: 'chuva' },
  82: { get condicao() { return t('meteo.wmo82'); }, grupo: 'chuva' },
  85: { get condicao() { return t('meteo.wmo85'); }, grupo: 'neve' },
  86: { get condicao() { return t('meteo.wmo86'); }, grupo: 'neve' },
  95: { get condicao() { return t('meteo.wmo95'); }, grupo: 'trovoada' },
  96: { get condicao() { return t('meteo.wmo96'); }, grupo: 'trovoada' },
  99: { get condicao() { return t('meteo.wmo99'); }, grupo: 'trovoada' },
};

const DESCONHECIDO = { get condicao() { return t('meteo.wmoDesconhecido'); }, grupo: 'nuvens' as const };

/** Ícone MaterialCommunityIcons para o código WMO (varia dia/noite). */
function iconePara(code: number, dia: boolean): IconName {
  if (code === 0) return dia ? 'weather-sunny' : 'weather-night';
  if (code === 1 || code === 2) return dia ? 'weather-partly-cloudy' : 'weather-night-partly-cloudy';
  if (code === 3) return 'weather-cloudy';
  if (code === 45 || code === 48) return 'weather-fog';
  if (code >= 51 && code <= 57) return 'weather-partly-rainy';
  if (code === 65 || code === 82) return 'weather-pouring';
  if ((code >= 61 && code <= 64) || code === 80 || code === 81) return 'weather-rainy';
  if (code === 66 || code === 67) return 'weather-snowy-rainy';
  if (code === 75 || code === 86) return 'weather-snowy-heavy';
  if ((code >= 71 && code <= 77) || code === 85) return 'weather-snowy';
  if (code === 95) return 'weather-lightning';
  if (code === 96 || code === 99) return 'weather-lightning-rainy';
  return 'weather-cloudy';
}

/**
 * Conselho prático para o criador, conforme as condições. Ordenado por
 * prioridade (o risco mais relevante para os animais aparece primeiro).
 */
function conselhoPecuario(o: {
  grupo: GrupoTempo;
  maxima: number;
  minima: number;
  vento: number;
  precipitacao: number;
}): string {
  if (o.grupo === 'trovoada') return t('meteo.conselho.trovoada');
  if (o.grupo === 'neve') return t('meteo.conselho.neve');
  if (o.minima <= 2) return t('meteo.conselho.frio');
  if (o.grupo === 'chuva' || o.precipitacao >= 1) return t('meteo.conselho.chuva');
  if (o.maxima >= 32) return t('meteo.conselho.calorForte');
  if (o.vento >= 35) return t('meteo.conselho.vento');
  if (o.grupo === 'nevoeiro') return t('meteo.conselho.nevoeiro');
  if (o.maxima >= 26) return t('meteo.conselho.quente');
  return t('meteo.conselho.calmo');
}

/** Coordenadas + nome do local para a consulta meteorológica. */
export type LocalMeteo = { latitude: number; longitude: number; local: string };

/** Resposta parcial da Open-Meteo que nos interessa. */
type OpenMeteoResp = {
  current?: {
    temperature_2m?: number;
    relative_humidity_2m?: number;
    precipitation?: number;
    weather_code?: number;
    wind_speed_10m?: number;
    is_day?: number;
  };
  daily?: {
    time?: string[];
    temperature_2m_max?: number[];
    temperature_2m_min?: number[];
    weather_code?: number[];
    precipitation_sum?: number[];
    precipitation_probability_max?: number[];
  };
};

/**
 * Quantos dias se pedem: hoje mais sete. O criador pediu "o dia seguinte e os
 * próximos 7 dias", e são os mesmos oito dias — amanhã é o primeiro desses
 * sete. Pedir hoje junto é de graça e é o que garante que o cartão de cima e o
 * primeiro dia da lista contam a mesma história.
 */
const DIAS_PREVISAO = 8;

/** O bloco diário da resposta, convertido em dias. Vazio se não vier nada. */
function diasDe(daily: OpenMeteoResp['daily']): DiaMeteo[] {
  const datas = daily?.time ?? [];
  const dias: DiaMeteo[] = [];
  for (let i = 0; i < datas.length; i++) {
    const max = daily?.temperature_2m_max?.[i];
    const min = daily?.temperature_2m_min?.[i];
    // Um dia sem temperaturas não é um dia: mostrá-lo dava um cartão com dois
    // travessões, que se lê como avaria e não como "a API não sabe".
    if (max == null || min == null) continue;
    const code = Number(daily?.weather_code?.[i] ?? 3);
    const info = CODIGOS_WMO[code] ?? DESCONHECIDO;
    const prob = daily?.precipitation_probability_max?.[i];
    dias.push({
      data: datas[i],
      maxima: Math.round(max),
      minima: Math.round(min),
      condicao: info.condicao,
      // Sempre o ícone de dia: uma previsão é sobre o dia inteiro, e uma lua
      // ao lado de "amanhã" lê-se como se fosse a previsão para a noite.
      icone: iconePara(code, true),
      precipitacao: Math.round((daily?.precipitation_sum?.[i] ?? 0) * 10) / 10,
      probabilidadeChuva: prob == null ? undefined : Math.round(prob),
    });
  }
  return dias;
}

/**
 * Obtém a meteorologia atual e a previsão dos próximos dias para as coordenadas
 * dadas. Lança em caso de falha de rede ou resposta inválida — quem chama
 * decide o fallback.
 */
export async function fetchMeteorologia(
  loc: LocalMeteo,
  signal?: AbortSignal,
): Promise<Meteorologia> {
  const params = new URLSearchParams({
    latitude: String(loc.latitude),
    longitude: String(loc.longitude),
    current: 'temperature_2m,relative_humidity_2m,precipitation,weather_code,wind_speed_10m,is_day',
    daily:
      'temperature_2m_max,temperature_2m_min,weather_code,precipitation_sum,precipitation_probability_max',
    timezone: 'auto',
    forecast_days: String(DIAS_PREVISAO),
  });
  const resp = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`, { signal });
  if (!resp.ok) throw new Error(`Open-Meteo respondeu ${resp.status}`);

  const dados = (await resp.json()) as OpenMeteoResp;
  const cur = dados.current;
  if (!cur || cur.temperature_2m == null) throw new Error('Resposta meteorológica sem dados atuais');

  const code = Number(cur.weather_code ?? 3);
  const info = CODIGOS_WMO[code] ?? DESCONHECIDO;
  const dia = cur.is_day !== 0;

  const maxima = Math.round(dados.daily?.temperature_2m_max?.[0] ?? cur.temperature_2m);
  const minima = Math.round(dados.daily?.temperature_2m_min?.[0] ?? cur.temperature_2m);
  const vento = Math.round(cur.wind_speed_10m ?? 0);
  const precipitacao = Math.round((cur.precipitation ?? 0) * 10) / 10;

  return {
    local: loc.local,
    temperatura: Math.round(cur.temperature_2m),
    condicao: info.condicao,
    icone: iconePara(code, dia),
    humidade: Math.round(cur.relative_humidity_2m ?? 0),
    vento,
    precipitacao,
    maxima,
    minima,
    conselho: conselhoPecuario({ grupo: info.grupo, maxima, minima, vento, precipitacao }),
    dias: diasDe(dados.daily),
  };
}
