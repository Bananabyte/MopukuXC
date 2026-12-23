<div align="center">
  <img src="../../docs/logo-horizontal.svg" alt="MopukuXC" width="650" height="*" />

<p align="center">
  <img src="https://img.shields.io/badge/version-v1.1.0-f59e0b?style=flat-square" alt="Version v1.1.0">
  <img src="https://img.shields.io/badge/Platform-Linux-FCC624?style=flat-square&logo=linux&logoColor=black" alt="Linux">
  <img src="https://img.shields.io/badge/i18n-7%20idiomas-3b82f6?style=flat-square" alt="i18n">
  <img src="https://img.shields.io/badge/License-Apache_2.0-D22128?style=flat-square" alt="License Apache 2.0">
</p>

  <p><strong>Processador de imagens em lote para Ubuntu e Debian</strong> com interface escura compacta inspirada no NotepadLX, ajustes de cor e detalhe por imagem, enquadramento/zoom inteligente, suavização de bordas, transparência e exportação direta para pasta local, ZIP, FTP/FTPS/SFTP e <strong>Koofr (WebDAV)</strong>.</p>
  <p>
    <sub>
      <a href="../../README.md">[English]</a> · <strong>[Português (PT-BR)]</strong> · <a href="../en/USERSMANUAL.md">[User Manual (EN)]</a> · <a href="MANUAL_DO_USUARIO.md">[Manual do Usuário (PT-BR)]</a>
    </sub>
  </p>
</div>

<p align="center">
  <img src="../../docs/screenshot01.png" alt="MopukuXC screenshot" width="900">
</p>

<p><br></p>
<h1>Por quê Mopuku?</h1>
<p>
<b>Mopuku</b> é uma palavra de origem indígena (do tronco Tupi / Nheengatu) formada pelo prefixo causativo mo- ("fazer", "tornar") e o radical puku ("comprido", "longo", "extenso").<br>
Na prática, o termo assume dois sentidos principais dependendo do contexto linguístico:<br>
<ul>
  <li><b>Tupi Antigo / Construção conceitual:</b> Significa "alongar", "estender" ou "tornar comprido" (fazer algo ganhar extensão).</li>
  <li><b>Nheengatu (Língua Geral Amazônica):</b> Em registros históricos de vocabulário indígena, o verbo mopuku também é traduzido como "demorar" ou "prolongar" no tempo.</li>
</ul>
</p>

<p><br></p>
<h1>Recursos</h1>

- **Fila em lote com arrastar e soltar** — prévia ao vivo em Canvas com comparador **Antes / Depois**, estimativa de tamanho, indicador visual de imagem editada no *filmstrip* e painel lateral em acordeão recolhível (estado salvo localmente).
- **Proporções, pixels exatos e dimensionamento**:
  - `Original`, `1:1`
  - **Paisagem**: `16:9`, `4:3`, `5:4`, `1.9:1`
  - **Retrato**: `9:16`, `3:4`, `4:5`
  - **Custom**: proporção personalizada (`:`) **ou** tamanho exato em **Pixels (`px`)** (`×`, inteiros `1–8192`, sobrepondo o preset de largura máxima), com botão para inverter orientação (`Paisagem ↔ Retrato`).
  - **Presets de lado máximo** (quando em proporção): `Original`, `4K (3840px)`, `1920px`, `1280px`, `1080px` ou largura personalizada (`64–8192px`).
  - **Zoom por imagem (`100%–300%`)** dentro da moldura de saída com grade focal `3×3`, botão de redefinir e **Aplicar a todas**.
- **Enquadramento, fundo e suavização de bordas**:
  - Corte automático com ponto focal (grade `3×3`)
  - Borda adaptativa (espelhamento suave)
  - Desfoque ambiente ajustável (`10–60px`)
  - Gradiente IA (análise opcional de foco e paleta via Gemini)
  - Cor sólida (paleta rápida + seletor hexadecimal)
  - **Fade / suavização de bordas (`0%–50%`)**: esmaece suavemente as bordas expostas da imagem para o fundo em todos os modos sem corte (`mirror`, `blur`, `ai-gradient`, `solid`), com redefinição e **Aplicar a todas**.
- **Tratamento de imagem por arquivo** (não destrutivo, salvo individualmente na fila):
  - **Nitidez**: `0%` a `100%`
  - **Contraste**: `-100` a `+100`
  - **Brilho**: `-100` a `+100`
  - **Saturação**: `-100` a `+100`
  - **Temperatura de cor**: `-100` (frio) a `+100` (quente)
  - Duplo clique no rótulo para zerar o controle individual, botão **Redefinir** e **Aplicar a todas** as imagens do lote.
- **Formatos suportados** (importação e exportação): `WebP`, `JPEG`, `PNG`, `GIF`, `AVIF`, `HEIC`, `JXL` e `SVG`.
  - **Controle de qualidade (`15%–100%`)** para formatos sem transparência (`WebP`, `JPEG`, `AVIF`, `HEIC`, `JXL`).
  - **Transparência e Chroma Key** para `PNG`, `GIF` e `SVG` (remoção de cor de fundo com seletor hexadecimal e tolerância `1%–65%`).
  - *Nota sobre SVG:* o arquivo `.svg` gerado embute a imagem PNG processada sem perdas com transparência e `viewBox` exato (sem vetorização de traços).
  - *Nota sobre JXL:* requer `libjxl-tools` no sistema (suportado via script na aba **Linux CLI**).
