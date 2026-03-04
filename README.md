# Despacho Alarm

Aplicativo Windows que roda em segundo plano e avisa **30 minutos antes** do horário de despacho de cada marketplace. Busca os dados via **API HTTP** do backend (Lovable).

---

## Instalar no Windows (só o .exe)

1. **Envie** para o PC Windows apenas o arquivo:  
   `release/Despacho Alarm Setup 1.0.0.exe`  
   (pode zipar para enviar; no Windows descompacte e use o .exe.)

2. **No Windows:** salve o `.exe` em uma pasta local (ex.: Downloads). Não use pasta de rede (ex.: Z:).

3. **Duplo clique** em `Despacho Alarm Setup 1.0.0.exe` e conclua a instalação.

4. **Configure a API:** crie o arquivo `.env` em `%APPDATA%\despacho-alarm` com a linha `API_URL=https://meuapp.lovable.app/api` (veja LEIA-ME na pasta release). Depois abra o app; ele fica na bandeja e avisa 30 min antes de cada despacho.

---

## Requisitos

- Node.js 18+
- Windows (para build do instalador .exe)

## Configuração (variável de ambiente)

Uma única variável:

- **API_URL** — URL base da API do backend (Lovable). O app faz `GET {API_URL}/despachos`.

Exemplo:

```env
API_URL=https://meuapp.lovable.app/api
```

- Em **desenvolvimento:** crie um `.env` na pasta `despacho-alarm-app` com `API_URL=...`.
- No **Windows instalado:** crie `.env` em `%APPDATA%\despacho-alarm\` com a mesma linha.

Veja `.env.example`.

## Formato da API `/despachos`

A resposta deve ser um **array** de objetos com:

- `nome` — nome do marketplace
- `horario_despacho` — horário do despacho (string, ex.: ISO ou "HH:mm")
- `horario_alarme` — horário do alarme (30 min antes)
- `minutos_restantes` — número (minutos até o despacho; negativo se atrasado)

## Desenvolvimento

```bash
cd despacho-alarm-app
npm install
# Crie .env com API_URL=https://meuapp.lovable.app/api
npm run dev
```

O app inicia na bandeja e faz polling em `{API_URL}/despachos`. Clique no ícone para abrir a janela de detalhes. Menu do tray: **Abrir**, **Configurações**, **Sair**.

## Build (executável Windows)

```bash
npm run compile
npm run dist
# Ou para x64 a partir de Mac/Linux:
npx electron-builder --win nsis --x64
```

Artefatos em `release/`: `Despacho Alarm Setup 1.0.0.exe` (instalador).

### Atualização automática (GitHub Releases)

O app verifica atualizações em **VitorCasagrande/despacho-alarm-app**. Em **Configurações** há a versão atual e o botão **Verificar atualizações**.

**Repositório dedicado (evita 404):** O app está configurado para buscar atualizações no repositório **despacho-alarm-app**. Se ainda não existir:

1. No GitHub, crie um repositório **novo** chamado `despacho-alarm-app` (em https://github.com/new).
2. Na pasta do projeto (onde está este README), inicialize git e envie o código:
   ```bash
   git init
   git add .
   git commit -m "Despacho Alarm app"
   git branch -M main
   git remote add origin https://github.com/VitorCasagrande/despacho-alarm-app.git
   git push -u origin main
   ```
3. Gere o instalador e publique o primeiro release: `npm run dist` e depois `npm run release:github`.

Para publicar uma **nova** versão (para a atualização automática funcionar):

**Opção A – Script com GitHub CLI (recomendado)**  
1. Instale o [GitHub CLI](https://cli.github.com/) e faça login: `gh auth login`.  
2. Aumente `version` em `package.json` se for nova versão (ex.: 1.0.1).  
3. Rode `npm run dist` para gerar o instalador.  
4. Rode `npm run release:github` (ou `./scripts/publish-release.sh`). O script cria o release no GitHub e anexa o `.exe`, o `latest.yml` e o `.blockmap`.

**Opção B – Publicar com token**  
Defina `GH_TOKEN` (Personal Access Token do GitHub com permissão `repo`) e rode `npm run dist:publish`. O electron-builder sobe o release automaticamente.

**Opção C – Manual**  
1. Rode `npm run dist`.  
2. No repositório **VitorCasagrande/despacho-alarm-app**, crie um **Release** com a tag `v1.0.0` (ou a versão atual).  
3. Anexe ao release: `Despacho Alarm Setup 1.0.0.exe`, `latest.yml` e o arquivo `.blockmap`. O instalador na release precisa estar com o nome **sem espaços** (`Despacho-Alarm-Setup-1.0.0.exe`) para o electron-updater baixar corretamente; renomeie o arquivo ao anexar, se necessário.

## Funcionamento

1. **Sem login:** o app não usa autenticação; só precisa da URL da API.
2. **Segundo plano:** ao fechar a janela, o app permanece na bandeja.
3. **Dados:** a cada X segundos (padrão 60), o app chama `GET {API_URL}/despachos`.
4. **Cache:** sem internet, usa o último dado válido e mostra status "Offline".
5. **Notificações:** 30 min antes do despacho (Windows toast). Opção para notificar "despacho já passou" (atrasado).
6. **Tooltip:** ao passar o mouse no ícone do tray, mostra marketplaces, "faltam X min" e horário.
7. **Configurações:** intervalo de atualização (15–300 s), notificação atrasado, testar notificação/popup, versão do app, verificar atualizações, status Conectado/Offline.

## Estrutura

- `src/main/` — processo principal Electron (janelas, tray, polling, notificações, API)
- `src/preload/` — bridge para o renderer
- `src/renderer/` — telas (detalhes, configurações)
- `assets/` — ícone (opcional)

## Múltiplas máquinas Windows

Instale o `.exe` e crie o `.env` em `%APPDATA%\despacho-alarm` com `API_URL=...` (URL do seu backend). O app funciona em qualquer Windows com a mesma API.
