<div align="center">
  <img src="../mopukuxc.svg" alt="MopukuXC" width="76" height="76" />
  <h1>Manual do Usuário — Mopuku<span>XC</span></h1>
  <p>Guia completo para tratamento de imagem, dimensionamento, exportação em lote, Koofr (WebDAV), automação Linux CLI e resolução de problemas.</p>
  <p>
    <a href="README.md">README (PT-BR)</a> · <a href="../../README.md">README (EN)</a> · <a href="../en/USERSMANUAL.md">User Manual (EN)</a>
  </p>
</div>

---

## 1. Visão geral da interface

O MopukuXC organiza o fluxo de trabalho em uma interface escura inspirada no NotepadLX:

1. **Barra de menus superior (`30px`)** — logotipo MopukuXC, menus de acesso rápido e seletor de idioma (ícone de globo no canto direito).
2. **Barra de ferramentas (`34px`)** — ações rápidas como adicionar imagens, alternar proporções rápidas, comparar Antes/Depois, analisar foco com IA, mostrar/ocultar *filmstrip*, recolher painel lateral e exportar lote.
3. **Barra lateral de atividades (`44px`)** — alterna entre as visualizações principais:
   - **Lote** (edição e prévia ao vivo)
   - **Histórico** (registros locais no IndexedDB)
   - **Destinos** (pasta local, ZIP, FTP/FTPS/SFTP e **Koofr WebDAV**)
   - **Linux CLI** (script Bash + `.desktop`)
4. **Painel lateral de ajustes (`248px`, acordeão recolhível)** — seções expansíveis cujo estado é salvo localmente (`mopukuxc_accordion_v1`): **Proporção**, **Enquadramento e fundo**, **Tratamento de imagem**, **Formato, qualidade e tamanho** e **Destino ativo**.
5. **Área de abas e prévia (`Canvas`)** — visualização ao vivo da imagem selecionada com comparador **Antes / Depois** e estimativa de tamanho de saída.
6. **Filmstrip inferior (`88px`)** — fila de miniaturas carregadas com status (`Pronta`, `Analisando`, `Processando`, `Salva` ou `Erro`) e ponto indicador azul quando a imagem possui ajustes ou enquadramento personalizados.
7. **Barra de status (`24px`)** — resumo compacto do formato, dimensões originais → finais, tamanho estimado, proporção, modo de ajuste, destino e qualidade/transparência.

---

## 2. Como importar imagens

Você pode adicionar uma ou várias imagens de duas formas:

- **Arrastar e soltar** arquivos diretamente sobre a área de prévia ou sobre a fila.
- **Botão de abrir / adicionar arquivos** na barra de ferramentas ou o botão `+` na barra de abas.

Formatos aceitos na entrada: `WebP`, `JPEG`, `PNG`, `GIF`, `AVIF`, `HEIC`, `JXL` e `SVG`.

> Se a opção **Salvar automaticamente ao soltar** estiver ativada (disponível para pasta local, FTP/FTPS/SFTP e Koofr), os arquivos recém-adicionados são processados e enviados imediatamente para o destino selecionado.

---

## 3. Proporção, pixels exatos, dimensionamento e zoom

Na seção **Proporção** do painel lateral, escolha entre:

- **`Original`**: mantém a proporção original da imagem.
- **`1:1`**: formato quadrado.
- **Paisagem**: `16:9`, `4:3`, `5:4` ou `1.9:1`.
- **Retrato**: `9:16`, `3:4` ou `4:5`.
- **`Custom`**: permite alternar entre duas unidades:
  - **Proporção (`:`)**: define um ratio customizado (ex.: `21:9` ou `4:5`), combinado com o preset de lado máximo.
  - **Pixels (`px`)**: define **largura × altura exatas** em números inteiros de `1` a `8192`. Esse modo sobrepõe o preset de redimensionamento para garantir a resolução final exata.

Use o botão de **Inverter orientação** (`Paisagem ↔ Retrato`) para alternar rapidamente entre proporções horizontais e verticais.

