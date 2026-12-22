// Configuración del servidor. Es el ÚNICO lugar con URLs y secretos, y todo sale de variables de entorno.
export interface Config {
  port: number;
  dataDir: string;
  loomUrl: string;
  hfApiUrl: string;
  hfToken: string;
  adminToken: string;
}

export function getConfig(): Config {
  return {
    port: Number(process.env.PORT ?? 3001),
    dataDir: process.env.DATA_DIR ?? 'datos',
    loomUrl: process.env.LOOM_URL ?? 'http://127.0.0.1:8080',
    hfApiUrl: process.env.HF_API_URL ?? 'https://huggingface.co/api',
    hfToken: process.env.HF_TOKEN ?? '',
    adminToken: process.env.LAB_ADMIN_TOKEN ?? '',
  };
}
