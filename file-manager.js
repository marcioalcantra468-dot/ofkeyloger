// Módulo de gerenciamento de arquivos para o sistema de busca

class FileManager {
    constructor(system) {
        this.system = system;
        this.filteredFiles = [];
        this.sortOrder = 'name';
        this.filterText = '';
        this.setupFileManagerListeners();
    }
    
    setupFileManagerListeners() {
        // File filtering
        document.getElementById('filter-files').addEventListener('input', (e) => {
            this.filterText = e.target.value;
            this.updateFilesDisplay();
        });
        
        // File sorting
        document.getElementById('sort-files').addEventListener('change', (e) => {
            this.sortOrder = e.target.value;
            this.updateFilesDisplay();
        });
        
        // File panel event delegation
        document.getElementById('files-container').addEventListener('click', (e) => {
            const button = e.target.closest('button');
            if (!button) return;
            
            const action = button.dataset.action;
            const fileId = button.dataset.fileId;
            
            if (!action || !fileId) return;
            
            e.stopPropagation();
            
            switch (action) {
                case 'select-file':
                    this.toggleFileSelection(fileId);
                    break;
                case 'open-file-manager':
                    this.openFileInViewer(fileId);
                    break;
                case 'remove-file':
                    this.removeFile(fileId);
                    break;
            }
        });
        
        // Select all checkbox
        document.getElementById('select-all-files').addEventListener('change', (e) => {
            this.toggleSelectAll(e.target.checked);
        });
    }
    
    updateFilesDisplay() {
        const container = document.getElementById('files-container');
        
        if (this.system.files.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-folder-open"></i>
                    <h4>Nenhum arquivo importado</h4>
                    <p>Importe arquivos para começar a usar o sistema.</p>
                </div>
            `;
            return;
        }
        
        // Filter files
        this.filteredFiles = this.system.files.filter(file => {
            if (!this.filterText) return true;
            
            const searchText = this.filterText.toLowerCase();
            return file.name.toLowerCase().includes(searchText) ||
                   file.path.toLowerCase().includes(searchText) ||
                   file.type.toLowerCase().includes(searchText);
        });
        
        // Sort files
        this.filteredFiles.sort((a, b) => {
            switch (this.sortOrder) {
                case 'name':
                    return a.name.localeCompare(b.name);
                    
                case 'size':
                    return b.size - a.size;
                    
                case 'type':
                    return a.type.localeCompare(b.type);
                    
                case 'results':
                    return b.results - a.results;
                    
                default:
                    return 0;
            }
        });
        
        // Generate HTML
        let html = '';
        
        this.filteredFiles.forEach(file => {
            const isSelected = this.system.selectedFiles.has(file.id);
            const fileSizeKB = (file.size / 1024).toFixed(2);
            const fileIcon = this.getFileIcon(file.type);
            
            html += `
                <div class="file-item ${isSelected ? 'selected' : ''}" data-file-id="${file.id}">
                    <input type="checkbox" class="file-checkbox" data-action="select-file" data-file-id="${file.id}" ${isSelected ? 'checked' : ''}>
                    <div class="file-icon-small">${fileIcon}</div>
                    <div class="file-details-small">
                        <h4>${this.system.escapeHtml(file.name)}</h4>
                        <div class="file-meta">
                            <span>Caminho: ${this.system.escapeHtml(file.path)}</span>
                            <span>Tipo: ${file.type}</span>
                            <span>Tamanho: ${fileSizeKB} KB</span>
                            <span>Resultados: ${file.results}</span>
                        </div>
                    </div>
                    <div class="file-actions-small">
                        <button class="btn btn-sm btn-icon btn-secondary" data-action="open-file-manager" data-file-id="${file.id}">
                            <i class="fas fa-external-link-alt"></i>
                        </button>
                        <button class="btn btn-sm btn-icon btn-danger" data-action="remove-file" data-file-id="${file.id}">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </div>
            `;
        });
        
        container.innerHTML = html;
    }
    
    getFileIcon(fileType) {
        const iconMap = {
            'text/plain': 'fas fa-file-alt',
            'text/csv': 'fas fa-file-csv',
            'application/json': 'fas fa-file-code',
            'text/html': 'fas fa-file-code',
            'text/xml': 'fas fa-file-code',
            'text/markdown': 'fas fa-file-alt',
            'application/sql': 'fas fa-database',
            'text/x-ini': 'fas fa-cog',
            'text/x-yaml': 'fas fa-file-code'
        };
        
        const iconClass = iconMap[fileType] || 'fas fa-file';
        return `<i class="${iconClass}"></i>`;
    }
    
    toggleFileSelection(fileId) {
        if (this.system.selectedFiles.has(fileId)) {
            this.system.selectedFiles.delete(fileId);
        } else {
            this.system.selectedFiles.add(fileId);
        }
        
        this.updateFilesDisplay();
    }
    
    toggleSelectAll(selectAll) {
        if (selectAll) {
            this.filteredFiles.forEach(file => {
                this.system.selectedFiles.add(file.id);
            });
        } else {
            this.filteredFiles.forEach(file => {
                this.system.selectedFiles.delete(file.id);
            });
        }
        
        this.updateFilesDisplay();
    }
    
    openFileInViewer(fileId) {
        this.system.openFileViewer(fileId);
    }
    
    removeFile(fileId) {
        const file = this.system.files.find(f => f.id === fileId);
        if (!file) return;
        
        if (confirm(`Remover arquivo "${file.name}"?`)) {
            // Remove from files array
            const fileIndex = this.system.files.findIndex(f => f.id === fileId);
            if (fileIndex !== -1) {
                this.system.files.splice(fileIndex, 1);
            }
            
            // Remove from selected files
            this.system.selectedFiles.delete(fileId);
            
            // Remove from search results
            this.system.searchResults = this.system.searchResults.filter(
                result => result.file.id !== fileId
            );
            
            // Update UI
            this.system.updateFileStats();
            this.updateFilesDisplay();
            this.system.updateSearchResults();
            
            this.system.showMessage(`Arquivo "${file.name}" removido`, 'info');
        }
    }
    
    // Public API
    refreshFileList() {
        this.updateFilesDisplay();
    }
    
    getSelectedFiles() {
        return Array.from(this.system.selectedFiles);
    }
    
    clearSelection() {
        this.system.selectedFiles.clear();
        this.updateFilesDisplay();
    }
}

// Initialize when the main system is ready
if (window.fileSearchSystem) {
    window.fileManager = new FileManager(window.fileSearchSystem);
    
    // Update file display when files change
    const originalAddFile = window.fileSearchSystem.addFile;
    window.fileSearchSystem.addFile = async function(...args) {
        const result = await originalAddFile.apply(this, args);
        window.fileManager.refreshFileList();
        return result;
    };
    
    const originalClearAllFiles = window.fileSearchSystem.clearAllFiles;
    window.fileSearchSystem.clearAllFiles = function(...args) {
        const result = originalClearAllFiles.apply(this, args);
        window.fileManager.refreshFileList();
        return result;
    };
}
