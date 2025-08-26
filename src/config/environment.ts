export interface EnvironmentConfig {
  nodeEnv: string;
  port: number;
  openaiApiKey?: string;
  openaiModel: string;
  allowedOrigins: string[];
}

export const getEnvironmentConfig = (): EnvironmentConfig => {
  return {
    nodeEnv: process.env.NODE_ENV || 'development',
    port: parseInt(process.env.PORT || '3000', 10),
    openaiApiKey: process.env.OPENAI_API_KEY,
    openaiModel: process.env.OPENAI_MODEL || 'gpt-3.5-turbo',
    allowedOrigins: process.env.ALLOWED_ORIGINS?.split(',') || ['*'],
  };
};

export const config = getEnvironmentConfig();
