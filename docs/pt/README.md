 

</div>


<div align="center">
  <img src="../../docs/logo-horizontal.svg" alt="MopukuXC" width="650" height="*" />

<p align="center">
  <img src="https://img.shields.io/badge/version-v1.0.1-f59e0b?style=flat-square" alt="Version v1.0.1">
  <img src="https://img.shields.io/badge/Platform-Linux-FCC624?style=flat-square&logo=linux&logoColor=black" alt="Linux">
  <img src="https://img.shields.io/badge/i18n-EN%20%7C%20PT--BR-3b82f6?style=flat-square" alt="i18n">
  <img src="https://img.shields.io/badge/License-Apache_2.0-D22128?style=flat-square" alt="License Apache 2.0">
</p>


  
  <p><strong>Processador de imagens em lote para Ubuntu e Debian</strong> com interface escura compacta inspirada no NotepadLX, recorte/preenchimento inteligente, transparência e exportação direta para pasta local, ZIP, FTP/FTPS/SFTP e Google Drive</p>
  <p>
    <sub>
      <a href="../../README.md">[English]</a> · <strong>[Português (PT-BR)] </strong> · <a href="../en/USERSMANUAL.md">[User Manual (EN)]</a> · <a href="MANUAL_DO_USUARIO.md">[Manual do Usuário (PT-BR)]</a>
    </sub>  
  </p>
</div>

<p align="center">
  <img src="../../docs/screenshot01.png" alt="NotepadLX screenshot" width="900">
</p>


<p><br></p>
<h1>Por quê Mopuku?</h1>
<p>
<b>Mopuku</b> is a word of Indigenous origin (from the Tupi / Nheengatu language family) formed by the causative prefix mo- ("to make", "to render") and the root puku ("long", "extended").<br>
Na prática, o termo assume dois sentidos principais dependendo do contexto linguístico:<br>
<ul>
  <li><b>Tupi Antigo / Construção conceitual:</b> Significa "alongar", "estender" ou "tornar comprido" (fazer algo ganhar extensão).</li>
  <li><b>Nheengatu (Língua Geral Amazônica):</b> Em registros históricos de vocabulário indígena, o verbo mopuku também é traduzido como "demorar" ou "prolongar" no tempo.</li>
</ul>
</p>




<p><br></p>
<h1>Recursos</h1>

- **Fila em lote com arrastar e soltar** — prévia ao vivo em Canvas com comparador **Antes / Depois** e estimativa de tamanho.
- **Proporções e dimensões exatas**:
  - `Original`, `1:1`
  - **Paisagem**: `16:9`, `4:3`, `5:4`, `1.9:1`
  - **Retrato**: `9:16`, `3:4`, `4:5`
  - **Custom**: proporção personalizada (`:`) **ou** tamanho exato em **Pixels (`px`)** (`×`, inteiros `1–8192`), com botão para inverter orientação (`Paisagem ↔ Retrato`).
- **Enquadramento e fundo**:
  - Corte automático com ponto focal (grade 3×3)
  - Borda adaptativa (espelhamento suave)
  - Desfoque ambiente ajustável
  - Gradiente IA (análise opcional de foco e paleta via `gemini-helium`)
  - Cor sólida
- **Formatos suportados** (importação e exportação): `WebP`, `JPEG`, `PNG`, `GIF`, `AVIF`, `HEIC`, `JXL` e `SVG`.
  - **Transparência e Chroma Key** para `PNG`, `GIF` e `SVG` (remoção de cor de fundo com tolerância ajustável).
  - *Nota sobre SVG:* o arquivo `.svg` gerado embute a imagem PNG processada sem perdas com transparência e `viewBox` exato (sem vetorização de traços).
  - *Nota sobre JXL:* requer `libjxl-tools` no sistema (suportado via script na aba **Linux CLI**).
- **Destinos de exportação**:
  - Pasta local direta (via File System Access API em Chromium/Chrome) ou pacote **ZIP**
  - Servidor remoto **SFTP / FTP / FTPS** (validação contra endereços privados/locais)
  - **Google Drive** (selecionar ou criar pastas e enviar direto para a nuvem)
- **Histórico local (IndexedDB)** — miniaturas, dimensões, filtros por formato/destino e economia total salva no navegador.
- **Script Linux CLI** — gera automaticamente um script Bash (`imagemagick`) e um atalho `.desktop` prontos para Ubuntu/Debian com suas configurações atuais.
- **Multi-idioma (7 idiomas)** — seletor no canto superior direito: **Português (PT)**, **English (EN)**, **Deutsch (DE)**, **Español (ES)**, **Français (FR)**, **Italiano (IT)** e **Русский (RU)**.


<p><br></p>
<h1>Documentação</h1>

| Idioma | README | Manual do Usuário |
| --- | --- | --- |
| Português (BR) | [docs/pt/README.md](README.md) | [docs/pt/MANUAL_DO_USUARIO.md](MANUAL_DO_USUARIO.md) |
| English | [README.md](../../README.md) | [docs/en/USERSMANUAL.md](../en/USERSMANUAL.md) |

