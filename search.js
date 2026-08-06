// Módulo de busca avançada para o sistema de busca de arquivos

class AdvancedSearch {
    constructor(system) {
        this.system = system;
        this.currentResults = [];
        this.currentFileIndex = 0;
        this.currentResultIndex = 0;
        this.setupSearchListeners();
    }
    
    setupSearchListeners() {
        // File viewer navigation
        document.getElementById('prev-result-btn').addEventListener('click', () => {
            this.navigateToPreviousResult();
        });
        
        document.getElementById('next-result-btn').addEventListener('click', () => {
            this.navigateToNextResult();
        });
        
        document.getElementById('close-viewer-btn').addEventListener('click', () => {
            this.system.closeFileViewer();
        });
        
        document.getElementById('copy-file-btn').addEventListener('click', () => {
            this.copyFileContent();
        });
        
        document.getElementById('download-file-btn').addEventListener('click', () => {
            this.downloadFile();
        });
        
        // Export results
        document.getElementById('export-results-btn').addEventListener('click', () => {
            this.exportResults();
        });
        
        document.getElementById('copy-all-results-btn').addEventListener('click', () => {
            this.copyAllResults();
        });
        
        // Clear history
        document.getElementById('clear-history-btn').addEventListener('click', () => {
            this.clearHistory();
        });
        
        // Settings
        document.getElementById('results-per-page').addEventListener('change', (e) => {
            this.system.settings.resultsPerPage = parseInt(e.target.value);
            this.system.saveSettings();
        });
        
        document.getElementById('batch-size').addEventListener('change', (e) => {
            this.system.settings.batchSize = parseInt(e.target.value);
            this.system.saveSettings();
        });
        
        document.getElementById('auto-search').addEventListener('change', (e) => {
            this.system.settings.autoSearch = e.target.checked;
            this.system.saveSettings();
        });
        
        document.getElementById('export-format').addEventListener('change', (e) => {
            this.system.settings.exportFormat = e.target.value;
            this.system.saveSettings();
        });
        
        // Data management
        document.getElementById('export-data-btn').addEventListener('click', () => {
            this.exportAllData();
        });
        
        document.getElementById('clear-data-btn').addEventListener('click', () => {
            this.clearAllData();
        });
    }
    
    navigateToPreviousResult() {
        if (this.currentResults.length === 0) return;
        
        this.currentResultIndex--;
        
        if (this.currentResultIndex < 0) {
            this.currentFileIndex--;
            
            if (this.currentFileIndex < 0) {
                this.currentFileIndex = this.currentResults.length - 1;
            }
            
            this.currentResultIndex = this.currentResults[this.currentFileIndex].results.length - 1;
        }
        
        this.updateViewerNavigation();
        this.scrollToCurrentResult();
    }
    
    navigateToNextResult() {
        if (this.currentResults.length === 0) return;
        
        this.currentResultIndex++;
        
        if (this.currentResultIndex >= this.currentResults[this.currentFileIndex].results.length) {
            this.currentFileIndex++;
            
            if (this.currentFileIndex >= this.currentResults.length) {
                this.currentFileIndex = 0;
            }
            
            this.currentResultIndex = 0;
        }
        
        this.updateViewerNavigation();
        this.scrollToCurrentResult();
    }
    
    updateViewerNavigation() {
        const totalResults = this.currentResults.reduce((sum, item) => sum + item.results.length, 0);
        const currentResult = this.getCurrentResultNumber();
        
        document.getElementById('occurrence-counter').textContent = 
            `Ocorrência ${currentResult} de ${totalResults}`;
    }
    
    getCurrentResultNumber() {
        let resultNumber = 0;
        
        for (let i = 0; i < this.currentFileIndex; i++) {
            resultNumber += this.currentResults[i].results.length;
        }
        
        resultNumber += this.currentResultIndex + 1;
        return resultNumber;
    }
    
    scrollToCurrentResult() {
        const fileContent = document.getElementById('file-content');
        const result = this.currentResults[this.currentFileIndex].results[this.currentResultIndex];
        
        if (fileContent && result) {
            const lineElement = fileContent.children[result.lineNumber - 1];
            if (lineElement) {
                lineElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
                
                // Highlight temporarily
                lineElement.classList.add('highlight');
                setTimeout(() => lineElement.classList.remove('highlight'), 2000);
            }
        }
    }
    
    copyFileContent() {
        const file = this.system.files.find(f => 
            f.name === document.getElementById('viewer-filename').textContent
        );
        
        if (file) {
            this.system.copyToClipboard(file.content);
            this.system.showMessage('Conteúdo do arquivo copiado para a área de transferência', 'success');
        }
    }
    
