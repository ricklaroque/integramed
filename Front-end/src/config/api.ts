// Configuração da URL base da API
// Em produção, use a variável de ambiente VITE_API_URL configurada no Vercel
// Em desenvolvimento, usa http://localhost:3000 como fallback
export const API_BASE_URL = (import.meta as any).env?.VITE_API_URL || 'http://localhost:3000';
