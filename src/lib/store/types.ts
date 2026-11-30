export type Collection =
  | "projects"
  | "orders"
  | "promos"
  | "settings"
  | "errors"
  | "outbox"
  | "feedback"
  | "requests"
  | "customers"
  | "videojobs";

export interface Store {
  get<T>(col: Collection, id: string): Promise<T | null>;
  put<T>(col: Collection, id: string, data: T): Promise<void>;
  del(col: Collection, id: string): Promise<void>;
  /** Devuelve los documentos más recientes primero. */
  list<T>(col: Collection, limit?: number): Promise<T[]>;
  /** Contador atómico (límites de uso, analítica agregada). */
  incr(key: string, by?: number): Promise<number>;
  /** Contadores cuya clave empieza por `prefix` (y, si se indica, es >= `fromKey`). */
  counters(prefix: string, fromKey?: string): Promise<Record<string, number>>;
  /** Borra los contadores cuya clave empieza por `prefix`. */
  delCounters(prefix: string): Promise<void>;
}

export interface FileStore {
  put(key: string, data: Buffer, contentType: string): Promise<void>;
  get(key: string): Promise<{ data: Buffer; contentType: string } | null>;
  del(key: string): Promise<void>;
  delPrefix(prefix: string): Promise<void>;
  /**
   * Enlace temporal de descarga directa (Supabase Storage). Sirve para vídeos grandes, que no
   * caben en la respuesta de una función de Vercel, y para que el proveedor de vídeo lea el audio.
   * En local devuelve null y el archivo se sirve desde la propia API.
   */
  signedUrl(key: string, seconds: number, downloadName?: string): Promise<string | null>;
}
