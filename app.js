// Sistema de Busca Inteligente de Arquivos
// Aplicação completa para busca local de arquivos de texto

class FileSearchSystem {
    constructor() {
        this.files = [];
        this.selectedFiles = new Set();
        this.searchResults = [];
        this.currentSearchTerm = '';
        this.searchOptions = {
            caseSensitive: false,
            exactWord: false,
            searchInWords: true,
            useRegex: false,
            searchScope: 'all'
        };
        this.history = [];
        this.settings = {
            resultsPerPage: 100,
            batchSize: 20,
            autoSearch: true,
            exportFormat: 'txt'
        };
        
        this.init();
    }
    
    init() {
        this.loadSettings();
        this.loadHistory();
        this.setupEventListeners();
        this.updateUI();
    }
    
    setupEventListeners() {
        // Menu navigation
        document.querySelectorAll('.menu-item').forEach(item => {
            item.addEventListener('click', (e) => {
                e.preventDefault();
                this.switchPanel(item.dataset.panel);
            });
        });
        
        // Theme toggle
        document.querySelector('.theme-toggle').addEventListener('click', () => {
            this.toggleTheme();
        });
        
        // File import
        document.getElementById('select-files-btn').addEventListener('click', () => {
            this.selectFiles();
        });
        
        document.getElementById('select-folder-btn').addEventListener('click', () => {
            this.selectFolder();
        });
        
        document.getElementById('clear-all-btn').addEventListener('click', () => {
            this.clearAllFiles();
        });
        
        // Drop zone
        const dropZone = document.getElementById('drop-zone');
        dropZone.addEventListener('click', () => {
            this.selectFiles();
        });
        
        dropZone.addEventListener('dragover', (e) => {
            e.preventDefault();
            dropZone.classList.add('drag-over');
        });
        
        dropZone.addEventListener('dragleave', () => {
            dropZone.classList.remove('drag-over');
        });
        
        dropZone.addEventListener('drop', (e) => {
            e.preventDefault();
            dropZone.classList.remove('drag-over');
            this.handleFileDrop(e.dataTransfer.files);
        });
        
        // Search
        document.getElementById('search-btn').addEventListener('click', () => {
            this.performSearch();
        });
        
        document.getElementById('clear-search-btn').addEventListener('click', () => {
            this.clearSearch();
        });
        
        document.getElementById('search-input').addEventListener('keyup', (e) => {
            if (e.key === 'Enter') {
                this.performSearch();
            } else if (this.settings.autoSearch) {
                clearTimeout(this.searchTimeout);
                this.searchTimeout = setTimeout(() => {
                    this.performSearch();
                }, 300);
            }
        });
        
        // Search options
        document.getElementById('case-sensitive').addEventListener('change', (e) => {
            this.searchOptions.caseSensitive = e.target.checked;
        });
        
        document.getElementById('exact-word').addEventListener('change', (e) => {
            this.searchOptions.exactWord = e.target.checked;
        });
        
        document.getElementById('search-in-words').addEventListener('change', (e) => {
            this.searchOptions.searchInWords = e.target.checked;
        });
        
        document.getElementById('use-regex').addEventListener('change', (e) => {
            this.searchOptions.useRegex = e.target.checked;
        });
        
        document.querySelectorAll('input[name="search-scope"]').forEach(radio => {
            radio.addEventListener('change', (e) => {
                this.searchOptions.searchScope = e.target.value;
            });
        });
        
        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            // Ctrl+F to focus search
            if (e.ctrlKey && e.key === 'f') {
                e.preventDefault();
                document.getElementById('search-input').focus();
            }
            
            // Escape to close viewer
            if (e.key === 'Escape') {
                this.closeFileViewer();
            }
        });
    }
    
    switchPanel(panelId) {
        // Update menu
        document.querySelectorAll('.menu-item').forEach(item => {
            item.classList.remove('active');
        });
        
        document.querySelector(`[data-panel="${panelId}"]`).classList.add('active');
        
        // Show panel
        document.querySelectorAll('.panel').forEach(panel => {
            panel.classList.remove('active');
        });
        
        document.getElementById(`${panelId}-panel`).classList.add('active');
    }
    
    toggleTheme() {
        const body = document.body;
        const themeToggle = document.querySelector('.theme-toggle');
        const icon = themeToggle.querySelector('i');
        const text = themeToggle.querySelector('span');
        
        if (body.classList.contains('dark-theme')) {
            body.classList.remove('dark-theme');
            body.classList.add('light-theme');
            icon.className = 'fas fa-sun';
            text.textContent = 'Tema Claro';
        } else {
            body.classList.remove('light-theme');
            body.classList.add('dark-theme');
            icon.className = 'fas fa-moon';
            text.textContent = 'Tema Escuro';
        }
        
        this.saveSettings();
    }
    
    async selectFiles() {
        try {
            const fileHandles = await window.showOpenFilePicker({
                multiple: true,
                types: [{
                    description: 'Arquivos de texto',
                    accept: {
                        'text/*': ['.txt', '.csv', '.log', '.json', '.xml', '.html', '.htm', '.md', '.sql', '.ini', '.cfg', '.conf', '.yaml', '.yml']
                    }
                }]
            });
            
            await this.processFileHandles(fileHandles);
        } catch (error) {
            if (error.name !== 'AbortError') {
                console.error('Erro ao selecionar arquivos:', error);
                this.showMessage('Erro ao selecionar arquivos', 'error');
            }
        }
    }
    
    async selectFolder() {
        try {
            const directoryHandle = await window.showDirectoryPicker();
            await this.processDirectory(directoryHandle);
        } catch (error) {
            if (error.name !== 'AbortError') {
                console.error('Erro ao selecionar pasta:', error);
                this.showMessage('Erro ao selecionar pasta', 'error');
            }
        }
    }
    
    async processDirectory(directoryHandle, path = '') {
        const files = [];
        
        for await (const entry of directoryHandle.values()) {
            if (entry.kind === 'file') {
                const fileExtension = entry.name.split('.').pop().toLowerCase();
                const supportedExtensions = ['txt', 'csv', 'log', 'json', 'xml', 'html', 'htm', 'md', 'sql', 'ini', 'cfg', 'conf', 'yaml', 'yml'];
                
                if (supportedExtensions.includes(fileExtension)) {
                    files.push({
                        handle: entry,
                        path: path ? `${path}/${entry.name}` : entry.name
                    });
                }
            } else if (entry.kind === 'directory') {
                await this.processDirectory(entry, path ? `${path}/${entry.name}` : entry.name);
            }
        }
        
        if (files.length > 0) {
            await this.processFileHandles(files.map(f => f.handle), files.map(f => f.path));
        }
    }
    
    async processFileHandles(fileHandles, paths = []) {
        this.showLoading('Processando arquivos...');
        
        const totalFiles = fileHandles.length;
        let processedFiles = 0;
        
        // Update progress
        const updateProgress = () => {
            const progress = (processedFiles / totalFiles) * 100;
            document.getElementById('progress-fill').style.width = `${progress}%`;
            document.getElementById('processed-count').textContent = `${processedFiles}/${totalFiles}`;
        };
        
        // Process files in batches
        const batchSize = this.settings.batchSize;
        
        for (let i = 0; i < totalFiles; i += batchSize) {
            const batch = fileHandles.slice(i, i + batchSize);
            const batchPaths = paths.slice(i, i + batchSize);
            
            await Promise.all(batch.map(async (fileHandle, index) => {
                try {
                    const file = await fileHandle.getFile();
                    const filePath = batchPaths[index] || file.name;
                    
                    await this.addFile(file, filePath);
                    processedFiles++;
                    updateProgress();
                } catch (error) {
                    console.error('Erro ao processar arquivo:', error);
                    processedFiles++;
                    updateProgress();
                }
            }));
            
            // Update UI after each batch
            this.updateUI();
            
            // Small delay to keep UI responsive
            await new Promise(resolve => setTimeout(resolve, 10));
        }
        
        this.hideLoading();
        this.showMessage(`${totalFiles} arquivos importados com sucesso!`, 'success');
    }
    
    async addFile(file, filePath = '') {
        try {
            const content = await file.text();
            const fileData = {
                id: Date.now() + Math.random(),
                name: file.name,
                path: filePath,
                size: file.size,
                type: file.type,
                content: content,
                lines: content.split('\n'),
                lastModified: file.lastModified,
                results: 0,
                selected: false
            };
            
            this.files.push(fileData);
            this.updateFileStats();
            return fileData;
        } catch (error) {
            console.error('Erro ao ler arquivo:', error);
            throw error;
        }
    }
    
    handleFileDrop(files) {
        const fileArray = Array.from(files);
        const supportedFiles = fileArray.filter(file => {
            const extension = file.name.split('.').pop().toLowerCase();
            const supportedExtensions = ['txt', 'csv', 'log', 'json', 'xml', 'html', 'htm', 'md', 'sql', 'ini', 'cfg', 'conf', 'yaml', 'yml'];
            return supportedExtensions.includes(extension);
        });
        
        if (supportedFiles.length > 0) {
            this.processDroppedFiles(supportedFiles);
        } else {
            this.showMessage('Nenhum arquivo suportado encontrado', 'warning');
        }
    }
    
    async processDroppedFiles(files) {
        this.showLoading('Processando arquivos...');
        
        const totalFiles = files.length;
        let processedFiles = 0;
        
        // Update progress
        const updateProgress = () => {
            const progress = (processedFiles / totalFiles) * 100;
            document.getElementById('progress-fill').style.width = `${progress}%`;
            document.getElementById('processed-count').textContent = `${processedFiles}/${totalFiles}`;
        };
        
        // Process files in batches
        const batchSize = this.settings.batchSize;
        
        for (let i = 0; i < totalFiles; i += batchSize) {
            const batch = files.slice(i, i + batchSize);
            
            await Promise.all(batch.map(async (file) => {
                try {
                    await this.addFile(file, file.name);
                    processedFiles++;
                    updateProgress();
                } catch (error) {
                    console.error('Erro ao processar arquivo:', error);
                    processedFiles++;
                    updateProgress();
                }
            }));
            
            // Update UI after each batch
            this.updateUI();
            
            // Small delay to keep UI responsive
            await new Promise(resolve => setTimeout(resolve, 10));
        }
        
        this.hideLoading();
        this.showMessage(`${totalFiles} arquivos importados com sucesso!`, 'success');
    }
    
    clearAllFiles() {
        if (this.files.length === 0) return;
        
        if (confirm(`Tem certeza que deseja remover todos os ${this.files.length} arquivos?`)) {
            this.files = [];
            this.selectedFiles.clear();
            this.searchResults = [];
            this.currentSearchTerm = '';
            this.updateUI();
            this.showMessage('Todos os arquivos foram removidos', 'info');
        }
    }
    
    updateFileStats() {
        const totalFiles = this.files.length;
        const totalSize = this.files.reduce((sum, file) => sum + file.size, 0);
        const totalSizeMB = (totalSize / (1024 * 1024)).toFixed(2);
        
        document.getElementById('total-files').textContent = totalFiles;
        document.getElementById('total-size').textContent = `${totalSizeMB} MB`;
        document.getElementById('imported-count').textContent = totalFiles;
        document.getElementById('imported-size').textContent = `${totalSizeMB} MB`;
    }
    
    performSearch() {
        const searchTerm = document.getElementById('search-input').value.trim();
        
        if (!searchTerm) {
            this.showMessage('Digite um termo para pesquisar', 'warning');
            return;
        }
        
        if (this.files.length === 0) {
            this.showMessage('Importe arquivos antes de pesquisar', 'warning');
            return;
        }
        
        this.showLoading('Realizando pesquisa...');
        
        // Determine which files to search
        const filesToSearch = this.searchOptions.searchScope === 'selected' 
            ? this.files.filter(file => this.selectedFiles.has(file.id))
            : this.files;
        
        if (filesToSearch.length === 0) {
            this.hideLoading();
            this.showMessage('Nenhum arquivo selecionado para pesquisa', 'warning');
            return;
        }
        
        // Perform search
        this.searchResults = [];
        this.currentSearchTerm = searchTerm;
        
        filesToSearch.forEach(file => {
            const results = this.searchInFile(file, searchTerm);
            if (results.length > 0) {
                file.results = results.length;
                this.searchResults.push({
                    file: file,
                    results: results
                });
            } else {
                file.results = 0;
            }
        });
        
        // Update history
        this.addToHistory(searchTerm, this.searchResults);
        
        // Update UI
        this.updateSearchResults();
        this.hideLoading();
        
        // Show message
        const totalResults = this.searchResults.reduce((sum, item) => sum + item.results.length, 0);
        const filesWithResults = this.searchResults.length;
        
        if (totalResults > 0) {
            this.showMessage(`${totalResults} resultados encontrados em ${filesWithResults} arquivos`, 'success');
        } else {
            this.showMessage('Nenhum resultado encontrado', 'info');
        }
    }
    
    searchInFile(file, searchTerm) {
        const results = [];
        const options = this.searchOptions;
        
        // Prepare search pattern
        let pattern;
        if (options.useRegex) {
            try {
                pattern = new RegExp(searchTerm, options.caseSensitive ? '' : 'i');
            } catch (error) {
                this.showMessage('Expressão regular inválida', 'error');
                return results;
            }
        } else {
            if (options.exactWord) {
                pattern = options.caseSensitive 
                    ? new RegExp(`\\b${this.escapeRegex(searchTerm)}\\b`, 'g')
                    : new RegExp(`\\b${this.escapeRegex(searchTerm)}\\b`, 'gi');
            } else if (options.searchInWords) {
                pattern = options.caseSensitive
                    ? new RegExp(this.escapeRegex(searchTerm), 'g')
                    : new RegExp(this.escapeRegex(searchTerm), 'gi');
            } else {
                pattern = options.caseSensitive
                    ? new RegExp(`\\b${this.escapeRegex(searchTerm)}`, 'g')
                    : new RegExp(`\\b${this.escapeRegex(searchTerm)}`, 'gi');
            }
        }
        
        // Search in each line
        file.lines.forEach((line, lineIndex) => {
            if (options.useRegex) {
                const matches = line.match(pattern);
                if (matches) {
                    results.push({
                        lineNumber: lineIndex + 1,
                        lineContent: line,
                        matches: matches.map(match => ({
                            text: match,
                            index: line.indexOf(match)
                        }))
                    });
                }
            } else {
                let match;
                while ((match = pattern.exec(line)) !== null) {
                    results.push({
                        lineNumber: lineIndex + 1,
                        lineContent: line,
                        matches: [{
                            text: match[0],
                            index: match.index
                        }]
                    });
                }
            }
        });
        
        return results;
    }
    
    escapeRegex(string) {
        return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }
    
    updateSearchResults() {
        const container = document.getElementById('results-container');
        const totalResults = this.searchResults.reduce((sum, item) => sum + item.results.length, 0);
        const filesWithResults = this.searchResults.length;
        
        document.getElementById('total-results').textContent = `${totalResults} resultados`;
        document.getElementById('files-with-results').textContent = `em ${filesWithResults} arquivos`;
        
        if (this.searchResults.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-search"></i>
                    <h4>Nenhum resultado encontrado</h4>
                    <p>Tente usar termos diferentes ou ajustar as opções de pesquisa.</p>
                </div>
            `;
            return;
        }
        
        let html = '';
        
        this.searchResults.forEach((searchResult, fileIndex) => {
            const file = searchResult.file;
            const results = searchResult.results;
            
            html += `
                <div class="file-result">
                    <div class="file-header" data-file-index="${fileIndex}">
                        <div class="file-info">
                            <div class="file-icon">
                                <i class="fas fa-file-alt"></i>
                            </div>
                            <div class="file-details">
                                <h4>${this.escapeHtml(file.name)}</h4>
                                <div class="file-path">${this.escapeHtml(file.path)}</div>
                            </div>
                        </div>
                        <div class="file-stats-small">
                            <span>${file.size} bytes</span>
                            <span>${results.length} ocorrências</span>
                        </div>
                        <div class="file-actions">
                            <button class="btn btn-sm btn-secondary" data-action="open-file" data-file-id="${file.id}">
                                <i class="fas fa-external-link-alt"></i>
                            </button>
                            <button class="btn btn-sm btn-secondary" data-action="copy-path" data-file-path="${file.path}">
                                <i class="fas fa-copy"></i>
                            </button>
                        </div>
                    </div>
                    <div class="line-results" id="file-results-${fileIndex}">
            `;
            
            results.forEach((result, resultIndex) => {
                let highlightedLine = result.lineContent;
                
                // Highlight matches
                result.matches.forEach(match => {
                    const escapedMatch = this.escapeRegex(match.text);
                    const regex = new RegExp(`(${escapedMatch})`, 'g');
                    highlightedLine = highlightedLine.replace(regex, '<span class="highlight">$1</span>');
                });
                
                html += `
                    <div class="line-result">
                        <div class="line-number">Linha ${result.lineNumber}</div>
                        <div class="line-content">${highlightedLine}</div>
                        <div class="line-actions">
                            <button class="btn btn-sm btn-icon btn-secondary" data-action="copy-line" data-line-content="${this.escapeHtml(result.lineContent)}">
                                <i class="fas fa-copy"></i>
                            </button>
                            <button class="btn btn-sm btn-icon btn-secondary" data-action="open-line" data-file-id="${file.id}" data-line-number="${result.lineNumber}">
                                <i class="fas fa-external-link-alt"></i>
                            </button>
                        </div>
                    </div>
                `;
            });
            
            html += `
                    </div>
                </div>
            `;
        });
        
        container.innerHTML = html;
        
        // Add event listeners for file headers
        document.querySelectorAll('.file-header').forEach(header => {
            header.addEventListener('click', (e) => {
                if (!e.target.closest('button')) {
                    const fileIndex = header.dataset.fileIndex;
                    const resultsContainer = document.getElementById(`file-results-${fileIndex}`);
                    resultsContainer.classList.toggle('expanded');
                    header.classList.toggle('active');
                }
            });
        });
        
        // Add event listeners for action buttons
        document.querySelectorAll('[data-action]').forEach(button => {
            button.addEventListener('click', (e) => {
                e.stopPropagation();
                const action = button.dataset.action;
                
                switch (action) {
                    case 'open-file':
                        this.openFileViewer(button.dataset.fileId);
                        break;
                    case 'copy-path':
                        this.copyToClipboard(button.dataset.filePath);
                        this.showMessage('Caminho copiado para a área de transferência', 'success');
                        break;
                    case 'copy-line':
                        this.copyToClipboard(button.dataset.lineContent);
                        this.showMessage('Linha copiada para a área de transferência', 'success');
                        break;
                    case 'open-line':
                        this.openFileViewer(button.dataset.fileId, parseInt(button.dataset.lineNumber));
                        break;
                }
            });
        });
    }
    
    clearSearch() {
        document.getElementById('search-input').value = '';
        this.searchResults = [];
        this.currentSearchTerm = '';
        this.updateSearchResults();
    }
    
    openFileViewer(fileId, lineNumber = 1) {
        const file = this.files.find(f => f.id === fileId);
        if (!file) return;
        
        // Update file info
        document.getElementById('viewer-filename').textContent = file.name;
        document.getElementById('viewer-filepath').textContent = file.path;
        document.getElementById('viewer-filesize').textContent = `${(file.size / 1024).toFixed(2)} KB`;
        document.getElementById('viewer-occurrences').textContent = file.results;
        
        // Update content with line numbers
        const lineNumbers = document.getElementById('line-numbers');
        const fileContent = document.getElementById('file-content');
        
        let lineNumbersHtml = '';
        let contentHtml = '';
        
        file.lines.forEach((line, index) => {
            const lineNum = index + 1;
            lineNumbersHtml += `<div>${lineNum}</div>`;
            
            // Highlight search term if there's a current search
            let highlightedLine = this.escapeHtml(line);
            if (this.currentSearchTerm) {
                const escapedTerm = this.escapeRegex(this.currentSearchTerm);
                const regex = new RegExp(`(${escapedTerm})`, 'gi');
                highlightedLine = highlightedLine.replace(regex, '<span class="highlight">$1</span>');
            }
            
            contentHtml += `<div>${highlightedLine}</div>`;
        });
        
        lineNumbers.innerHTML = lineNumbersHtml;
        fileContent.innerHTML = contentHtml;
        
        // Show modal
        document.getElementById('file-viewer-modal').classList.add('active');
        
        // Scroll to line if specified
        if (lineNumber > 0) {
            setTimeout(() => {
                const lineElement = fileContent.children[lineNumber - 1];
                if (lineElement) {
                    lineElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    lineElement.classList.add('highlight');
                    setTimeout(() => lineElement.classList.remove('highlight'), 2000);
                }
            }, 100);
        }
    }
    
    closeFileViewer() {
        document.getElementById('file-viewer-modal').classList.remove('active');
    }
    
    copyToClipboard(text) {
        navigator.clipboard.writeText(text).catch(err => {
            console.error('Erro ao copiar para área de transferência:', err);
        });
    }
    
    addToHistory(searchTerm, results) {
        const totalResults = results.reduce((sum, item) => sum + item.results.length, 0);
        const filesWithResults = results.length;
        
        this.history.unshift({
            term: searchTerm,
            date: new Date().toISOString(),
            totalResults: totalResults,
            filesWithResults: filesWithResults,
            timestamp: Date.now()
        });
        
        // Keep only last 50 items
        if (this.history.length > 50) {
            this.history = this.history.slice(0, 50);
        }
        
        this.saveHistory();
        this.updateHistoryUI();
    }
    
    updateHistoryUI() {
        const container = document.getElementById('history-container');
        
        if (this.history.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-history"></i>
                    <h4>Nenhum histórico disponível</h4>
                    <p>As pesquisas realizadas aparecerão aqui.</p>
                </div>
            `;
            return;
        }
        
        let html = '';
        
        this.history.forEach((item, index) => {
            const date = new Date(item.date);
            const formattedDate = date.toLocaleDateString('pt-BR');
            const formattedTime = date.toLocaleTimeString('pt-BR');
            
            html += `
                <div class="history-item">
                    <div class="history-info">
                        <div class="history-term">${this.escapeHtml(item.term)}</div>
                        <div class="history-meta">
                            <span>${formattedDate} ${formattedTime}</span>
                            <span>${item.totalResults} resultados</span>
                            <span>${item.filesWithResults} arquivos</span>
                        </div>
                    </div>
                    <div class="history-actions">
                        <button class="btn btn-sm btn-secondary" data-history-index="${index}">
                            <i class="fas fa-redo"></i> Repetir
                        </button>
                        <button class="btn btn-sm btn-danger" data-history-index="${index}">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </div>
            `;
        });
        
        container.innerHTML = html;
        
        // Add event listeners for history buttons
        document.querySelectorAll('[data-history-index]').forEach(button => {
            button.addEventListener('click', (e) => {
                const index = button.dataset.historyIndex;
                const historyItem = this.history[index];
                
                if (button.classList.contains('btn-danger')) {
                    this.history.splice(index, 1);
                    this.saveHistory();
                    this.updateHistoryUI();
                } else {
                    document.getElementById('search-input').value = historyItem.term;
                    this.performSearch();
                }
            });
        });
    }
    
    showLoading(message = 'Processando...') {
        document.getElementById('loading-message').textContent = message;
        document.getElementById('loading-overlay').classList.add('active');
    }
    
    hideLoading() {
        document.getElementById('loading-overlay').classList.remove('active');
    }
    
    showMessage(message, type = 'info') {
        // Create message element
        const messageEl = document.createElement('div');
        messageEl.className = `message message-${type}`;
        messageEl.innerHTML = `
            <i class="fas fa-${this.getMessageIcon(type)}"></i>
            <span>${message}</span>
            <button class="message-close"><i class="fas fa-times"></i></button>
        `;
        
        // Add to document
        document.body.appendChild(messageEl);
        
        // Add close functionality
        messageEl.querySelector('.message-close').addEventListener('click', () => {
            messageEl.remove();
        });
        
        // Auto-remove after 5 seconds
        setTimeout(() => {
            if (messageEl.parentNode) {
                messageEl.remove();
            }
        }, 5000);
    }
    
    getMessageIcon(type) {
        switch (type) {
            case 'success': return 'check-circle';
            case 'error': return 'exclamation-circle';
            case 'warning': return 'exclamation-triangle';
            case 'info': return 'info-circle';
            default: return 'info-circle';
        }
    }
    
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
    
    saveSettings() {
        const settings = {
            theme: document.body.classList.contains('dark-theme') ? 'dark' : 'light',
            searchOptions: this.searchOptions,
            appSettings: this.settings
        };
        
        localStorage.setItem('fileSearchSystem_settings', JSON.stringify(settings));
    }
    
    loadSettings() {
        const saved = localStorage.getItem('fileSearchSystem_settings');
        if (saved) {
            try {
                const settings = JSON.parse(saved);
                
                // Apply theme
                if (settings.theme === 'light') {
                    document.body.classList.remove('dark-theme');
                    document.body.classList.add('light-theme');
                    document.querySelector('.theme-toggle i').className = 'fas fa-sun';
                    document.querySelector('.theme-toggle span').textContent = 'Tema Claro';
                }
                
                // Load search options
                if (settings.searchOptions) {
                    this.searchOptions = { ...this.searchOptions, ...settings.searchOptions };
                    
                    // Update checkboxes
                    document.getElementById('case-sensitive').checked = this.searchOptions.caseSensitive;
                    document.getElementById('exact-word').checked = this.searchOptions.exactWord;
                    document.getElementById('search-in-words').checked = this.searchOptions.searchInWords;
                    document.getElementById('use-regex').checked = this.searchOptions.useRegex;
                    
                    // Update radio buttons
                    document.querySelector(`input[name="search-scope"][value="${this.searchOptions.searchScope}"]`).checked = true;
                }
                
                // Load app settings
                if (settings.appSettings) {
                    this.settings = { ...this.settings, ...settings.appSettings };
                    
                    // Update inputs
                    document.getElementById('results-per-page').value = this.settings.resultsPerPage;
                    document.getElementById('batch-size').value = this.settings.batchSize;
                    document.getElementById('auto-search').checked = this.settings.autoSearch;
                    document.getElementById('export-format').value = this.settings.exportFormat;
                }
            } catch (error) {
                console.error('Erro ao carregar configurações:', error);
            }
        }
    }
    
    saveHistory() {
        localStorage.setItem('fileSearchSystem_history', JSON.stringify(this.history));
    }
    
    loadHistory() {
        const saved = localStorage.getItem('fileSearchSystem_history');
        if (saved) {
            try {
                this.history = JSON.parse(saved);
            } catch (error) {
                console.error('Erro ao carregar histórico:', error);
            }
        }
    }
    
    updateUI() {
        this.updateFileStats();
        this.updateHistoryUI();
    }
}

// Initialize the system when the page loads
document.addEventListener('DOMContentLoaded', () => {
    window.fileSearchSystem = new FileSearchSystem();
    
    // Add some sample data for demonstration
    setTimeout(() => {
        if (window.fileSearchSystem.files.length === 0) {
            window.fileSearchSystem.showMessage('Importe arquivos para começar a usar o sistema. Use os botões "Selecionar Arquivos" ou "Selecionar Pasta".', 'info');
        }
    }, 1000);
});