### Presets de lado máximo (quando não está em `px` exatos)

- `Original`, `4K (3840px)`, `1920px`, `1280px`, `1080px` ou largura customizada (`64–8192px`).

### Zoom e posicionamento por imagem

- **Zoom (`100%–300%`)**: amplia a imagem dentro da moldura final (configurado individualmente por arquivo).
- Quando o zoom está acima de `100%`, a **grade focal `3×3`** aparece automaticamente para posicionar o recorte desejado.
- Dê **duplo clique** no rótulo do controle de zoom para voltar a `100%`, clique em **Redefinir** para zerar zoom e foco, ou em **Aplicar a todas** para replicar na fila inteira.

---

## 4. Enquadramento, fundo e suavização de bordas (Edge Fade)

Na seção **Enquadramento e fundo**, quando a proporção de saída difere da original, escolha:

- **Corte automático (`crop`)**: recorta a imagem preenchendo toda a área. Use a **grade `3×3`** para definir o ponto focal (ex.: manter rostos no topo em fotos verticais).
- **Borda adaptativa (`mirror`)**: mantém a imagem inteira sem cortes e preenche as margens com espelhamento suave das bordas.
- **Desfoque ambiente (`blur`)**: usa a própria imagem desfocada como plano de fundo, com raio ajustável (`10px` a `60px`).
- **Gradiente IA (`ai-gradient`)**: gera um fundo em gradiente baseado na paleta da imagem e sugere o ponto focal automaticamente usando Gemini (opcional; requer `GEMINI_API_KEY`). Os demais modos funcionam totalmente offline.
- **Cor sólida (`solid`)**: preenche as margens com uma paleta rápida ou qualquer cor hexadecimal escolhida.

### Suavização de bordas (Edge Fade)

Disponível em todos os modos **sem corte** (`mirror`, `blur`, `ai-gradient` e `solid`):

- Ajuste de **`0%` a `50%`** para esmaecer suavemente as bordas expostas da imagem contra o fundo escolhido.
- Configurável por imagem, com duplo clique no rótulo para zerar, botão **Redefinir** e **Aplicar a todas**.

---

## 5. Tratamento de imagem por arquivo

A seção **Tratamento de imagem** permite ajustar cada arquivo da fila de forma não destrutiva, com prévia em tempo real:

| Ajuste | Faixa | Efeito |
| --- | --- | --- |
| **Nitidez** | `0%` a `100%` | Realça detalhes e contornos finos |
| **Contraste** | `-100` a `+100` | Aumenta ou suaviza a diferença entre claros e escuros |
| **Brilho** | `-100` a `+100` | Clareia ou escurece a exposição geral |
| **Saturação** | `-100` a `+100` | Intensifica ou reduz a vivacidade das cores (até tons de cinza) |
| **Temperatura de cor** | `-100` a `+100` | Ajusta entre tons **frios** (azulado) e **quentes** (amarelado) |

- **Duplo clique** no rótulo de qualquer controle zera apenas aquele ajuste.
- O botão **Redefinir** volta todos os ajustes da imagem selecionada para o padrão.
- O botão **Aplicar a todas** copia o conjunto atual de ajustes para todas as imagens do lote.
- Arquivos com ajustes ou enquadramento personalizados exibem um **indicador azul** no *filmstrip*.

---

## 6. Formatos de saída, qualidade, transparência e Chroma Key

O MopukuXC oferece uma grade `4×2` de formatos:

| Formato | Transparência | Observações |
| --- | --- | --- |
| `WebP` | — | Excelente compressão para web (controle de qualidade `15%–100%`) |
| `JPEG` | Não | Ideal para fotos (controle de qualidade `15%–100%`) |
| `PNG` | Sim | Sem perdas; suporta fundo transparente e Chroma Key |
| `GIF` | Sim | Útil para ícones/gráficos simples |
| `AVIF` | — | Alta compressão moderna (conforme suporte do navegador) |
| `HEIC` | — | Depende de conversão local/servidor (`libheif-examples` no Linux) |
| `JXL` | — | Requer `libjxl-tools` (gerado na aba **Linux CLI**) |
| `SVG` | Sim | Embute o PNG sem perdas processado com transparência dentro de `<svg viewBox="0 0 W H">` |

