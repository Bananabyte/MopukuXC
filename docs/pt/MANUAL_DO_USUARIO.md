<div align="center">
  <img src="../mopukuxc.svg" alt="MopukuXC" width="76" height="76" />
  <h1>Manual do Usuário — Mopuku<span>XC</span></h1>
  <p>Guia completo para uso, exportação em lote, automação Linux CLI e resolução de problemas.</p>
  <p>
    <a href="README.md">README (PT-BR)</a> · <a href="../../README.md">README (EN)</a> · <a href="../en/USERSMANUAL.md">User Manual (EN)</a>
  </p>
</div>

---

## 1. Visão geral da interface

O MopukuXC organiza o fluxo de trabalho em uma interface escura inspirada no NotepadLX:

1. **Barra de menus superior (`30px`)** — logotipo MopukuXC, menus de acesso rápido e seletor de idioma (ícone de globo no canto direito).
2. **Barra de ferramentas (`34px`)** — ações rápidas como adicionar imagens, processar lote, salvar em pasta/ZIP e limpar fila.
3. **Barra lateral de atividades (`44px`)** — alterna entre as visualizações principais:
   - **Lote** (edição e prévia)
   - **Histórico** (registros locais no IndexedDB)
   - **Destinos** (pasta local, ZIP, FTP/FTPS/SFTP e Google Drive)
   - **Linux CLI** (script Bash + `.desktop`)
4. **Painel lateral de ajustes (`248px`)** — controles de proporção, dimensões, enquadramento, fundo, transparência, formato, qualidade, sufixo e destino rápido.
5. **Área de abas e prévia (`Canvas`)** — visualização ao vivo da imagem selecionada com comparador **Antes / Depois** e estimativa de tamanho de saída.
6. **Filmstrip inferior (`88px`)** — fila de miniaturas carregadas com status de cada arquivo (`Pronto`, `Analisando`, `Processando`, `Salvo` ou `Erro`).
7. **Barra de status (`24px`)** — resumo compacto do estado atual do lote.

---

## 2. Como importar imagens

Você pode adicionar uma ou várias imagens de duas formas:

- **Arrastar e soltar** arquivos diretamente sobre a área de prévia ou sobre a fila.
- **Botão de abrir / adicionar arquivos** na barra de ferramentas.

Formatos aceitos na entrada: `WebP`, `JPEG`, `PNG`, `GIF`, `AVIF`, `HEIC`, `JXL` e `SVG`.

> Se a opção **Salvar automaticamente ao soltar** estiver ativada, os arquivos recém-adicionados são processados e enviados imediatamente para o destino selecionado.

---

## 3. Proporção, dimensões e pixels exatos

No painel lateral, escolha entre:

- **`Original`**: mantém a proporção original da imagem.
- **`1:1`**: quadrado.
- **Paisagem**: `16:9`, `4:3`, `5:4` ou `1.9:1`.
- **Retrato**: `9:16`, `3:4` ou `4:5`.
- **`Custom`**: permite escolher entre duas unidades:
  - **Proporção (`:`)**: define um ratio customizado (ex.: `21:9` ou `4:5`), combinado com o preset de largura/redimensionamento.
  - **Pixels (`px`)**: define **largura × altura exatas** em números inteiros de `1` a `8192`. Esse modo sobrepõe o preset de redimensionamento para garantir a resolução final exata.

Use o botão de **inverter orientação** ao lado dos campos para alternar rapidamente entre **Paisagem ↔ Retrato**.

### Presets de largura máxima (quando não está em `px` exatos)

- `Original`, `3840px` (4K), `1920px` (Full HD), `1280px` (HD), `1080px` ou largura customizada.

---

## 4. Modos de enquadramento e fundo

Quando a proporção de saída difere da original, escolha como preencher ou recortar a imagem:

- **Corte automático (`crop`)**: recorta a imagem preenchendo toda a área. Clique na **grade 3×3** para ajustar o ponto focal (ex.: manter o rosto no topo em fotos verticais).
- **Borda adaptativa (`mirror`)**: mantém a imagem inteira sem cortes e preenche as margens com espelhamento suave das bordas.
- **Desfoque ambiente (`blur`)**: usa a própria imagem desfocada como plano de fundo, com raio ajustável (`10` a `60`).
- **Gradiente IA (`ai-gradient`)**: gera um fundo em gradiente baseado na paleta da imagem e sugere o ponto focal automaticamente usando o modelo `gemini-helium`. Requer `GEMINI_API_KEY` configurada (opcional; os demais modos funcionam totalmente offline).
- **Cor sólida (`solid`)**: preenche as margens com a cor hexadecimal escolhida.

---

## 5. Formatos de saída, transparência e Chroma Key

O MopukuXC oferece uma grade `4×2` de formatos:

