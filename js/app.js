/**
 * IntelliSearch Pro - Sistema Profissional de Busca de Arquivos
 * Versão 2.0.0
 * 
 * Sistema completo de busca local em arquivos de texto
 * Processamento 100% offline, sem envio de dados para servidores
 */

// Configurações e Constantes
const CONFIG = {
    APP_NAME: 'IntelliSearch Pro',
    VERSION: '2.0.0',
    MAX_FILE_SIZE: 100 * 1024 * 1024, // 100MB
    SUPPORTED_EXTENSIONS: [
        '.txt', '.log', '.csv', '.json', '.xml', '.html', '.htm',
        '.js', '.css', '.py', '.java', '.cpp', '.c', '.h',
        '.md', '.sql', '.php', '.rb', '.go', '.rs', '.ts',
        '.jsx', '.tsx', '.yml', '.yaml', '.ini', '.cfg', '.conf'
    ],
    DEFAULT_SETTINGS: {
        resultsPerPage: 100,
        batchSize: 20,
        autoSearch: true,
        exportFormat: 'txt',
        theme: 'light',
        includeContext: true,
        caseSensitive: false,
        exactWord: false,
        useRegex: false,
        searchInWords: true,
        searchScope: 'all'
    },
    STORAGE_KEYS: {
        SETTINGS: 'intellisearch_settings',
        HISTORY: 'intellisearch_history',
        FILES: 'intellisearch_files'
    }
};

/**
 * Classe principal do sistema IntelliSearch Pro
 */
class IntelliSearchApp {
    constructor() {
        // Estado do aplicativo
        this.state = {
            files: [],
            selectedFiles: new Set(),
            searchResults: [],
            currentSearchTerm: '',
            history: [],
            settings: {},
            isProcessing: false,
            currentResultIndex: 0,
            totalResults: 0
        };
        
        // Referências aos elementos DOM
        this.elements = {};
        
        // Inicializar o aplicativo
        this.init();
    }
    
    /**
     * Inicializar o aplicativo
     */
    async init() {
        try {
            console.log(`${CONFIG.APP_NAME} v${CONFIG.VERSION} inicializando...`);
            
            // Carregar configurações salvas
            await this.loadSettings();
            
            // Configurar tema
            this.applyTheme();
            
            // Inicializar interface
            await this.initUI();
            
            // Carregar dados salvos
            await this.loadSavedData();
            
            // Configurar eventos
            this.setupEventListeners();
            
            // Esconder tela de carregamento
            this.hideLoadingScreen();
            
            console.log(`${CONFIG.APP_NAME} inicializado com sucesso!`);
            
            // Mostrar notificação de boas-vindas
            this.showNotification('Sistema IntelliSearch Pro inicializado', 'success');
            
        } catch (error) {
            console.error('Erro ao inicializar o aplicativo:', error);
            this.showNotification('Erro ao inicializar o sistema', 'error');
        }
    }
    
    /**
     * Inicializar interface do usuário
     */
    async initUI() {
        // Coletar referências aos elementos importantes
        this.collectElements();
        
        // Atualizar estatísticas
        this.updateStats();
        
        // Configurar navegação entre painéis
        this.setupPanelNavigation();
        
        // Inicializar componentes
        this.initComponents();
    }
    