> **Importante sobre SVG:** a exportação `.svg` **não** vetoriza traços nem converte fotos em caminhos Bézier; ela encapsula a imagem RGBA processada com `viewBox` exato para fácil uso em editores, sites e bibliotecas de ícones.
>
> **Importante sobre JXL:** no ambiente do navegador/container pode não haver encoder nativo `libjxl`; utilize o script gerado na aba **Linux CLI** com `libjxl-tools` instalado no Ubuntu/Debian para exportar `.jxl` localmente.

### Transparência e Chroma Key (`PNG`, `GIF`, `SVG`)

1. Selecione **`PNG`**, **`GIF`** ou **`SVG`**.
2. Ative **Fundo transparente** para preservar ou criar margens transparentes.
3. *(Opcional)* Ative **Remover cor (Chroma Key)**, escolha a cor hexadecimal de fundo e ajuste o controle de **tolerância** (`1%–65%`) observando a prévia ao vivo.

---

## 7. Prévia e comparador Antes / Depois

Na área central (`Canvas`), você visualiza o resultado antes de exportar:

- Arraste a barra do comparador **Antes / Depois** para inspecionar recorte, zoom, *edge fade*, nitidez, cor, compressão e bordas transparentes.
- Confira o **tamanho estimado** de saída e as dimensões finais na barra de status.
- Alterne entre as imagens clicando nas miniaturas do **filmstrip** inferior.

---

## 8. Destinos de exportação

Configure os destinos na gaveta lateral rápida ou na aba **Destinos**:

1. **Pasta local** (via *File System Access API* no Google Chrome / Chromium) — grava os arquivos processados diretamente na pasta escolhida do computador.
2. **Pacote ZIP** — compacta todo o lote em um único arquivo `.zip` para download.
3. **FTP / FTPS / SFTP** — envie para um servidor remoto informando protocolo, host, porta, usuário, senha e diretório remoto.
   - A senha fica **apenas em memória** durante a sessão e nunca é salva em disco ou no navegador.
   - O backend bloqueia endereços IP privados, loopback e redes locais (proteção SSRF).
