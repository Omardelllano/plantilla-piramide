// Tipos compartidos: se pueden importar desde cualquier capa.
export interface Model {
  id: string;
  nombre: string;
  hfRepo: string;
  cuantizacion: string;
  tamanoGb: number;
}

export interface Benchmark {
  id: string;
  modelId: string;
  fecha: string;
  tokens: number;
  segundos: number;
  tokS: number;
  ramGb: number;
  ok: boolean;
}

export interface ServerStatus {
  online: boolean;
  modelos: string[];
  latenciaMs: number | null;
}

export interface Stats {
  promedioTokS: number;
  corridas: number;
}
