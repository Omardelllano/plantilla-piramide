import { afterEach, describe, expect, it, vi } from 'vitest';
import { createResource } from '../../src/services/live';

afterEach(() => {
  vi.useRealTimers();
});

describe('createResource', () => {
  it('carga al primer suscriptor y refresca cada intervalo', async () => {
    vi.useFakeTimers();
    const loader = vi.fn().mockResolvedValue(42);
    const r = createResource(loader, 1000);
    const salir = r.subscribe(() => {});
    await vi.advanceTimersByTimeAsync(0);
    expect(r.getSnapshot()).toEqual({ data: 42, error: null, cargando: false });
    await vi.advanceTimersByTimeAsync(3000);
    expect(loader).toHaveBeenCalledTimes(4);
    salir();
    await vi.advanceTimersByTimeAsync(3000);
    expect(loader).toHaveBeenCalledTimes(4);
  });

  it('guarda el error sin perder el último dato', async () => {
    const loader = vi.fn().mockResolvedValueOnce('ok').mockRejectedValueOnce(new Error('caído'));
    const r = createResource(loader);
    await r.refresh();
    await r.refresh();
    expect(r.getSnapshot()).toEqual({ data: 'ok', error: 'caído', cargando: false });
  });
});