4. **Koofr (WebDAV)** — envie imagens direto para sua nuvem Koofr usando o endpoint oficial **`https://app.koofr.net/dav/Koofr`**, sem necessidade de configurar OAuth:
   - **Passo a passo (1 minuto):**
     1. Acesse [app.koofr.net](https://app.koofr.net) e clique no ícone do seu perfil (canto superior direito) → **Preferences (Preferências)**.
     2. No menu lateral esquerdo, clique em **Password (Senha)**.
     3. Role até **App passwords (Senhas de aplicativos)**, dê um nome (ex.: `MopukuXC`) e clique em **Generate**.
     4. Cole seu e-mail de login do Koofr e a senha de aplicativo gerada no MopukuXC (sua senha principal da conta não funciona no WebDAV).
   - **Pasta de destino:** padrão `/Fotos` (criada automaticamente se não existir).
   - **Testar e conectar:** valida as credenciais antes de exportar.
   - **Galeria integrada:** carregue as imagens da pasta remota com miniaturas em cache local (`~/.cache/mopukuxc/koofr`) e exclua arquivos com confirmação inline (sem janelas popup do navegador).
   - **Segurança:** apenas e-mail e pasta ficam salvos no navegador; a senha de aplicativo permanece **exclusivamente na memória da sessão atual**.

Use o campo **Sufixo** na seção **Formato** para adicionar um identificador automático ao nome dos arquivos exportados.

---

## 9. Histórico local (IndexedDB)

A aba **Histórico** guarda localmente no navegador:

- Miniatura da imagem processada
- Nome original e nome final
- Dimensões originais e finais
- Tamanho antes e depois da compressão
- Formato, modo de enquadramento, destino e data/hora
- Status (`Salvo` ou `Erro`)

Você pode filtrar os registros por **formato** ou **destino** (incluindo **`Koofr`**, **`Pasta local`**, **`ZIP`** e **`FTP/SFTP`**) para revisar ou conferir o espaço economizado.

---

## 10. Automação com Linux CLI

A aba **Linux CLI** gera automaticamente, a partir das configurações atuais:

- Um **script Bash** usando `imagemagick` (e suporte a `libjxl-tools` / `libheif-examples`, quando aplicável), refletindo proporção, pixels exatos, modo de enquadramento, ajustes da imagem ativa, transparência, SVG e formato escolhido, com sanitização segura de parâmetros.
- Um arquivo **`.desktop`** para integração direta no menu ou na área de trabalho do Ubuntu/Debian.

Copie ou baixe o script, conceda permissão de execução (`chmod +x script.sh`) e execute-o em uma pasta com suas imagens.

---

## 11. Idiomas disponíveis

Clique no ícone de **globo** no canto superior direito para alternar entre **7 idiomas**:

- Português (`PT`)
- English (`EN`)
- Deutsch (`DE`)
- Español (`ES`)
- Français (`FR`)
- Italiano (`IT`)
- Русский (`RU`)

A preferência é salva automaticamente no navegador (`mopukuxc_lang_v1`).

---

## 12. Instalação, atualização e diagnóstico (`.deb`)

### Instalar ou atualizar

```bash
# Instalar pela primeira vez
sudo apt update
sudo apt install ./mopukuxc_*_amd64.deb

# Reinstalar / atualizar
sudo apt install --reinstall ./mopukuxc_<versao>_amd64.deb

# Dependências recomendadas
sudo apt install -y imagemagick curl nodejs libheif-examples libjxl-tools chromium
```

### Ativar IA opcional no desktop (`.deb`)

Crie o arquivo `~/.config/mopukuxc/.env`:

```env
GEMINI_API_KEY="sua_chave_aqui"
```

### Resolução de problemas

- **Erro `ERR_CONNECTION_REFUSED` ou janela não carrega:**
  - Verifique se o `node` está instalado (`node -v`). O launcher procura em `PATH`, `/usr/local/bin/node` e `nvm`.
  - O launcher usa um perfil isolado (`~/.config/mopukuxc/browser-profile`) com permissões `0700` para evitar que outra janela aberta do Chrome/Chromium encerre o servidor local antes da hora.
  - Consulte os logs de inicialização em:

```bash
cat ~/.config/mopukuxc/mopukuxc.log
```

- **Falha ao conectar no Koofr:**
  - Confirme que você usou uma **Senha de aplicativo** gerada em `app.koofr.net → Preferences → Password → App passwords` (a senha principal não funciona no WebDAV).
  - O app usa automaticamente o endereço oficial `https://app.koofr.net/dav/Koofr`.
- **Porta personalizada:** se a porta padrão `3470` estiver ocupada, execute com outra porta:

```bash
MOPUKUXC_PORT=3480 mopukuxc
```

- **Remover a aplicação:**

```bash
sudo apt remove mopukuxc
```

---

## 13. Acessibilidade, segurança e privacidade

- Use **`Escape`** para fechar o menu de idiomas.
- Áreas de soltar arquivos e miniaturas aceitam ativação via teclado (**`Enter`** ou **`Espaço`**).
- Preferências e histórico ficam exclusivamente no dispositivo local (`localStorage` e `IndexedDB`).
- Senhas FTP/FTPS/SFTP e senhas de aplicativo do Koofr ficam apenas em memória e nunca são gravadas em disco ou no navegador.
- O cache de miniaturas do Koofr em `~/.cache/mopukuxc/koofr` usa nomes embaralhados (SHA-256) e permissões privadas (`0700` pasta / `0600` arquivos).
- O servidor local bloqueia chamadas vindas de outros sites e endereços internos para FTP/SFTP, além de validar arquivos de imagem enviados.