- **Destinos de exportação**:
  - **Pasta local** direta (via *File System Access API* em Chromium/Chrome) ou pacote **ZIP**
  - Servidor remoto **SFTP / FTP / FTPS** (bloqueia endereços privados, loopback e locais)
  - **Koofr (WebDAV)** — envio direto e gerenciamento na nuvem usando o endpoint oficial `https://app.koofr.net/dav/Koofr` e **Senha de aplicativo** (sem burocracia de OAuth):
    - Guia integrado de 1 minuto (`app.koofr.net → Preferências → Senha → Senhas de aplicativos`)
    - Botão de testar e conectar, pasta configurável (padrão `/Fotos`)
    - **Galeria integrada** com miniaturas em cache local (`~/.cache/mopukuxc/koofr`) e exclusão com confirmação inline
    - Atalho rápido na gaveta lateral e filtro de destino no **Histórico**
- **Histórico local (IndexedDB)** — miniaturas, dimensões, filtros por formato/destino (incluindo **Koofr**) e economia total salva no navegador.
- **Script Linux CLI** — gera automaticamente um script Bash (`imagemagick`) e um atalho `.desktop` prontos para Ubuntu/Debian com suas configurações atuais de dimensão, enquadramento, ajustes, formato e destino.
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

> O launcher `/usr/bin/mopukuxc` detecta o `node` no `PATH`, `/usr/local/bin/node` ou `nvm` e abre a janela com um perfil isolado (`~/.config/mopukuxc/browser-profile`) com permissões privadas (`0700` / `umask 077`), mantendo o servidor local ativo enquanto a janela estiver aberta. Logs de inicialização ficam em `~/.config/mopukuxc/mopukuxc.log`.

<h2>Gerar uma nova Release `.deb` pelo GitHub Actions</h2>

1. Acesse a aba **Actions** no repositório e selecione **Build Ubuntu/Debian .deb**.
2. Clique em **Run workflow**.
3. Informe a versão (ex.: `1.1.0`) e mantenha `publish_release` marcado.
4. Ao finalizar, o pacote `.deb` (já incluindo a dependência de runtime `webdav` e correções de versão para o Koofr) estará anexado na nova **Release** (`v1.1.0`) e também como *Artifact*.

Para atualizar uma instalação existente:

```bash
sudo apt install --reinstall ./mopukuxc_1.1.0_amd64.deb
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
├── server.ts                         # Backend Express (ImageMagick, FTP/SFTP, Koofr WebDAV, análise IA)
├── src/
│   ├── App.tsx                       # Shell principal, barra de menus, toolbar, filmstrip e status bar
│   ├── types.ts                      # Tipos compartilhados
│   ├── components/
│   │   ├── InspectorSidebar.tsx      # Painel recolhível de lote, zoom, fade e ajustes por imagem
│   │   ├── RemoteDrawer.tsx          # Painel rápido de pasta local, FTP/SFTP e Koofr
│   │   ├── KoofrCard.tsx             # Guia de 1 minuto, teste/conexão e galeria em cache do Koofr
│   │   ├── PreviewCanvas.tsx         # Prévia ao vivo e comparador antes/depois
│   │   ├── HistoryView.tsx           # Histórico local com filtros
│   │   ├── DestinationsView.tsx      # Configuração completa de destinos
│   │   ├── LinuxCliView.tsx          # Gerador de script Bash e .desktop
│   │   └── MopukuLogo.tsx            # Logotipo SVG inline
│   └── lib/
│       ├── i18n.ts                   # Dicionários para PT, EN, DE, ES, FR, IT e RU
│       ├── imageProcessor.ts         # Motor de canvas, ajustes, edge fade, chroma key e SVG
│       ├── historyDb.ts              # Persistência local via IndexedDB
│       └── linuxScript.ts            # Gerador de script Ubuntu/Debian (com sanitização segura)
```

<p><br></p>

<h1>Segurança e privacidade</h1>

- **Credenciais apenas em memória** — senhas **FTP / FTPS / SFTP** e **Senhas de aplicativo do Koofr** ficam somente na memória da sessão atual e nunca são gravadas no `localStorage`, `sessionStorage`, disco ou logs. Apenas dados não sensíveis (host/usuário/pasta ou e-mail/pasta do Koofr) são salvos localmente.
- **Endpoint oficial do Koofr fixado** — o backend se conecta exclusivamente a `https://app.koofr.net/dav/Koofr`, evitando envio de credenciais para hosts arbitrários.
- **Cache local privado de miniaturas** — prévias do Koofr são armazenadas em `~/.cache/mopukuxc/koofr` com nomes em hash SHA-256, verificação de caminho seguro e permissões restritas (`0700` pasta / `0600` arquivos).
- **Proteção SSRF e mesma origem** — conexões remotas FTP/SFTP bloqueiam IPs privados, loopback e redes locais; rotas `/api/*` rejeitam requisições de outros sites; cabeçalhos endurecidos (`X-Content-Type-Options`, `Referrer-Policy`, `Cross-Origin-Resource-Policy`) e `x-powered-by` desabilitado.
- **Validação rigorosa de entradas** — rotas de codificação/decodificação verificam assinatura de arquivos PNG, bloqueiam payloads perigosos, limitam o tamanho da análise de IA e sanitizam todos os parâmetros do script Linux CLI.
- **Histórico e preferências locais** — ficam exclusivamente no navegador (`IndexedDB` e `localStorage`). No `.deb` para Linux, configuração, perfil do navegador e logs ficam em `~/.config/mopukuxc` com `umask 077` / `0700`.