    downloadFile() {
        const file = this.system.files.find(f => 
            f.name === document.getElementById('viewer-filename').textContent
        );
        
        if (file) {
            const blob = new Blob([file.content], { type: 'text/plain' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            
            a.href = url;
            a.download = file.name;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            
            this.system.showMessage(`Arquivo "${file.name}" baixado com sucesso`, 'success');
        }
    }
    
    exportResults() {
        if (this.system.searchResults.length === 0) {
            this.system.showMessage('Nenhum resultado para exportar', 'warning');
            return;
        }
        
        const format = this.system.settings.exportFormat;
        let content = '';
        let filename = `resultados-busca-${new Date().toISOString().slice(0, 10)}`;
        
        switch (format) {
            case 'txt':
                content = this.formatResultsAsText();
                filename += '.txt';
                break;
                
            case 'csv':
                content = this.formatResultsAsCSV();
                filename += '.csv';
                break;
                
            case 'json':
                content = this.formatResultsAsJSON();
                filename += '.json';
                break;
        }
        
        this.downloadContent(content, filename);
        this.system.showMessage(`Resultados exportados como ${format.toUpperCase()}`, 'success');
    }
    
    formatResultsAsText() {
        let text = `RESULTADOS DA BUSCA\n`;
        text += `Termo pesquisado: ${this.system.currentSearchTerm}\n`;
        text += `Data: ${new Date().toLocaleString('pt-BR')}\n`;
        text += `Total de resultados: ${this.system.searchResults.reduce((sum, item) => sum + item.results.length, 0)}\n`;
        text += `Arquivos com resultados: ${this.system.searchResults.length}\n\n`;
        
        this.system.searchResults.forEach((searchResult, fileIndex) => {
            const file = searchResult.file;
            
            text += `═══ ARQUIVO: ${file.name} ═══\n`;
            text += `Caminho: ${file.path}\n`;
            text += `Tamanho: ${file.size} bytes\n`;
            text += `Ocorrências: ${searchResult.results.length}\n\n`;
            
            searchResult.results.forEach((result, resultIndex) => {
                text += `Linha ${result.lineNumber}: ${result.lineContent}\n`;
            });
            
            text += '\n';
        });
        
        return text;
    }
    
    formatResultsAsCSV() {
        let csv = 'Arquivo,Caminho,Linha,Conteúdo\n';
        
        this.system.searchResults.forEach((searchResult) => {
            const file = searchResult.file;
            
            searchResult.results.forEach((result) => {
                const escapedContent = `"${result.lineContent.replace(/"/g, '""')}"`;
                csv += `${file.name},${file.path},${result.lineNumber},${escapedContent}\n`;
            });
        });
        
        return csv;
    }
    
    formatResultsAsJSON() {
        const exportData = {
            searchTerm: this.system.currentSearchTerm,
            date: new Date().toISOString(),
            totalResults: this.system.searchResults.reduce((sum, item) => sum + item.results.length, 0),
            filesWithResults: this.system.searchResults.length,
            results: []
        };
        
        this.system.searchResults.forEach((searchResult) => {
            const file = searchResult.file;
            const fileResults = {
                fileName: file.name,
                filePath: file.path,
                fileSize: file.size,
                occurrences: searchResult.results.length,
                lines: searchResult.results.map(result => ({
                    lineNumber: result.lineNumber,
                    content: result.lineContent
                }))
            };
            
            exportData.results.push(fileResults);
        });
        
        return JSON.stringify(exportData, null, 2);
    }
    
    copyAllResults() {
        if (this.system.searchResults.length === 0) {
            this.system.showMessage('Nenhum resultado para copiar', 'warning');
            return;
        }
        
        const text = this.formatResultsAsText();
        this.system.copyToClipboard(text);
        this.system.showMessage('Todos os resultados copiados para a área de transferência', 'success');
    }
    
    clearHistory() {
        if (this.system.history.length === 0) return;
        
        if (confirm(`Tem certeza que deseja limpar todo o histórico (${this.system.history.length} itens)?`)) {
            this.system.history = [];
            this.system.saveHistory();
            this.system.updateHistoryUI();
            this.system.showMessage('Histórico limpo com sucesso', 'info');
        }
    }
    
    exportAllData() {
        const exportData = {
            files: this.system.files.map(file => ({
                name: file.name,
                path: file.path,
                size: file.size,
                type: file.type,
                lastModified: file.lastModified,
                results: file.results
                // Not including content for privacy
            })),
            history: this.system.history,
            settings: this.system.settings,
            searchOptions: this.system.searchOptions,
            exportDate: new Date().toISOString()
        };
        
        const content = JSON.stringify(exportData, null, 2);
        const filename = `dados-sistema-${new Date().toISOString().slice(0, 10)}.json`;
        
        this.downloadContent(content, filename);
        this.system.showMessage('Dados do sistema exportados com sucesso', 'success');
    }
    
    clearAllData() {
        if (this.system.files.length === 0 && this.system.history.length === 0) return;
        
        const fileCount = this.system.files.length;
        const historyCount = this.system.history.length;
        
        if (confirm(`Tem certeza que deseja limpar TODOS os dados?\n\nArquivos: ${fileCount}\nHistórico: ${historyCount}\n\nEsta ação não pode ser desfeita.`)) {
            this.system.files = [];
            this.system.selectedFiles.clear();
            this.system.searchResults = [];
            this.system.currentSearchTerm = '';
            this.system.history = [];
            
            localStorage.removeItem('fileSearchSystem_settings');
            localStorage.removeItem('fileSearchSystem_history');
            
            this.system.updateUI();
            this.system.showMessage('Todos os dados foram removidos', 'info');
        }
    }
    
    downloadContent(content, filename) {
        const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }
    
    // Public API
    setSearchResults(results) {
        this.currentResults = results;
        this.currentFileIndex = 0;
        this.currentResultIndex = 0;
        
        if (results.length > 0 && results[0].results.length > 0) {
            this.updateViewerNavigation();
        }
    }
}

// Initialize when the main system is ready
if (window.fileSearchSystem) {
    window.advancedSearch = new AdvancedSearch(window.fileSearchSystem);
}
