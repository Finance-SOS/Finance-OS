# ==========================================
# ESTÁGIO 1: Build da aplicação (Frontend + Backend)
# ==========================================
FROM node:20-alpine AS builder

WORKDIR /app

# Copia arquivos de dependências
COPY package*.json ./

# Instala todas as dependências para o build
RUN npm install

# Copia todo o código-fonte do projeto
COPY . .

# Gera dist/ (Frontend Vite) e dist/server.cjs (Backend Express)
RUN npm run build

# ==========================================
# ESTÁGIO 2: Execução em Produção
# ==========================================
FROM node:20-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000

# Instala apenas dependências de produção para manter a imagem otimizada
COPY package*.json ./
RUN npm install --omit=dev --no-audit --no-fund && npm cache clean --force

# Copia o build gerado (frontend estático + server.cjs)
COPY --from=builder /app/dist ./dist

# Expõe a porta do servidor
EXPOSE 3000

# Inicia o servidor que atende tanto o Frontend quanto a API
CMD ["node", "dist/server.cjs"]