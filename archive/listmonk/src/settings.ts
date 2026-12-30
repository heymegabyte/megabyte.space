const names = {
  LISTMONK_app__admin_username: 'ADMIN_USER',
  LISTMONK_app__admin_password: 'ADMIN_PASSWORD',
  LISTMONK_db__host: 'DB_HOST',
  LISTMONK_db__user: 'DB_USER',
  LISTMONK_db__password: 'DB_PASSWORD',
  LISTMONK_db__database: 'DB_NAME',
} as const;

export type Settings = Partial<Record<(typeof names)[keyof typeof names], string>>;

export function containerEnvironment(settings: Settings): Record<string, string> {
  const result: Record<string, string> = {
    LISTMONK_app__address: '0.0.0.0:9000',
    LISTMONK_db__port: '5432',
    LISTMONK_db__ssl_mode: 'require',
  };
  for (const [key, binding] of Object.entries(names)) {
    const value = settings[binding];
    if (!value?.trim()) throw new Error(`Missing binding: ${binding}`);
    result[key] = value;
  }
  return result;
}
