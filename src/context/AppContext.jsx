import { createContext, useContext, useState, useCallback, useEffect } from 'react';
import Swal from 'sweetalert2';
import { setLanguage as setTranslationLang } from '../utils/translations';

const AppContext = createContext(null);

export function AppProvider({ children }) {
    // Theme state
    const [isDarkMode, setIsDarkMode] = useState(false);

    // Language state (persisted in localStorage)
    const [language, setLanguageState] = useState(() => {
        const saved = localStorage.getItem('krishizest_lang');
        return saved === 'hi' ? 'hi' : 'en';
    });

    useEffect(() => {
        setTranslationLang(language);
        localStorage.setItem('krishizest_lang', language);
    }, [language]);

    const setLanguage = useCallback((lang) => {
        const normalized = lang === 'hi' ? 'hi' : 'en';
        setTranslationLang(normalized);
        localStorage.setItem('krishizest_lang', normalized);
        setLanguageState(normalized);
    }, []);

    // Sidebar states
    const [isSidebarOpen, setIsSidebarOpen] = useState(true);
    const [isRightPanelOpen, setIsRightPanelOpen] = useState(false); // Initially closed on load
    
    // Module switching (satellite / iot) with persistence on refresh
    const getInitialModule = () => {
        const params = new URLSearchParams(window.location.search);
        const tab = params.get('tab');
        if (tab === 'satellite' || tab === 'iot') {
            return tab;
        }
        const saved = localStorage.getItem('activeModule');
        if (saved === 'satellite' || saved === 'iot') {
            return saved;
        }
        return 'satellite';
    };

    const [activeModule, setActiveModuleState] = useState(getInitialModule);
    
    const setActiveModule = useCallback((module) => {
        localStorage.setItem('activeModule', module);
        const params = new URLSearchParams(window.location.search);
        params.set('tab', module);
        window.history.replaceState({}, '', `${window.location.pathname}?${params.toString()}`);
        setActiveModuleState(module);
    }, []);

    const [activeMapTab, setActiveMapTab] = useState('layers');

    // Data states
    const today = new Date();
    const maxDate = today.toISOString().split('T')[0];

    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [activeField, setActiveField] = useState(null);
    const [selectedLayer, setSelectedLayer] = useState('');
    const [opacity, setOpacity] = useState(100);

    // Map data states
    const [drawnAOI, setDrawnAOI] = useState(null);
    const [currentLayer, setCurrentLayer] = useState(null);
    const [currentLayerData, setCurrentLayerData] = useState(null);
    const [fullChartData, setFullChartData] = useState(null);
    const [droneLayer, setDroneLayer] = useState(null);
    const [showACZLayer, setShowACZLayer] = useState(false);

    // Loading states
    const [isLoading, setIsLoading] = useState(false);
    const [loadingMessage, setLoadingMessage] = useState('');

    const [notifications, setNotifications] = useState([]);

    const removeNotification = useCallback((id) => {
        setNotifications(prev => prev.filter(n => n.id !== id));
    }, []);

    // Granular Loading States
    const [loadingStates, setLoadingStates] = useState({
        isFetchingData: false,
        isFetchingLayer: false,
        isGeneratingCalendar: false,
        isGeneratingReport: false
    });

    const setLoadingState = useCallback((key, value) => {
        setLoadingStates(prev => ({ ...prev, [key]: value }));
    }, []);

    // Non-blocking notification helper
    const notify = useCallback((message, type = 'info', duration = 3000) => {
        const id = Date.now() + Math.random();
        setNotifications(prev => [...prev, { id, message, type, duration }]);
        return id;
    }, []);

    // Chart data
    const [chartData, setChartData] = useState(null);
    const [activeChartParam, setActiveChartParam] = useState('ndvi');

    // Analytics data
    const [ndviStats, setNdviStats] = useState(null);
    const [irrigationCalendar, setIrrigationCalendar] = useState(null);

    // Layer management
    const [addedLayers, setAddedLayers] = useState([]);

    // VRA Zones count
    const [vraZones, setVraZones] = useState(3);

    // Forecast report assets for PDF export
    const [forecastReportAssets, setForecastReportAssets] = useState(null);

    // Toggle dark mode
    const toggleDarkMode = useCallback(() => {
        setIsDarkMode(prev => {
            const newValue = !prev;
            if (newValue) {
                document.body.classList.add('dark-mode');
            } else {
                document.body.classList.remove('dark-mode');
            }
            return newValue;
        });
    }, []);

    // Toggle sidebar
    const toggleSidebar = useCallback(() => {
        setIsSidebarOpen(prev => !prev);
    }, []);

    // Toggle right panel
    const toggleRightPanel = useCallback(() => {
        setIsRightPanelOpen(prev => !prev);
    }, []);

    // Ensure right panel is open
    const ensureRightPanelOpen = useCallback(() => {
        if (!isRightPanelOpen) {
            setIsRightPanelOpen(true);
        }
    }, [isRightPanelOpen]);

    // Show loader
    const showLoader = useCallback((message = 'Loading...') => {
        setIsLoading(true);
        setLoadingMessage(message);
    }, []);

    // Hide loader
    const hideLoader = useCallback(() => {
        setIsLoading(false);
        setLoadingMessage('');
    }, []);

    // Clear all data
    const clearAllData = useCallback((keepAOI = false) => {
        if (!keepAOI) {
            setDrawnAOI(null);
            setActiveField(null);
        }
        setCurrentLayer(null);
        setCurrentLayerData(null);
        setFullChartData(null);
        setChartData(null);
        setNdviStats(null);
        setIrrigationCalendar(null);
        setAddedLayers([]);
        setSelectedLayer('');
        setDroneLayer(null);
        setActiveMapTab('layers');
        setForecastReportAssets(null);
    }, []);

    const value = {
        // Theme
        isDarkMode,
        toggleDarkMode,

        // Language
        language,
        setLanguage,

        // Sidebars
        isSidebarOpen,
        toggleSidebar,
        isRightPanelOpen,
        toggleRightPanel,
        ensureRightPanelOpen,

        // Dates
        startDate,
        setStartDate,
        endDate,
        setEndDate,

        // Active Field
        activeField,
        setActiveField,

        // Layer selection
        selectedLayer,
        setSelectedLayer,
        opacity,
        setOpacity,

        // Map data
        drawnAOI,
        setDrawnAOI,
        currentLayer,
        setCurrentLayer,
        currentLayerData,
        setCurrentLayerData,
        fullChartData,
        setFullChartData,
        droneLayer,
        setDroneLayer,

        // Loading
        isLoading,
        loadingMessage,
        showLoader,
        hideLoader,

        // Granular Loading States
        isFetchingData: loadingStates.isFetchingData,
        isFetchingLayer: loadingStates.isFetchingLayer,
        isGeneratingCalendar: loadingStates.isGeneratingCalendar,
        isGeneratingReport: loadingStates.isGeneratingReport,
        setLoadingState,
        notifications,
        notify,
        removeNotification,

        // Charts
        chartData,
        setChartData,
        activeChartParam,
        setActiveChartParam,

        // Analytics
        ndviStats,
        setNdviStats,
        irrigationCalendar,
        setIrrigationCalendar,

        // Layer management
        addedLayers,
        setAddedLayers,

        // VRA Zones
        vraZones,
        setVraZones,

        // Actions
        clearAllData,

        // Module Switcher
        activeModule,
        setActiveModule,
        activeMapTab,
        setActiveMapTab,

        // Forecast
        forecastReportAssets,
        setForecastReportAssets,

        // Agro-Climatic Zones
        showACZLayer,
        setShowACZLayer,
    };

    return (
        <AppContext.Provider value={value}>
            {children}
        </AppContext.Provider>
    );
}

export function useApp() {
    const context = useContext(AppContext);
    if (!context) {
        throw new Error('useApp must be used within an AppProvider');
    }
    return context;
}

export default AppContext;