Os logos e materiais gráficos ficam centralizados em [`docs/`](../) (iniciando por `docs/mopukuxc.svg`).

<p><br></p>

<h1>Instalação no Ubuntu / Debian (`.deb`)</h1>

1. Baixe o arquivo `mopukuxc_<versao>_amd64.deb` na aba **Releases** do repositório.
2. Instale com:

```bash
sudo apt update
sudo apt install ./mopukuxc_*_amd64.deb
```

3. Abra **MopukuXC** pelo menu de aplicativos ou pelo terminal:

```bash
mopukuxc
```

<h2>Dependências recomendadas</h2>

```bash
sudo apt install -y imagemagick curl nodejs libheif-examples libjxl-tools chromium
```

> O launcher `/usr/bin/mopukuxc` detecta o `node` no `PATH`, `/usr/local/bin/node` ou `nvm` e abre a janela com um perfil isolado (`~/.config/mopukuxc/browser-profile`), mantendo o servidor local ativo enquanto a janela estiver aberta. Logs de inicialização ficam em `/tmp/mopukuxc.log`.

<h2>Gerar uma nova Release `.deb` pelo GitHub Actions</h2>

1. Acesse a aba **Actions** no repositório e selecione **Build Ubuntu/Debian .deb**.
2. Clique em **Run workflow**.
3. Informe a versão (ex.: `1.0.1`) e mantenha `publish_release` marcado.
4. Ao finalizar, o pacote `.deb` estará anexado na nova **Release** (`v1.0.1`) e também como *Artifact*.

Para atualizar uma instalação existente:

```bash
sudo apt install --reinstall ./mopukuxc_1.0.1_amd64.deb
```

<p><br></p>

<h1>Configuração opcional de IA (local / `.deb`)</h1>

Os recursos principais funcionam sem nenhuma chave de API. Se quiser ativar a análise opcional de ponto focal e paleta de gradiente por IA, crie `~/.config/mopukuxc/.env`:

```env
GEMINI_API_KEY="sua_chave_aqui"
```

<p><br></p>

<h1>Desenvolvimento local</h1>

```bash
# 1. Instalar dependências
npm install

# 2. (Opcional) Copiar variáveis de ambiente
cp .env.example .env

# 3. Rodar em modo desenvolvimento (Express + Vite em http://localhost:3000)
npm run dev
```

<h2>Scripts disponíveis</h2>

| Comando | Descrição |
| --- | --- |
| `npm run dev` | Inicia o servidor Express com Vite em modo desenvolvimento |
| `npm run build` | Compila o frontend com Vite para `dist/` |
| `npm run lint` | Executa checagem TypeScript (`tsc --noEmit`) |

<p><br></p>

<h1>Estrutura do projeto</h1>

```text
├── .github/workflows/build-deb.yml   # Pipeline de build e Release do pacote .deb
├── docs/
│   ├── mopukuxc.svg                  # Logo/ícone compartilhado na documentação
│   ├── en/
│   │   └── USERSMANUAL.md            # Manual do usuário (Inglês)
│   └── pt/
│       ├── README.md                 # README (Português)
│       └── MANUAL_DO_USUARIO.md      # Manual do usuário (Português)
├── packaging/mopukuxc.svg            # Ícone empacotado no .deb (.desktop/hicolor)
├── server.ts                         # Backend Express (ImageMagick, FTP/SFTP, análise IA)
├── src/
│   ├── App.tsx                       # Shell principal, barra de menus, toolbar, filmstrip e status bar
│   ├── types.ts                      # Tipos compartilhados
│   ├── components/
│   │   ├── InspectorSidebar.tsx      # Painel lateral de ajustes de lote
│   │   ├── RemoteDrawer.tsx          # Painel rápido de pasta local, FTP/SFTP e Drive
│   │   ├── PreviewCanvas.tsx         # Prévia ao vivo e comparador antes/depois
│   │   ├── HistoryView.tsx           # Histórico local com filtros
│   │   ├── DestinationsView.tsx      # Configuração completa de destinos
│   │   ├── LinuxCliView.tsx          # Gerador de script Bash e .desktop
│   │   └── MopukuLogo.tsx            # Logotipo SVG inline
│   └── lib/
│       ├── i18n.ts                   # Dicionários para PT, EN, DE, ES, FR, IT e RU
│       ├── imageProcessor.ts         # Motor de canvas, chroma key, SVG e conversões
│       ├── historyDb.ts              # Persistência local via IndexedDB
│       ├── firebaseAuth.ts           # Integração Google Drive OAuth
│       └── linuxScript.ts            # Gerador de script Ubuntu/Debian
```

<p><br></p>

<h1>Segurança e privacidade</h1>

- Senhas **FTP / FTPS / SFTP** ficam apenas em memória na sessão atual e nunca são salvas no navegador ou em disco.
- O backend bloqueia conexões remotas para IPs privados, loopback e endereços locais (proteção SSRF).
- Tokens OAuth do Google Drive permanecem apenas em memória (nunca gravados em `localStorage` ou `sessionStorage`).
- Histórico e configurações ficam armazenados localmente no navegador (`IndexedDB` e `localStorage`).