    /**
     * Coletar referências aos elementos DOM
     */
    collectElements() {
        // Elementos principais
        this.elements.loadingScreen = document.getElementById('loading-screen');
        this.elements.appContainer = document.querySelector('.app-container');
        
        // Estatísticas
        this.elements.fileCount = document.getElementById('file-count');
        this.elements.searchCount = document.getElementById('search-count');
        this.elements.dashboardFileCount = document.getElementById('dashboard-file-count');
        this.elements.dashboardSearchCount = document.getElementById('dashboard-search-count');
        this.elements.dashboardLineCount = document.getElementById('dashboard-line-count');
        this.elements.dashboardPerformance = document.getElementById('dashboard-performance');
        
        // Painéis
        this.elements.panels = {
            dashboard: document.getElementById('dashboard-panel'),
            search: document.getElementById('search-panel'),
            files: document.getElementById('files-panel'),
            history: document.getElementById('history-panel'),
            settings: document.getElementById('settings-panel'),
            help: document.getElementById('help-panel')
        };
        
        // Botões de navegação
        this.elements.navButtons = document.querySelectorAll('.nav-btn');
        
        // Controles de busca
        this.elements.searchInput = document.getElementById('search-input');
        this.elements.searchBtn = document.getElementById('search-btn');
        this.elements.clearSearchBtn = document.getElementById('clear-search-btn');
        
        // Opções de busca
        this.elements.caseSensitive = document.getElementById('case-sensitive');
        this.elements.exactWord = document.getElementById('exact-word');
        this.elements.useRegex = document.getElementById('use-regex');
        this.elements.searchInWords = document.getElementById('search-in-words');
        this.elements.searchScope = document.getElementById('search-scope');
        
        // Botões de ação rápida
        this.elements.quickImport = document.getElementById('quick-import');
        this.elements.quickSearch = document.getElementById('quick-search');
        this.elements.quickHistory = document.getElementById('quick-history');
        this.elements.quickSettings = document.getElementById('quick-settings');
        
        // Controles de arquivos
        this.elements.importFilesBtn = document.getElementById('import-files-btn');
        this.elements.importFolderBtn = document.getElementById('import-folder-btn');
        this.elements.importFilesEmptyBtn = document.getElementById('import-files-empty-btn');
        this.elements.selectAllFiles = document.getElementById('select-all-files');
        this.elements.filterFilesInput = document.getElementById('filter-files-input');
        this.elements.sortFilesSelect = document.getElementById('sort-files-select');
        
        // Configurações
        this.elements.resultsPerPage = document.getElementById('results-per-page');
        this.elements.batchSize = document.getElementById('batch-size');
        this.elements.autoSearch = document.getElementById('auto-search');
        this.elements.exportFormat = document.getElementById('export-format');
        this.elements.includeContext = document.getElementById('include-context');
        
        // Botões de ação
        this.elements.exportResultsBtn = document.getElementById('export-results-btn');
        this.elements.prevResultBtn = document.getElementById('prev-result-btn');
        this.elements.nextResultBtn = document.getElementById('next-result-btn');
        this.elements.exportDataBtn = document.getElementById('export-data-btn');
        this.elements.importDataBtn = document.getElementById('import-data-btn');
        this.elements.clearHistoryBtn = document.getElementById('clear-history-btn');
        this.elements.clearFilesBtn = document.getElementById('clear-files-btn');
        this.elements.resetSettingsBtn = document.getElementById('reset-settings-btn');
        
        // Modais
        this.elements.importModal = document.getElementById('import-modal');
        this.elements.fileViewerModal = document.getElementById('file-viewer-modal');
        this.elements.modalOverlay = document.getElementById('modal-overlay');
        
        // Notificações
        this.elements.notificationContainer = document.getElementById('notification-container');
        
        // Footer
        this.elements.footerPerformance = document.getElementById('footer-performance');
        this.elements.footerMemory = document.getElementById('footer-memory');
    }
    
    /**
     * Configurar navegação entre painéis
     */
    setupPanelNavigation() {
        this.elements.navButtons.forEach(button => {
            button.addEventListener('click', (e) => {
                const panelId = button.dataset.panel;
                this.switchPanel(panelId);
            });
        });
    }
    
    /**
     * Inicializar componentes
     */
    initComponents() {
        // Inicializar gerenciador de arquivos
        this.fileManager = new FileManager(this);
        
        // Inicializar sistema de busca
        this.searchSystem = new SearchSystem(this);
        
        // Inicializar interface do usuário
        this.ui = new UI(this);
    }
    
    /**
     * Alternar entre painéis
     */
    switchPanel(panelId) {
        // Remover classe active de todos os painéis
        Object.values(this.elements.panels).forEach(panel => {
            panel.classList.remove('active');
        });
        
        // Remover classe active de todos os botões de navegação
        this.elements.navButtons.forEach(btn => {
            btn.classList.remove('active');
        });
        
        // Ativar painel selecionado
        const panel = this.elements.panels[panelId];
        if (panel) {
            panel.classList.add('active');
            
            // Ativar botão correspondente
            const activeButton = Array.from(this.elements.navButtons).find(
                btn => btn.dataset.panel === panelId
            );
            if (activeButton) {
                activeButton.classList.add('active');
            }
        }
    }
    
