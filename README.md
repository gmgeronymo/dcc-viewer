# Visualizador DCC

Visualizador estático de Certificados de Calibração Digitais (DCC) para GitHub Pages.
O usuário seleciona um arquivo XML DCC e o certificado é renderizado em HTML no próprio
navegador, usando o template XSLT human-readable do DCC Tools.

Não há backend: o XML não sai do computador do usuário. Por isso não há autenticação,
API, validação XSD nem anexação em PDF.

## Site

<https://gmgeronymo.github.io/dcc-viewer/>

## Funcionamento

- `index.html`, `css/styles.css` e `js/app.js` implementam a interface de upload e o
  visualizador.
- `static/examples/xslt/hr_template.xsl` é o template XSLT 1.0 copiado do projeto
  [DCC Tools](https://github.com/gmgeronymo/dcc_tools)
  (`flask/app/static/examples/xslt/hr_template.xsl`), mantido sem alterações.
- A transformação é feita pela biblioteca [XSLTjs](https://github.com/Xcential-Corporation/XSLTjs)
  (bundle em `js/vendor/dcc-xslt.js`), porque o Chrome 158 removeu o `XSLTProcessor` nativo.
  O resultado é exibido em um `iframe` isolado para preservar o CSS de impressão e o layout do
  certificado.
- Os logos (`logo_inmetro.png`, `logo_mra.png`) ficam no mesmo caminho relativo usado pelo
  template original (`static/examples/xslt/`).
- `examples/CC_DIMCI_0496_2025.XML` é um certificado de exemplo para teste.

## Atualizar o template XSLT

Ao atualizar o XSLT no repositório DCC Tools, copie os arquivos para este projeto:

```bash
cp ../sgd-docker/dcc_tools/flask/app/static/examples/xslt/hr_template.xsl \
   static/examples/xslt/hr_template.xsl
cp ../sgd-docker/dcc_tools/flask/app/static/examples/xslt/logo_*.png \
   static/examples/xslt/
```

## Desenvolvimento local

Como o template é carregado via `fetch`, sirva os arquivos por HTTP (não abra via `file://`):

```bash
python3 -m http.server 8000
# acesse http://localhost:8000/
```

## Publicação

O GitHub Pages está configurado para publicar diretamente a branch `main` (raiz do
repositório). Basta fazer `git push` para atualizar o site; não há workflow de build.

## Licença

GPL-3.0, conforme o arquivo `LICENSE`, herdada do DCC Tools.