| Formato | Transparência | Observações |
| --- | --- | --- |
| `WebP` | Não nesta opção de fundo transparente* | Excelente compressão para web |
| `JPEG` | Não | Ideal para fotos sem transparência |
| `PNG` | Sim | Sem perdas; suporta fundo transparente e Chroma Key |
| `GIF` | Sim | Útil para ícones/gráficos simples |
| `AVIF` | Conforme suporte do navegador | Alta compressão moderna |
| `HEIC` | Depende de conversão local/servidor | Recomendado `libheif-examples` no Linux |
| `JXL` | Via CLI local | Requer `libjxl-tools` (gerado na aba **Linux CLI**) |
| `SVG` | Sim | Embute o PNG sem perdas processado com transparência dentro de `<svg viewBox="0 0 W H">` |

> **Importante sobre SVG:** a exportação `.svg` **não** vetoriza traços nem converte fotos em caminhos Bézier; ela encapsula a imagem RGBA processada com `viewBox` exato para fácil uso em editores, sites e bibliotecas de ícones.
>
> **Importante sobre JXL:** no ambiente do navegador/container pode não haver encoder nativo `libjxl`; utilize o script gerado na aba **Linux CLI** com `libjxl-tools` instalado no Ubuntu/Debian para exportar `.jxl` localmente.

### Transparência e Chroma Key (`PNG`, `GIF`, `SVG`)

1. Selecione **`PNG`**, **`GIF`** ou **`SVG`**.
2. Ative **Fundo transparente** para preservar ou criar margens transparentes.
3. (Opcional) Ative **Remover cor (Chroma Key)**, escolha a cor hexadecimal de fundo e ajuste o controle de **tolerância** (`0–100`) observando a prévia ao vivo.

---

## 6. Prévia e comparador Antes / Depois

Na área central (`Canvas`), você visualiza o resultado antes de exportar:

- Arraste a barra do comparador **Antes / Depois** para inspecionar recorte, nitidez, compressão e bordas transparentes.
- Confira o **tamanho estimado** de saída e as dimensões finais diretamente na interface.
- Alterne entre as imagens clicando nas miniaturas do **filmstrip** inferior.

---

## 7. Destinos de exportação

Configure os destinos no painel rápido ou na aba **Destinos**:

1. **Pasta local** (via *File System Access API* no Google Chrome / Chromium) — grava os arquivos processados diretamente na pasta escolhida do computador.
2. **Pacote ZIP** — compacta todo o lote em um único arquivo `.zip` para download.
3. **FTP / FTPS / SFTP** — envie para um servidor remoto informando protocolo, host, porta, usuário, senha e diretório remoto.
   - A senha fica **apenas em memória** durante a sessão e nunca é salva em disco ou no navegador.
   - Por segurança (proteção SSRF), o backend bloqueia endereços IP privados, loopback e redes locais.
4. **Google Drive** — autentique com sua conta Google, escolha uma pasta existente ou crie uma nova e envie os arquivos direto para a nuvem.
   - O token OAuth permanece **apenas em memória**.

Use o campo **Sufixo** para adicionar um identificador automático ao nome dos arquivos exportados.

---

## 8. Histórico local (IndexedDB)

A aba **Histórico** guarda localmente no navegador:

- Miniatura da imagem processada
- Nome original e nome final
- Dimensões originais e finais
- Tamanho antes e depois da compressão
- Formato, modo de enquadramento, destino e data/hora
- Status (`Salvo` ou `Erro`)

Você pode filtrar os registros por **formato** ou **destino** para revisar ou conferir o espaço economizado.

---

## 9. Automação com Linux CLI

A aba **Linux CLI** gera automaticamente, a partir das configurações atuais:

- Um **script Bash** usando `imagemagick` (e suporte a `libjxl-tools` / `libheif-examples`, quando aplicável), respeitando proporção, pixels exatos, modo de enquadramento, transparência, SVG e formato escolhido.
- Um arquivo **`.desktop`** para integração direta no menu ou na área de trabalho do Ubuntu/Debian.

Copie ou baixe o script, conceda permissão de execução (`chmod +x script.sh`) e execute-o em uma pasta com suas imagens.

---

## 10. Idiomas disponíveis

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

## 11. Instalação, atualização e diagnóstico (`.deb`)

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
  - O launcher usa um perfil isolado (`~/.config/mopukuxc/browser-profile`) para evitar que outra janela aberta do Chrome/Chromium encerre o servidor local antes da hora.
  - Consulte os logs de inicialização em:

```bash
cat /tmp/mopukuxc.log
```

- **Porta personalizada:** se a porta padrão `3470` estiver ocupada, execute com outra porta:

```bash
MOPUKUXC_PORT=3480 mopukuxc
```

- **Remover a aplicação:**

```bash
sudo apt remove mopukuxc
```

---

## 12. Acessibilidade e privacidade

- Use **`Escape`** para fechar o menu de idiomas.
- Áreas de soltar arquivos e miniaturas aceitam ativação via teclado (**`Enter`** ou **`Espaço`**).
- Preferências e histórico ficam exclusivamente no dispositivo local (`localStorage` e `IndexedDB`).
- Nenhuma senha de servidor remoto ou token OAuth é gravado permanentemente.