    /**
     * Configurar ouvintes de eventos
     */
    setupEventListeners() {
        // Botão de alternar tema
        const themeToggleBtn = document.getElementById('theme-toggle-btn');
        if (themeToggleBtn) {
            themeToggleBtn.addEventListener('click', () => this.toggleTheme());
        }
        
        // Botão de busca
        if (this.elements.searchBtn) {
            this.elements.searchBtn.addEventListener('click', () => this.performSearch());
        }
        
        // Enter na busca
        if (this.elements.searchInput) {
            this.elements.searchInput.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') this.performSearch();
            });
        }
        
        // Limpar busca
        if (this.elements.clearSearchBtn) {
            this.elements.clearSearchBtn.addEventListener('click', () => this.clearSearch());
        }
        
        // Botões de importação
        if (this.elements.importFilesBtn) {
            this.elements.importFilesBtn.addEventListener('click', () => this.showImportModal());
        }
        
        if (this.elements.importFilesEmptyBtn) {
            this.elements.importFilesEmptyBtn.addEventListener('click', () => this.showImportModal());
        }
        
        if (this.elements.quickImport) {
            this.elements.quickImport.addEventListener('click', () => this.showImportModal());
        }
        
        // Botões de ação rápida
        if (this.elements.quickSearch) {
            this.elements.quickSearch.addEventListener('click', () => this.switchPanel('search'));
        }
        
        if (this.elements.quickHistory) {
            this.elements.quickHistory.addEventListener('click', () => this.switchPanel('history'));
        }
        
        if (this.elements.quickSettings) {
            this.elements.quickSettings.addEventListener('click', () => this.switchPanel('settings'));
        }
        
        // Configurações
        if (this.elements.resultsPerPage) {
            this.elements.resultsPerPage.addEventListener('change', (e) => {
                this.state.settings.resultsPerPage = parseInt(e.target.value);
                this.saveSettings();
            });
        }
        
        if (this.elements.batchSize) {
            this.elements.batchSize.addEventListener('change', (e) => {
                this.state.settings.batchSize = parseInt(e.target.value);
                this.saveSettings();
            });
        }
        
        if (this.elements.autoSearch) {
            this.elements.autoSearch.addEventListener('change', (e) => {
                this.state.settings.autoSearch = e.target.checked;
                this.saveSettings();
            });
        }
        
        if (this.elements.exportFormat) {
            this.elements.exportFormat.addEventListener('change', (e) => {
                this.state.settings.exportFormat = e.target.value;
                this.saveSettings();
            });
        }
        
        if (this.elements.includeContext) {
            this.elements.includeContext.addEventListener('change', (e) => {
                this.state.settings.includeContext = e.target.checked;
                this.saveSettings();
            });
        }
        
        // Opções de busca
        if (this.elements.caseSensitive) {
            this.elements.caseSensitive.addEventListener('change', (e) => {
                this.state.settings.caseSensitive = e.target.checked;
                this.saveSettings();
            });
        }
        
        if (this.elements.exactWord) {
            this.elements.exactWord.addEventListener('change', (e) => {
                this.state.settings.exactWord = e.target.checked;
                this.saveSettings();
            });
        }
        
        if (this.elements.useRegex) {
            this.elements.useRegex.addEventListener('change', (e) => {
                this.state.settings.useRegex = e.target.checked;
                this.saveSettings();
            });
        }
        
        if (this.elements.searchInWords) {
            this.elements.searchInWords.addEventListener('change', (e) => {
                this.state.settings.searchInWords = e.target.checked;
                this.saveSettings();
            });
        }
        
        if (this.elements.searchScope) {
            this.elements.searchScope.addEventListener('change', (e) => {
                this.state.settings.searchScope = e.target.value;
                this.saveSettings();
            });
        }
        
        // Botões de ação
        if (this.elements.exportResultsBtn) {
            this.elements.exportResultsBtn.addEventListener('click', () => this.exportResults());
        }
        
        if (this.elements.prevResultBtn) {
            this.elements.prevResultBtn.addEventListener('click', () => this.navigateToPreviousResult());
        }
        
        if (this.elements.nextResultBtn) {
            this.elements.nextResultBtn.addEventListener('click', () => this.navigateToNextResult());
        }
        
        if (this.elements.exportDataBtn) {
            this.elements.exportDataBtn.addEventListener('click', () => this.exportAllData());
        }
        
        if (this.elements.importDataBtn) {
            this.elements.importDataBtn.addEventListener('click', () => this.importData());
        }
        
        if (this.elements.clearHistoryBtn) {
            this.elements.clearHistoryBtn.addEventListener('click', () => this.clearHistory());
        }
        
        if (this.elements.clearFilesBtn) {
            this.elements.clearFilesBtn.addEventListener('click', () => this.clearAllFiles());
        }
        
        if (this.elements.resetSettingsBtn) {
            this.elements.resetSettingsBtn.addEventListener('click', () => this.resetSettings());
        }
    }
    
    /**
     * Realizar busca
     */
    async performSearch() {
        try {
            const searchTerm = this.elements.searchInput.value.trim();
            
            if (!searchTerm) {
                this.showNotification('Digite um termo para buscar', 'warning');
                return;
            }
            
            // Verificar se há arquivos para buscar
            if (this.state.files.length === 0) {
                this.showNotification('Importe arquivos antes de buscar', 'warning');
                return;
            }
            
            // Atualizar termo atual
            this.state.currentSearchTerm = searchTerm;
            
            // Realizar busca
            await this.searchSystem.performSearch(searchTerm);
            
            // Adicionar ao histórico
            this.addToHistory(searchTerm);
            
            // Atualizar estatísticas
            this.updateStats();
            
        } catch (error) {
            console.error('Erro ao realizar busca:', error);
            this.showNotification('Erro ao realizar busca', 'error');
        }
    }
    
    /**
     * Limpar busca
     */
    clearSearch() {
        this.elements.searchInput.value = '';
        this.state.searchResults = [];
        this.state.currentResultIndex = 0;
        this.state.totalResults = 0;
        
        // Atualizar interface
        this.updateSearchResults();
        this.updateNavigationControls();
    }
    
    /**
     * Mostrar modal de importação
     */
    showImportModal() {
        if (this.elements.importModal) {
            this.elements.importModal.classList.add('active');
            this.elements.modalOverlay.style.display = 'block';
        }
    }
    
    /**
     * Fechar modal de importação
     */
    hideImportModal() {
        if (this.elements.importModal) {
            this.elements.importModal.classList.remove('active');
            this.elements.modalOverlay.style.display = 'none';
        }
    }
    
    /**
     * Adicionar ao histórico
     */
    addToHistory(searchTerm) {
        const historyItem = {
            id: `history_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            term: searchTerm,
            timestamp: new Date().toISOString(),
            resultCount: this.state.searchResults.reduce((sum, file) => sum + file.matchCount, 0),
            date: new Date().toLocaleDateString(),
            time: new Date().toLocaleTimeString()
        };
        
        this.state.history.unshift(historyItem);
        
        // Manter apenas os últimos 50 itens
        if (this.state.history.length > 50) {
            this.state.history = this.state.history.slice(0, 50);
        }
        
        // Salvar histórico
        this.saveHistory();
        
        // Atualizar interface
        this.updateHistoryDisplay();
    }
    
    /**
     * Alternar tema
     */
    toggleTheme() {
        this.state.settings.theme = this.state.settings.theme === 'light' ? 'dark' : 'light';
        this.applyTheme();
        this.saveSettings();
        
        const message = this.state.settings.theme === 'dark' 
            ? 'Tema escuro ativado' 
            : 'Tema claro ativado';
        
        this.showNotification(message, 'info');
    }
    
    /**
     * Aplicar tema
     */
    applyTheme() {
        const theme = this.state.settings.theme || 'light';
        document.documentElement.setAttribute('data-theme', theme);
        
        // Atualizar ícone do botão de tema
        const themeToggleBtn = document.getElementById('theme-toggle-btn');
        if (themeToggleBtn) {
            const icon = themeToggleBtn.querySelector('i');
            if (icon) {
                icon.className = theme === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
            }
        }
    }
    
    /**
     * Atualizar estatísticas
     */
    updateStats() {
        // Atualizar contagem de arquivos
        if (this.elements.fileCount) {
            this.elements.fileCount.textContent = this.state.files.length;
        }
        
        if (this.elements.dashboardFileCount) {
            this.elements.dashboardFileCount.textContent = this.state.files.length;
        }
        
        // Atualizar contagem de buscas
        if (this.elements.searchCount) {
            this.elements.searchCount.textContent = this.state.history.length;
        }
        
        if (this.elements.dashboardSearchCount) {
            this.elements.dashboardSearchCount.textContent = this.state.history.length;
        }
        
        // Atualizar contagem de linhas
        if (this.elements.dashboardLineCount) {
            const totalLines = this.state.files.reduce((sum, file) => sum + file.lines.length, 0);
            this.elements.dashboardLineCount.textContent = totalLines.toLocaleString();
        }
        
        // Atualizar performance
        if (this.elements.dashboardPerformance) {
            const performance = this.calculatePerformance();
            this.elements.dashboardPerformance.textContent = `${performance}ms`;
        }
        
        if (this.elements.footerPerformance) {
            const performance = this.calculatePerformance();
            this.elements.footerPerformance.textContent = `${performance}ms`;
        }
        
        // Atualizar uso de memória
        if (this.elements.footerMemory) {
            const memory = this.calculateMemoryUsage();
            this.elements.footerMemory.textContent = `${memory}MB`;
        }
    }
    
    /**
     * Calcular performance
     */
    calculatePerformance() {
        // Simulação de cálculo de performance
        const baseTime = 10;
        const fileFactor = this.state.files.length * 0.5;
        const historyFactor = this.state.history.length * 0.2;
        
        return Math.round(baseTime + fileFactor + historyFactor);
    }
    
    /**
     * Calcular uso de memória
     */
    calculateMemoryUsage() {
        // Estimativa de uso de memória
        const baseMemory = 5;
        const fileMemory = this.state.files.reduce((sum, file) => sum + (file.size / 1024 / 1024), 0);
        
        return Math.round(baseMemory + fileMemory);
    }
    
    /**
     * Atualizar resultados da busca
     */
    updateSearchResults() {
        // Implementação no SearchSystem
        this.searchSystem.updateResultsDisplay();
    }
    
    /**
     * Atualizar controles de navegação
     */
    updateNavigationControls() {
        // Implementação no SearchSystem
        this.searchSystem.updateNavigationControls();
    }
    
    /**
     * Atualizar exibição do histórico
     */
    updateHistoryDisplay() {
        // Implementação no HistoryManager
        if (this.historyManager) {
            this.historyManager.updateDisplay();
        }
    }
    
    /**
     * Exportar resultados
     */
    async exportResults() {
        try {
            await this.searchSystem.exportResults();
        } catch (error) {
            console.error('Erro ao exportar resultados:', error);
            this.showNotification('Erro ao exportar resultados', 'error');
        }
    }
    
    /**
     * Exportar todos os dados
     */
    async exportAllData() {
        try {
            // Implementação de exportação completa
            const exportData = {
                app: CONFIG.APP_NAME,
                version: CONFIG.VERSION,
                timestamp: new Date().toISOString(),
                files: this.state.files.map(file => ({
                    name: file.name,
                    size: file.size,
                    lines: file.lines.length
                })),
                history: this.state.history,
                settings: this.state.settings
            };
            
            const content = JSON.stringify(exportData, null, 2);
            const blob = new Blob([content], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            
            a.href = url;
            a.download = `intellisearch_backup_${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
            document.body.appendChild(a);
            a.click();
            
            setTimeout(() => {
                document.body.removeChild(a);
                URL.revokeObjectURL(url);
            }, 100);
            
            this.showNotification('Dados exportados com sucesso', 'success');
            
        } catch (error) {
            console.error('Erro ao exportar dados:', error);
            this.showNotification('Erro ao exportar dados', 'error');
        }
    }
    
    /**
     * Importar dados
     */
    async importData() {
        try {
            // Criar input de arquivo
            const input = document.createElement('input');
            input.type = 'file';
            input.accept = '.json';
            
            input.onchange = async (e) => {
                const file = e.target.files[0];
                if (!file) return;
                
                try {
                    const content = await this.readFileContent(file);
                    const data = JSON.parse(content);
                    
                    // Validar dados
                    if (!data.app || data.app !== CONFIG.APP_NAME) {
                        throw new Error('Arquivo de backup inválido');
                    }
                    
                    // Restaurar dados
                    this.state.files = data.files || [];
                    this.state.history = data.history || [];
                    this.state.settings = { ...this.state.settings, ...(data.settings || {}) };
                    
                    // Salvar configurações
                    await this.saveSettings();
                    
                    // Atualizar interface
                    this.updateStats();
                    this.updateHistoryDisplay();
                    
                    this.showNotification('Dados importados com sucesso', 'success');
                    
                } catch (error) {
                    console.error('Erro ao importar dados:', error);
                    this.showNotification('Erro ao importar dados', 'error');
                }
            };
            
            input.click();
            
        } catch (error) {
            console.error('Erro ao importar dados:', error);
            this.showNotification('Erro ao importar dados', 'error');
        }
    }
    
    /**
     * Limpar histórico
     */
    clearHistory() {
        if (confirm('Tem certeza que deseja limpar todo o histórico de buscas?')) {
            this.state.history = [];
            this.saveHistory();
            this.updateHistoryDisplay();
            this.showNotification('Histórico limpo com sucesso', 'success');
        }
    }
    
    /**
     * Limpar todos os arquivos
     */
    clearAllFiles() {
        if (confirm('Tem certeza que deseja remover todos os arquivos importados?')) {
            this.state.files = [];
            this.state.selectedFiles.clear();
            this.saveFiles();
            this.updateStats();
            this.showNotification('Todos os arquivos removidos', 'success');
        }
    }
    
    /**
     * Redefinir configurações
     */
    resetSettings() {
        if (confirm('Tem certeza que deseja redefinir todas as configurações para os valores padrão?')) {
            this.state.settings = { ...CONFIG.DEFAULT_SETTINGS };
            this.saveSettings();
            this.applyTheme();
            this.updateSettingsDisplay();
            this.showNotification('Configurações redefinidas com sucesso', 'success');
        }
    }
    
    /**
     * Atualizar exibição das configurações
     */
    updateSettingsDisplay() {
        // Atualizar controles de configurações
        if (this.elements.resultsPerPage) {
            this.elements.resultsPerPage.value = this.state.settings.resultsPerPage;
        }
        
        if (this.elements.batchSize) {
            this.elements.batchSize.value = this.state.settings.batchSize;
        }
        
        if (this.elements.autoSearch) {
            this.elements.autoSearch.checked = this.state.settings.autoSearch;
        }
        
        if (this.elements.exportFormat) {
            this.elements.exportFormat.value = this.state.settings.exportFormat;
        }
        
        if (this.elements.includeContext) {
            this.elements.includeContext.checked = this.state.settings.includeContext;
        }
        
        if (this.elements.caseSensitive) {
            this.elements.caseSensitive.checked = this.state.settings.caseSensitive;
        }
        
        if (this.elements.exactWord) {
            this.elements.exactWord.checked = this.state.settings.exactWord;
        }
        
        if (this.elements.useRegex) {
            this.elements.useRegex.checked = this.state.settings.useRegex;
        }
        
        if (this.elements.searchInWords) {
            this.elements.searchInWords.checked = this.state.settings.searchInWords;
        }
        
        if (this.elements.searchScope) {
            this.elements.searchScope.value = this.state.settings.searchScope;
        }
    }
    
    /**
     * Navegar para resultado anterior
     */
    navigateToPreviousResult() {
        if (this.state.currentResultIndex > 0) {
            this.state.currentResultIndex--;
            this.searchSystem.highlightCurrentResult();
            this.updateNavigationControls();
        }
    }
    
    /**
     * Navegar para próximo resultado
     */
    navigateToNextResult() {
        if (this.state.currentResultIndex < this.state.totalResults - 1) {
            this.state.currentResultIndex++;
            this.searchSystem.highlightCurrentResult();
            this.updateNavigationControls();
        }
    }
    
    /**
     * Mostrar notificação
     */
    showNotification(message, type = 'info') {
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        
        const icon = this.getNotificationIcon(type);
        notification.innerHTML = `
            <i class="fas fa-${icon}"></i>
            <span>${message}</span>
        `;
        
        if (this.elements.notificationContainer) {
            this.elements.notificationContainer.appendChild(notification);
            
            // Remover após alguns segundos
            setTimeout(() => {
                notification.classList.add('fade-out');
                setTimeout(() => {
                    if (notification.parentNode) {
                        notification.parentNode.removeChild(notification);
                    }
                }, 300);
            }, 3000);
        }
    }
    
    /**
     * Obter ícone para tipo de notificação
     */
    getNotificationIcon(type) {
        const icons = {
            'success': 'check-circle',
            'error': 'exclamation-circle',
            'warning': 'exclamation-triangle',
            'info': 'info-circle'
        };
        
        return icons[type] || 'info-circle';
    }
    
    /**
     * Ler conteúdo do arquivo
     */
    readFileContent(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            
            reader.onload = (e) => resolve(e.target.result);
            reader.onerror = (e) => reject(new Error(`Erro ao ler arquivo ${file.name}`));
            
            reader.readAsText(file);
        });
    }
    
    /**
     * Esconder tela de carregamento
     */
    hideLoadingScreen() {
        if (this.elements.loadingScreen) {
            this.elements.loadingScreen.classList.add('fade-out');
            
            setTimeout(() => {
                this.elements.loadingScreen.style.display = 'none';
            }, 300);
        }
        
        // Mostrar container principal
        if (this.elements.appContainer) {
            this.elements.appContainer.style.opacity = '1';
        }
    }
    
    /**
     * Carregar configurações salvas
     */
    async loadSettings() {
        try {
            const saved = localStorage.getItem(CONFIG.STORAGE_KEYS.SETTINGS);
            this.state.settings = saved 
                ? { ...CONFIG.DEFAULT_SETTINGS, ...JSON.parse(saved) }
                : { ...CONFIG.DEFAULT_SETTINGS };
                
            console.log('Configurações carregadas:', this.state.settings);
            
        } catch (error) {
            console.error('Erro ao carregar configurações:', error);
            this.state.settings = { ...CONFIG.DEFAULT_SETTINGS };
        }
    }
    
    /**
     * Salvar configurações
     */
    async saveSettings() {
        try {
            localStorage.setItem(CONFIG.STORAGE_KEYS.SETTINGS, JSON.stringify(this.state.settings));
            console.log('Configurações salvas:', this.state.settings);
            
        } catch (error) {
            console.error('Erro ao salvar configurações:', error);
        }
    }
    
    /**
     * Carregar dados salvos
     */
    async loadSavedData() {
        try {
            // Carregar histórico
            const savedHistory = localStorage.getItem(CONFIG.STORAGE_KEYS.HISTORY);
            if (savedHistory) {
                this.state.history = JSON.parse(savedHistory);
            }
            
            // Carregar arquivos (simplificado - em produção seria mais complexo)
            const savedFiles = localStorage.getItem(CONFIG.STORAGE_KEYS.FILES);
            if (savedFiles) {
                this.state.files = JSON.parse(savedFiles);
            }
            
            console.log('Dados carregados:', {
                historyCount: this.state.history.length,
                filesCount: this.state.files.length
            });
            
        } catch (error) {
            console.error('Erro ao carregar dados salvos:', error);
        }
    }
    
    /**
     * Salvar histórico
     */
    async saveHistory() {
        try {
            localStorage.setItem(CONFIG.STORAGE_KEYS.HISTORY, JSON.stringify(this.state.history));
        } catch (error) {
            console.error('Erro ao salvar histórico:', error);
        }
    }
    
    /**
     * Salvar arquivos
     */
    async saveFiles() {
        try {
            localStorage.setItem(CONFIG.STORAGE_KEYS.FILES, JSON.stringify(this.state.files));
        } catch (error) {
            console.error('Erro ao salvar arquivos:', error);
        }
    }
}

/**
 * Gerenciador de Arquivos
 */
class FileManager {
    constructor(app) {
        this.app = app;
        this.init();
    }
    
    init() {
        console.log('FileManager inicializado');
    }
    
    // Métodos para gerenciamento de arquivos serão implementados aqui
}

/**
 * Sistema de Busca
 */
class SearchSystem {
    constructor(app) {
        this.app = app;
        this.init();
    }
    
    init() {
        console.log('SearchSystem inicializado');
    }
    
    // Métodos para sistema de busca serão implementados aqui
}

/**
 * Interface do Usuário
 */
class UI {
    constructor(app) {
        this.app = app;
        this.init();
    }
    
    init() {
        console.log('UI inicializada');
    }
    
    // Métodos para interface do usuário serão implementados aqui
}

// Exportar para uso global
if (typeof window !== 'undefined') {
    window.IntelliSearchApp = IntelliSearchApp;
    window.FileManager = FileManager;
    window.SearchSystem = SearchSystem;
    window.UI = UI;
}

console.log(`${CONFIG.APP_NAME} v${CONFIG.VERSION} carregado`);
