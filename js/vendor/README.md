# Bibliotecas de terceiros

`dcc-xslt.js` é um bundle IIFE gerado com esbuild contendo:

- [xsltjs](https://www.npmjs.com/package/xsltjs) 1.0.1 — processador XSLT 1.0 em JavaScript puro (MIT)
- [@xmldom/xmldom](https://www.npmjs.com/package/@xmldom/xmldom) 0.9.12 (MIT)
- [xpath](https://www.npmjs.com/package/xpath) 0.0.36 (MIT)

As licenças estão em `licenses/`.

## Por que o bundle existe

O Chrome 158 removeu o suporte nativo a XSLT (`XSLTProcessor`). Para o visualizador
continuar funcionando em navegadores atuais, a transformação XSLT é feita pela
biblioteca XSLTjs, sem alterar o `hr_template.xsl`.

## Como regerar

```bash
mkdir -p /tmp/dcc-xslt-build && cd /tmp/dcc-xslt-build
npm init -y
npm install xsltjs@1.0.1 esbuild
cat > entry.js <<'EOF'
const { XSLT } = require('xsltjs');
window.DccXslt = {
    compileStylesheet(xsltText) {
        return XSLT.compile(xsltText, { transformURL: 'hr_template.xsl' });
    },
    transform(stylesheet, xmlText) {
        return XSLT.run(stylesheet, xmlText);
    },
};
EOF
cat > shim-fs.js <<'EOF'
module.exports = {
    promises: { readFile() { return Promise.reject(new Error('fs indisponível no navegador')); } },
    readFileSync() { throw new Error('fs indisponível no navegador'); },
};
EOF
cat > shim-path.js <<'EOF'
module.exports = {
    resolve(...parts) { return parts.join('/'); },
    dirname(p) {
        const i = String(p).lastIndexOf('/');
        return i >= 0 ? String(p).slice(0, i) || '/' : '.';
    },
};
EOF
npx esbuild entry.js --bundle --format=iife --minify \
    --outfile=/caminho/para/dcc-viewer/js/vendor/dcc-xslt.js \
    --alias:fs=./shim-fs.js --alias:path=./shim-path.js
```
