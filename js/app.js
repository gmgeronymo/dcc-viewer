(() => {
    'use strict';

    const XSLT_PATH = 'static/examples/xslt/hr_template.xsl';
    const SAMPLE_PATH = 'examples/CC_DIMCI_0496_2025.XML';
    const DCC_NS = 'https://ptb.de/dcc';

    const els = {
        uploadPanel: document.getElementById('uploadPanel'),
        viewerPanel: document.getElementById('viewerPanel'),
        dropZone: document.getElementById('dropZone'),
        fileInput: document.getElementById('fileInput'),
        sampleBtn: document.getElementById('sampleBtn'),
        errorBox: document.getElementById('errorBox'),
        fileName: document.getElementById('fileName'),
        fileMeta: document.getElementById('fileMeta'),
        printBtn: document.getElementById('printBtn'),
        changeBtn: document.getElementById('changeBtn'),
        frame: document.getElementById('viewerFrame'),
        loadingOverlay: document.getElementById('loadingOverlay'),
        loadingText: document.getElementById('loadingText'),
    };

    let stylesheetPromise = null;

    function clearError() {
        els.errorBox.hidden = true;
        els.errorBox.textContent = '';
    }

    function showError(message) {
        document.body.classList.remove('viewing');
        els.viewerPanel.hidden = true;
        els.uploadPanel.hidden = false;
        els.errorBox.textContent = message;
        els.errorBox.hidden = false;
        els.errorBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }

    function setLoading(visible, text) {
        if (text) {
            els.loadingText.textContent = text;
        }
        els.loadingOverlay.hidden = !visible;
    }

    function loadStylesheet() {
        if (!stylesheetPromise) {
            stylesheetPromise = fetch(XSLT_PATH)
                .then((response) => {
                    if (!response.ok) {
                        throw new Error(`falha ao carregar o template (${response.status})`);
                    }
                    return response.text();
                })
                .then((text) => {
                    if (!window.DccXslt) {
                        throw new Error('biblioteca de transformação XSLT não carregada');
                    }
                    return window.DccXslt.compileStylesheet(text);
                })
                .catch((error) => {
                    stylesheetPromise = null;
                    throw error;
                });
        }
        return stylesheetPromise;
    }

    function decodeXmlBuffer(buffer) {
        const bytes = new Uint8Array(buffer);

        if (bytes.length >= 3 && bytes[0] === 0xEF && bytes[1] === 0xBB && bytes[2] === 0xBF) {
            return new TextDecoder('utf-8').decode(bytes);
        }
        if (bytes.length >= 2 && bytes[0] === 0xFF && bytes[1] === 0xFE) {
            return new TextDecoder('utf-16le').decode(bytes);
        }
        if (bytes.length >= 2 && bytes[0] === 0xFE && bytes[1] === 0xFF) {
            return new TextDecoder('utf-16be').decode(bytes);
        }

        // Detecta a codificação declarada no prólogo XML (ex.: ISO-8859-1).
        let head = '';
        const limit = Math.min(bytes.length, 256);
        for (let i = 0; i < limit; i += 1) {
            head += String.fromCharCode(bytes[i]);
        }
        const match = /<\?xml[^>]*encoding\s*=\s*["']([^"']+)["']/i.exec(head);
        if (match) {
            try {
                return new TextDecoder(match[1]).decode(bytes);
            } catch (_error) {
                // Codificação desconhecida: tenta UTF-8.
            }
        }
        return new TextDecoder('utf-8').decode(bytes);
    }

    function parseDccXml(text) {
        const xmlDoc = new DOMParser().parseFromString(text, 'application/xml');
        const parserError = xmlDoc.getElementsByTagName('parsererror')[0];
        if (parserError) {
            const detail = parserError.textContent.trim().split('\n')[0];
            throw new Error(`XML inválido. ${detail}`);
        }
        const root = xmlDoc.documentElement;
        if (!root || root.localName !== 'digitalCalibrationCertificate') {
            throw new Error(
                'O arquivo não parece ser um XML DCC (elemento raiz esperado: dcc:digitalCalibrationCertificate).'
            );
        }
        return xmlDoc;
    }

    function extractIdentifier(xmlDoc) {
        const node = xmlDoc.getElementsByTagNameNS(DCC_NS, 'uniqueIdentifier')[0];
        return node ? node.textContent.trim() : '';
    }

    function injectViewerCss(html) {
        // A barra de ações interna do template é substituída pela barra do visualizador.
        const style = '<style>.no-print { display: none !important; }</style>';
        if (/<head[^>]*>/i.test(html)) {
            return html.replace(/<head[^>]*>/i, (match) => `${match}\n${style}`);
        }
        return style + html;
    }

    async function renderXmlText(xmlText, fileName) {
        clearError();

        let xmlDoc;
        try {
            xmlDoc = parseDccXml(xmlText);
        } catch (error) {
            showError(error.message);
            return;
        }

        setLoading(true, 'Gerando visualização...');
        // Deixa o navegador pintar o indicador antes da transformação síncrona.
        await new Promise((resolve) => setTimeout(resolve, 30));

        try {
            const stylesheet = await loadStylesheet();
            const html = window.DccXslt.transform(stylesheet, xmlText);

            const identifier = extractIdentifier(xmlDoc);
            els.fileName.textContent = fileName;
            els.fileMeta.textContent = identifier;
            els.fileMeta.hidden = !identifier;

            els.uploadPanel.hidden = true;
            els.viewerPanel.hidden = false;
            document.body.classList.add('viewing');
            els.frame.srcdoc = injectViewerCss(html);
        } catch (error) {
            showError(`Não foi possível gerar a visualização: ${error.message}`);
        } finally {
            setLoading(false);
        }
    }

    async function loadFile(file) {
        if (!file) {
            return;
        }
        if (!file.name.toLowerCase().endsWith('.xml')) {
            showError('Selecione um arquivo com extensão .xml.');
            return;
        }
        try {
            const buffer = await file.arrayBuffer();
            const text = decodeXmlBuffer(buffer);
            await renderXmlText(text, file.name);
        } catch (error) {
            showError(`Não foi possível ler o arquivo: ${error.message}`);
        }
    }

    async function loadSample() {
        clearError();
        try {
            const response = await fetch(SAMPLE_PATH);
            if (!response.ok) {
                throw new Error(`erro HTTP ${response.status}`);
            }
            const text = await response.text();
            await renderXmlText(text, 'CC_DIMCI_0496_2025.XML (exemplo)');
        } catch (error) {
            showError(`Não foi possível carregar o certificado de exemplo: ${error.message}`);
        }
    }

    function openFileDialog() {
        els.fileInput.click();
    }

    els.fileInput.addEventListener('change', () => {
        const file = els.fileInput.files[0];
        els.fileInput.value = '';
        loadFile(file);
    });

    els.dropZone.addEventListener('click', openFileDialog);
    els.dropZone.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            openFileDialog();
        }
    });

    ['dragenter', 'dragover'].forEach((eventName) => {
        els.dropZone.addEventListener(eventName, (event) => {
            event.preventDefault();
            els.dropZone.classList.add('dragover');
        });
    });

    ['dragleave', 'dragend'].forEach((eventName) => {
        els.dropZone.addEventListener(eventName, () => {
            els.dropZone.classList.remove('dragover');
        });
    });

    els.dropZone.addEventListener('drop', (event) => {
        event.preventDefault();
        els.dropZone.classList.remove('dragover');
        loadFile(event.dataTransfer.files[0]);
    });

    // Evita que o navegador abra o arquivo ao soltá-lo fora da área de upload.
    ['dragover', 'drop'].forEach((eventName) => {
        window.addEventListener(eventName, (event) => event.preventDefault());
    });

    els.sampleBtn.addEventListener('click', loadSample);
    els.changeBtn.addEventListener('click', openFileDialog);
    els.printBtn.addEventListener('click', () => {
        const frameWindow = els.frame.contentWindow;
        if (frameWindow) {
            frameWindow.focus();
            frameWindow.print();
        }
    });
})();
