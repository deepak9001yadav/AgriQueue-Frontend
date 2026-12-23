import { useCallback, useRef, useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AppProvider, useApp } from '../context/AppContext';
import Header from '../components/Header';
import Sidebar from '../components/Sidebar';
import MapComponent from '../components/MapComponent';
import ChartPanel from '../components/ChartPanel';
import AnalyticsSidebar from '../components/AnalyticsSidebar';
import LoadingOverlay from '../components/LoadingOverlay';
import IrrigationCalendarPanel from '../components/IrrigationCalendarPanel';
import MapLegend from '../components/MapLegend';
import ComparisonView from '../components/ComparisonView';
import NotificationContainer from '../components/NotificationContainer';
import DateCarousel from '../components/DateCarousel';
import IoTSensorPanel from '../components/IoTSensorPanel';
import { fetchDailyData, fetchIrrigationCalendar, fetchGeeTile, fetchVraMap, generateReport, getFields, BASE_URL } from '../utils/api';
import { getLayerDisplayName } from '../utils/layerConstants';
import { formatDateDMY } from '../utils/dateUtils';
import { t } from '../utils/translations';
import Swal from 'sweetalert2';
import '../index.css';
import '@fortawesome/fontawesome-free/css/all.min.css';

// --- 1. DEFINE TRANSLATED LOADER MESSAGES ---
const getFetchMessages = () => [
  t('fetch_msg_1'),
  t('fetch_msg_2'),
  t('fetch_msg_3'),
  t('fetch_msg_4'),
  t('fetch_msg_5'),
];

const getLayerMessages = () => [
  t('layer_msg_1'),
  t('layer_msg_2'),
  t('layer_msg_3'),
  t('layer_msg_4'),
  t('layer_msg_5'),
];

const getIrrigationMessages = () => [
  t('irr_msg_1'),
  t('irr_msg_2'),
  t('irr_msg_3'),
  t('irr_msg_4'),
  t('irr_msg_5'),
];

const getReportMessages = () => [
  t('report_msg_1'),
  t('report_msg_2'),
  t('report_msg_3'),
  t('report_msg_4'),
  t('report_msg_5'),
];



// --- 2. SMART LOADER COMPONENT ---
function SmartLoader({ visible, title, messages }) {
  const [progress, setProgress] = useState(0);
  const [messageIndex, setMessageIndex] = useState(0);

  // Use provided messages or fallback
  const currentMessages = messages && messages.length > 0 ? messages : getFetchMessages();

  useEffect(() => {
    if (!visible) {
      setProgress(0);
      return;
    }

    // Progress Bar Animation
    const interval = setInterval(() => {
      setProgress((oldProgress) => {
        if (oldProgress >= 90) return 90;
        return Math.min(oldProgress + Math.random() * 10, 90);
      });
    }, 500);

    // Message Rotation
    const msgInterval = setInterval(() => {
      setMessageIndex(prev => (prev + 1) % currentMessages.length);
    }, 2000);

    return () => {
      clearInterval(interval);
      clearInterval(msgInterval);
    };
  }, [visible, currentMessages]);

  if (!visible) return null;

  return (
    <div className="smart-loader-overlay">
      <div className="smart-loader-content">
        <div className="loader-header">
          <div className="satellite-spinner-small">
            <i className="fas fa-satellite"></i>
          </div>
          <h3 className="loader-title">{title || 'Analyzing...'}</h3>
        </div>

        <div className="progress-container">
          <div className="progress-bar" style={{ width: `${progress}%` }}></div>
        </div>

        <div className="loader-status">
          {currentMessages[messageIndex]}
        </div>


      </div>
    </div>
  );
}

function AppContent() {
  const {
    startDate,
    setStartDate,
    endDate,
    setEndDate,
    activeField,
    setActiveField,
    drawnAOI,
    setDrawnAOI,
    selectedLayer,
    setSelectedLayer,
    opacity,
    setChartData,
    chartData,
    setNdviStats,
    irrigationCalendar,
    setIrrigationCalendar,
    clearAllData,
    isSidebarOpen,
    isRightPanelOpen,
    ensureRightPanelOpen,
    language,
    setLoadingState,
    notify,
    removeNotification,
    activeModule,
    setActiveModule,
    activeChartParam,
    setActiveChartParam,
    activeMapTab,
    droneLayer,
    vraZones,
    setCurrentLayerData
  } = useApp();

  const [searchParams, setSearchParams] = useSearchParams();
  const fieldId = searchParams.get('field_id');

  const mapCenterFunctionRef = useRef(null);
  const layerRequestRef = useRef(null);
  const abortControllerRef = useRef(null);
  const dailyFetchInFlightRef = useRef(false);
  const lastDailyFetchKeyRef = useRef(null);
  const [showCalendar, setShowCalendar] = useState(false);
  const currentTileDataRef = useRef(null);
  const [currentLayerType, setCurrentLayerType] = useState(null);
  const [layerStats, setLayerStats] = useState(null);
  const [selectedImageryDate, setSelectedImageryDate] = useState(null);
  const [dateCarouselKey, setDateCarouselKey] = useState(0); // Add a key to force re-render/re-fetch

  // New State for Smart Loader (Dynamic)
  const [smartLoader, setSmartLoader] = useState({
    visible: false,
    title: '',
    messages: []
  });

  // Comparison view state
  const [showComparison, setShowComparison] = useState(false);
  const [comparisonLayers, setComparisonLayers] = useState([]);

  // Drag to resize split-width in IoT Telemetry mode
  const [splitWidth, setSplitWidth] = useState(50); // percentage (e.g. 50%)
  const isResizingRef = useRef(false);

  const startResizing = useCallback((e) => {
    e.preventDefault();
    isResizingRef.current = true;
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
  }, []);

  useEffect(() => {
    const handleMouseMove = (e) => {
      if (!isResizingRef.current) return;
      const percentage = (e.clientX / window.innerWidth) * 100;
      // Clamp between 30% and 70% width
      if (percentage >= 30 && percentage <= 70) {
        setSplitWidth(percentage);
      }
    };

    const handleMouseUp = () => {
      if (isResizingRef.current) {
        isResizingRef.current = false;
        document.body.style.cursor = 'default';
        document.body.style.userSelect = 'auto';
      }
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, []);

  // Cleanup IoT marker from map when switching back to satellite mode
  useEffect(() => {
    if (activeModule === 'satellite') {
      window.mapFunctions?.hideIoTMarker();
    }
  }, [activeModule]);

  const hasLoadedFieldRef = useRef(false);

  // Reset loader flag when fieldId changes
  useEffect(() => {
    hasLoadedFieldRef.current = false;
  }, [fieldId]);

  // Load field from URL if present - Optimized with Cache First
  useEffect(() => {
    async function loadField() {
      if (!fieldId || hasLoadedFieldRef.current) return;
      hasLoadedFieldRef.current = true;

      // STEP 1: Pehle localStorage se instant load karo (Zero Delay)
      const localFieldsRaw = localStorage.getItem('fields');
      let foundInCache = false;

      if (localFieldsRaw) {
        try {
          const localFields = JSON.parse(localFieldsRaw);
          const field = localFields.find(f => f.id.toString() === fieldId);
          if (field) {
            setActiveField(field);
            if (field.sowingDate) {
              setStartDate(field.sowingDate);
              setEndDate(new Date().toISOString().split('T')[0]);
            }
            if (field.geometry && Object.keys(field.geometry).length > 0) {
              console.log('Cache Hit: Loading field instantly from local storage');
              setDrawnAOI({
                type: 'Feature',
                geometry: field.geometry,
                properties: { name: field.name, type: field.type }
              });
            }
            foundInCache = true;
          }
        } catch (e) {
          console.error('Cache parse error', e);
        }
      }

      // STEP 2: Ab backend se fetch karo sync karne ke liye
      // Agar cache mein nahi mila, tabhi blocking loader dikhao
      let loadingSwal = null;
      if (!foundInCache) {
        loadingSwal = Swal.fire({
          title: t('loading_field_title'),
          html: t('loading_field_msg'),
          allowOutsideClick: false,
          didOpen: () => {
            Swal.showLoading();
          }
        });
      }

      try {
        const fields = await getFields();
        const field = fields.find(f => f.id.toString() === fieldId);

        if (field) {
          setActiveField(field);
          if (field.sowingDate) {
            setStartDate(field.sowingDate);
            setEndDate(new Date().toISOString().split('T')[0]);
          }
          if (field.geometry && Object.keys(field.geometry).length > 0) {
            console.log('Backend Success: Updating field data');
            setDrawnAOI({
              type: 'Feature',
              geometry: field.geometry,
              properties: { name: field.name, type: field.type }
            });
          }
          if (loadingSwal) Swal.close();
        } else if (!foundInCache) {
          // Agar na cache mein hai na backend mein, tab error dikhao
          Swal.fire({
            icon: 'error',
            title: 'Field Not Found',
            text: 'Could not locate the requested field.',
            confirmButtonColor: 'var(--krishi-green)'
          });
        }
      } catch (e) {
        console.error("Backend Error:", e);
        if (!foundInCache) {
          Swal.fire({
            icon: 'error',
            title: 'Network Error',
            text: 'Failed to fetch field from backend.',
            confirmButtonColor: 'var(--krishi-green)'
          });
        }
      }
    }
    loadField();
  }, [fieldId, setDrawnAOI, setActiveField, setStartDate, setEndDate]);

  // Handle direct navigation to tabs via URL searchParams (e.g. ?field_id=62&tab=iot)
  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (tabParam === 'iot') {
      setActiveModule('iot');
      setActiveChartParam('iot');
    } else if (tabParam === 'satellite') {
      setActiveModule('satellite');
    }
  }, [searchParams, setActiveModule, setActiveChartParam]);

  // Handle location select from header search
  const handleLocationSelectSetup = useCallback((centerFunction) => {
    mapCenterFunctionRef.current = centerFunction;
  }, []);

  const handleLocationSelect = useCallback((lat, lon, name) => {
    if (mapCenterFunctionRef.current) {
      mapCenterFunctionRef.current(lat, lon, name);
    }
  }, []);

  // Handle AOI creation
  const handleAOICreated = useCallback((geojson) => {
    console.log('AOI Created:', geojson);
    setDrawnAOI(geojson);
  }, [setDrawnAOI]);

  // Handle fetch data
  const handleFetchData = useCallback(async () => {
    if (!drawnAOI) {
      Swal.fire({
        icon: 'warning',
        title: t('missing_info_title'),
        text: t('missing_aoi_msg'),
        confirmButtonText: t('ok_btn'),
        confirmButtonColor: 'var(--krishi-green)',
      });
      return;
    }

    let effectiveStart = startDate;
    let effectiveEnd = endDate;
    const todayStr = new Date().toISOString().split('T')[0];

    if (!effectiveStart && activeField?.sowingDate) {
      effectiveStart = activeField.sowingDate;
      setStartDate(effectiveStart);
    }
    if (!effectiveEnd) {
      effectiveEnd = todayStr;
      setEndDate(effectiveEnd);
    }

    if (!effectiveStart) {
      Swal.fire({
        icon: 'warning',
        title: t('missing_date_title'),
        text: t('missing_date_msg'),
        confirmButtonText: t('ok_btn'),
        confirmButtonColor: 'var(--krishi-green)',
      });
      return;
    }

    const start = new Date(effectiveStart);
    const end = new Date(effectiveEnd);
    const diffDays = Math.ceil((end - start) / (1000 * 60 * 60 * 24));

    if (diffDays > 365) {
      Swal.fire({
        icon: 'warning',
        title: t('date_range_large_title'),
        text: t('date_range_large_msg'),
        confirmButtonText: t('ok_btn'),
        confirmButtonColor: 'var(--krishi-green)',
      });
      return;
    }

    // START SMART LOADER
    setSmartLoader({
      visible: true,
      title: t('fetching_field_data'),
      messages: getFetchMessages()
    });
    setLoadingState('isFetchingData', true);

    try {
      console.log('Sending AOI:', drawnAOI);

      const result = await fetchDailyData(drawnAOI, effectiveStart, effectiveEnd, fieldId);

      // Handle non-ok response
      if (!result.ok) {
        setSmartLoader(prev => ({ ...prev, visible: false })); // Stop loader immediately on error

        const serverMessage = result.data && (result.data.message || result.data.error)
          ? result.data.message || result.data.error
          : `Server error (${result.status})`;
        const availability = result.data && result.data.availability ? result.data.availability : null;

        let html = `<div>${serverMessage}</div>`;
        if (availability) {
          html += '<br><b>Dataset availability:</b><br>';
          for (const k of Object.keys(availability)) {
            html += `${k}: ${availability[k]}<br>`;
          }
        }

        Swal.fire({
          icon: 'warning',
          title: t('processing_error_title'),
          html,
          confirmButtonText: t('ok_btn'),
          confirmButtonColor: 'var(--krishi-green)',
        });
        return;
      }

      const data = result.data;

      if (!data || (Array.isArray(data) && data.length === 0) || (data && data.error)) {
        setSmartLoader(prev => ({ ...prev, visible: false })); // Stop loader

        let errorMessage = t('no_data_avail_msg');
        let errorDetails = '';

        if (data && data.error) {
          errorMessage = data.error;
          if (errorMessage.includes('No cloud-free Landsat imagery')) {
            errorDetails = '<br><br><strong>Suggestions:</strong><br>• Try adjusting the date range<br>• Increase cloud filter tolerance<br>• Select a different area';
          } else if (errorMessage.includes('Date range too large')) {
            errorMessage = t('date_range_large_title');
            errorDetails = `<br><br>${t('date_range_large_short')}`;
          }
        }

        Swal.fire({
          icon: 'info',
          title: t('no_data_avail_title'),
          html: errorMessage + errorDetails,
          confirmButtonText: t('ok_btn'),
          confirmButtonColor: 'var(--krishi-green)',
        });
        return;
      }

      // Success Path
      setChartData(data);
      lastDailyFetchKeyRef.current = JSON.stringify({
        aoi: drawnAOI,
        start: effectiveStart,
        end: effectiveEnd,
        fieldId
      });

      try {
        const cropHealthData = {
          data: data,
          startDate: startDate,
          endDate: endDate,
          timestamp: new Date().toISOString()
        };
        localStorage.setItem('lastCropHealthData', JSON.stringify(cropHealthData));
        console.log('✅ Crop health data saved to localStorage');
      } catch (e) {
        console.warn('Failed to save crop health data to localStorage:', e);
      }

      if (data && data.length > 0) {
        const ndviValues = data.map(d => d.ndvi).filter(v => v !== null && !isNaN(v));
        if (ndviValues.length > 0) {
          const mean = ndviValues.reduce((a, b) => a + b, 0) / ndviValues.length;
          const sorted = [...ndviValues].sort((a, b) => a - b);
          const min = sorted[0];
          const max = sorted[sorted.length - 1];

          setNdviStats({
            mean,
            min,
            max,
            median: sorted[Math.floor(sorted.length / 2)],
            p25: sorted[Math.floor(sorted.length * 0.25)],
            p75: sorted[Math.floor(sorted.length * 0.75)],
            p10: sorted[Math.floor(sorted.length * 0.1)],
            p90: sorted[Math.floor(sorted.length * 0.9)],
            range: max - min,
            stdDev: Math.sqrt(ndviValues.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / ndviValues.length),
          });
        }
      }

      ensureRightPanelOpen();

      // Trigger DateCarousel refresh
      setDateCarouselKey(prev => prev + 1);

      // IMPORTANT: Stop the loader before showing the success alert
      setSmartLoader(prev => ({ ...prev, visible: false }));

      Swal.fire({
        title: t('analysis_complete_title'),
        html: `
          <div class="analysis-result-card">
            <div class="result-item">
              <div class="result-icon status"><i class="fas fa-check-circle"></i></div>
              <div class="result-content">
                <div class="result-label">${t('status_label')}</div>
                <div class="result-value">${t('status_analyzed_msg')}</div>
              </div>
            </div>
            <div class="result-item">
              <div class="result-icon points"><i class="fas fa-database"></i></div>
              <div class="result-content">
                <div class="result-label">${t('data_points_label')}</div>
                <div class="result-value">${data.length} ${t('records_retrieved')}</div>
              </div>
            </div>
            <div class="result-item">
              <div class="result-icon range"><i class="fas fa-calendar-alt"></i></div>
              <div class="result-content">
                <div class="result-label">${t('analysis_range_label')}</div>
                <div class="result-value">
                  ${formatDateDMY(effectiveStart)} 
                  <i class="fas fa-long-arrow-alt-right" style="margin: 0 8px; opacity: 0.4;"></i> 
                  ${formatDateDMY(effectiveEnd)}
                </div>
              </div>
            </div>
          </div>
        `,
        icon: 'success',
        confirmButtonText: t('explore_insights_btn'),
        buttonsStyling: false,
        customClass: {
          popup: 'premium-swal-popup',
          title: 'premium-swal-title',
          confirmButton: 'premium-swal-button'
        },
        showClass: {
          popup: 'animate__animated animate__zoomIn animate__faster'
        }
      });

    } catch (error) {
      console.error('Error fetching data:', error);
      setSmartLoader(prev => ({ ...prev, visible: false })); // Stop loader on error
      Swal.fire({
        icon: 'error',
        title: t('fetch_failed_title'),
        text: error.message || t('fetch_failed_msg'),
        confirmButtonText: t('ok_btn'),
        confirmButtonColor: 'var(--krishi-green)',
      });
    } finally {
      setLoadingState('isFetchingData', false);
    }
  }, [drawnAOI, startDate, endDate, activeField, setStartDate, setEndDate, fieldId, setLoadingState, notify, removeNotification, setChartData, setNdviStats, ensureRightPanelOpen]);

  // Auto-load daily time-series & stats silently when a layer is clicked
  const ensureDailyDataLoaded = useCallback(async (effectiveStart, effectiveEnd) => {
    if (!drawnAOI || !effectiveStart || !effectiveEnd) return;

    const fetchKey = JSON.stringify({
      aoi: drawnAOI,
      start: effectiveStart,
      end: effectiveEnd,
      fieldId
    });

    if (chartData && chartData.length > 0 && lastDailyFetchKeyRef.current === fetchKey) {
      return;
    }
    if (dailyFetchInFlightRef.current) return;

    const diffDays = Math.ceil((new Date(effectiveEnd) - new Date(effectiveStart)) / (1000 * 60 * 60 * 24));
    if (diffDays > 365) return;

    dailyFetchInFlightRef.current = true;
    setLoadingState('isFetchingData', true);
    try {
      const result = await fetchDailyData(drawnAOI, effectiveStart, effectiveEnd, fieldId);
      if (result.ok && Array.isArray(result.data) && result.data.length > 0) {
        const data = result.data;
        setChartData(data);
        lastDailyFetchKeyRef.current = fetchKey;

        const ndviValues = data.map(d => d.ndvi).filter(v => v !== null && !isNaN(v));
        if (ndviValues.length > 0) {
          const mean = ndviValues.reduce((a, b) => a + b, 0) / ndviValues.length;
          const sorted = [...ndviValues].sort((a, b) => a - b);
          const min = sorted[0];
          const max = sorted[sorted.length - 1];
          setNdviStats({
            mean,
            min,
            max,
            median: sorted[Math.floor(sorted.length / 2)],
            p25: sorted[Math.floor(sorted.length * 0.25)],
            p75: sorted[Math.floor(sorted.length * 0.75)],
            p10: sorted[Math.floor(sorted.length * 0.1)],
            p90: sorted[Math.floor(sorted.length * 0.9)],
            range: max - min,
            stdDev: Math.sqrt(ndviValues.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / ndviValues.length),
          });
        }
        setDateCarouselKey(prev => (prev > 0 ? prev : 1));
      }
    } catch (err) {
      console.warn('Auto-fetch daily analytics failed:', err);
    } finally {
      dailyFetchInFlightRef.current = false;
      setLoadingState('isFetchingData', false);
    }
  }, [drawnAOI, fieldId, chartData, setChartData, setNdviStats, setLoadingState]);

  // Handle layer change
  const handleLayerChange = useCallback(async (layer, specificDateOverride = null) => {
    if (!drawnAOI) {
      Swal.fire({
        icon: 'info',
        title: t('draw_area_first_title'),
        text: t('draw_area_first_msg'),
        confirmButtonText: t('ok_btn'),
        confirmButtonColor: 'var(--krishi-green)',
      });
      return;
    }

    if (!startDate || !endDate) {
      Swal.fire({
        icon: 'info',
        title: t('select_dates_first_title'),
        text: t('select_dates_first_msg'),
        confirmButtonText: t('ok_btn'),
        confirmButtonColor: 'var(--krishi-green)',
      });
      return;
    }

    // Special handling for 'weather' - no map layer to load
    if (layer === 'weather') {
      // Update current layer state so UI reflects selection, but don't fetch tiles
      if (!specificDateOverride) {
        setSelectedImageryDate(null);
        setCurrentLayerType(layer);
        ensureRightPanelOpen(); // Show analytics panel for weather too
        setDateCarouselKey(prev => (prev > 0 ? prev : 1));
        ensureDailyDataLoaded(startDate, endDate);
      }

      // Show confirmation toast
      Swal.fire({
        icon: 'success',
        title: t('weather_ready_title'),
        text: t('weather_ready_msg'),
        confirmButtonText: t('great_btn'),
        buttonsStyling: false,
        customClass: {
          popup: 'premium-swal-popup',
          title: 'premium-swal-title',
          confirmButton: 'premium-swal-button'
        },
        timer: 3000,
        timerProgressBar: true
      });

      return;
    }

    // Special handling for 'iot' - no satellite map layer to load
    if (layer === 'iot') {
      if (!specificDateOverride) {
        setSelectedImageryDate(null);
        setCurrentLayerType(layer);
        ensureRightPanelOpen(); // Show analytics panel for IoT too
      }

      Swal.fire({
        icon: 'success',
        title: t('iot_connected_title'),
        text: t('iot_connected_msg'),
        confirmButtonText: t('view_dashboard_btn'),
        buttonsStyling: false,
        customClass: {
          popup: 'premium-swal-popup',
          title: 'premium-swal-title',
          confirmButton: 'premium-swal-button'
        },
        timer: 2500,
        timerProgressBar: true
      });

      return;
    }


    // START SMART LOADER
    const layerLabel = layer === 'pca' && language !== 'hi' ? 'Crop Health' : getLayerDisplayName(layer);
    setSmartLoader({
      visible: true,
      title: `${t('loading_layer_prefix')}${layerLabel}${t('loading_layer_suffix')}`,
      messages: getLayerMessages()
    });
    setLoadingState('isFetchingLayer', true);

    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    abortControllerRef.current = new AbortController();
    const signal = abortControllerRef.current.signal;

    // Determine the date to use. If specificDateOverride is explicitly provided, use it.
    // Otherwise, preserve the currently selected date if one exists.
    const dateToUse = specificDateOverride !== null ? specificDateOverride : selectedImageryDate;

    if (specificDateOverride !== null) {
      setSelectedImageryDate(specificDateOverride);
    }
    setCurrentLayerType(layer);
    ensureRightPanelOpen();
    setDateCarouselKey(prev => (prev > 0 ? prev : 1));
    ensureDailyDataLoaded(startDate, endDate);

    const currentRequestId = Symbol('layer_request');
    layerRequestRef.current = currentRequestId;

    try {
      const isVraLayer = layer.startsWith('vra_');
      let tileData;

      if (isVraLayer) {
        const parameter = layer.replace('vra_', '');
        tileData = await fetchVraMap(drawnAOI, parameter, dateToUse, startDate, endDate, vraZones, signal);
      } else {
        tileData = dateToUse
          ? await fetchGeeTile(drawnAOI, layer, null, null, dateToUse, signal)
          : await fetchGeeTile(drawnAOI, layer, startDate, endDate, null, signal);
      }

      if (layerRequestRef.current !== currentRequestId) {
        console.log('Layer request was superseded, aborting map update.');
        return;
      }

      if (tileData.error) throw new Error(tileData.error);

      if (window.mapFunctions) {
        if (tileData.geojson) {
          window.mapFunctions.addVraZoneLayer(tileData.geojson, { opacity: opacity / 100 });
          setCurrentLayerType(layer);
          setLayerStats(tileData.geojson.stats || tileData.classes);
          const newLayerData = {
            url: null,
            geojson: tileData.geojson,
            type: layer,
            stats: tileData.geojson.stats || tileData.classes,
            date: { start: startDate, end: endDate, specific: specificDateOverride },
            opacity: opacity
          };
          currentTileDataRef.current = newLayerData;
          setCurrentLayerData(newLayerData);
        } else if (tileData.urlFormat) {
          window.mapFunctions.addTileLayer(tileData.urlFormat, {
            opacity: opacity / 100,
            maxZoom: 20,
            minZoom: 3,
          });

          setCurrentLayerType(layer);
          setLayerStats(tileData.stats || tileData.classes);

          const newLayerData = {
            url: tileData.urlFormat,
            type: layer,
            stats: tileData.stats || tileData.classes,
            date: { start: startDate, end: endDate, specific: specificDateOverride },
            opacity: opacity
          };
          currentTileDataRef.current = newLayerData;
          setCurrentLayerData(newLayerData);
        } else {
          throw new Error('No valid map data returned from server');
        }
      } else {
        throw new Error('Map functions not initialized');
      }

    } catch (error) {
      if (error.name === 'AbortError') {
        console.log(`Fetch for layer ${layer} was aborted.`);
        return;
      }

      console.error('Error loading layer:', error);

      // Customize error for LST/CWSI when no Landsat data is found
      if ((layer === 'lst' || layer === 'cwsi') && error.message && error.message.includes('No Landsat imagery found')) {
        Swal.fire({
          icon: 'info',
          title: t('no_data_avail_title'),
          confirmButtonText: t('ok_btn'),
          confirmButtonColor: 'var(--krishi-green)',
        });
      } else {
        Swal.fire({
          icon: 'error',
          title: t('layer_load_failed_title'),
          text: error.message || t('layer_load_failed_msg'),
          confirmButtonText: t('ok_btn'),
          confirmButtonColor: 'var(--krishi-green)',
        });
      }
    } finally {
      // if (notifId) removeNotification(notifId);
      // Only hide loader and set fetching layer to false if this was the latest request
      if (layerRequestRef.current === currentRequestId) {
        setSmartLoader(prev => ({ ...prev, visible: false })); // Hide loader
        setLoadingState('isFetchingLayer', false);
      }
    }
  }, [drawnAOI, startDate, endDate, opacity, setLoadingState, notify, removeNotification, selectedImageryDate, vraZones, ensureDailyDataLoaded]);

  // Auto-refresh the map layer instantly when the user changes the number of zones
  useEffect(() => {
    if (drawnAOI && selectedLayer && selectedLayer.startsWith('vra_')) {
      handleLayerChange(selectedLayer, selectedImageryDate);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vraZones]);

  const handleClearMap = useCallback(() => {
    clearAllData(true);
    setCurrentLayerType(null);
    setLayerStats(null);
    setShowCalendar(false);
    setDateCarouselKey(0); // Reset carousel
    lastDailyFetchKeyRef.current = null;
    if (window.mapFunctions) {
      window.mapFunctions.clearAllLayers();
    }
    Swal.fire({
      icon: 'success',
      title: t('workspace_reset_title'),
      text: t('workspace_reset_msg'),
      timer: 2000,
      showConfirmButton: false,
      customClass: {
        popup: 'premium-swal-popup',
        title: 'premium-swal-title'
      }
    });
  }, [clearAllData]);

  // Handle vector upload
  const handleVectorUpload = useCallback((file, onSuccess) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        let geojsonData;
        if (file.name.endsWith('.kml')) {
          Swal.fire({
            icon: 'info',
            title: t('kml_support_title'),
            text: t('kml_support_msg'),
            confirmButtonText: t('ok_btn'),
            confirmButtonColor: 'var(--krishi-green)',
          });
          return;
        } else {
          geojsonData = JSON.parse(e.target.result);
        }
        let featureToUse = null;
        if (geojsonData.type === 'FeatureCollection' && geojsonData.features && geojsonData.features.length > 0) {
          featureToUse = geojsonData.features[0];
        } else if (geojsonData.type === 'Feature') {
          featureToUse = geojsonData;
        } else if (geojsonData.geometry) {
          featureToUse = geojsonData;
        }
        if (featureToUse) {
          setDrawnAOI(featureToUse);
        }
        onSuccess({ name: file.name });
        Swal.fire({
          icon: 'success',
          title: t('file_uploaded_title'),
          text: `${file.name} ${t('file_loaded_suffix')}`,
          confirmButtonColor: 'var(--krishi-green)',
          timer: 2000,
          showConfirmButton: false,
        });
      } catch (error) {
        Swal.fire({
          icon: 'error',
          title: t('invalid_file_title'),
          text: t('invalid_file_msg'),
          confirmButtonText: t('ok_btn'),
          confirmButtonColor: 'var(--krishi-green)',
        });
      }
    };
    reader.onerror = () => {
      Swal.fire({
        icon: 'error',
        title: t('read_error_title'),
        text: t('read_error_msg'),
        confirmButtonText: t('ok_btn'),
        confirmButtonColor: 'var(--krishi-green)',
      });
    };
    reader.readAsText(file);
  }, [setDrawnAOI]);

  // Handle generate calendar
  const handleGenerateCalendar = useCallback(async () => {
    if (!drawnAOI) {
      Swal.fire({
        icon: 'warning',
        title: t('no_area_selected_title'),
        text: t('no_area_selected_msg'),
        confirmButtonText: t('ok_btn'),
        confirmButtonColor: 'var(--krishi-green)',
      });
      return;
    }
    if (!startDate || !endDate) {
      Swal.fire({
        icon: 'warning',
        title: t('select_dates_title'),
        text: t('select_dates_msg'),
        confirmButtonText: t('ok_btn'),
        confirmButtonColor: 'var(--krishi-green)',
      });
      return;
    }
    setLoadingState('isGeneratingCalendar', true);
    // const notifId = notify('Generating Irrigation Calendar...', 'info', null);
    setSmartLoader({
      visible: true,
      title: t('generating_calendar_title'),
      messages: getIrrigationMessages()
    });

    try {
      const calendarResponse = await fetchIrrigationCalendar(drawnAOI, startDate, endDate, fieldId);
      if (calendarResponse.error) {
        throw new Error(calendarResponse.error);
      }
      setIrrigationCalendar(calendarResponse);
      localStorage.setItem('lastIrrigationCalendar', JSON.stringify(calendarResponse));
      setShowCalendar(true);
      // notify('Calendar Generated!', 'success');
      // removeNotification(notifId);
    } catch (error) {
      Swal.fire({
        icon: 'error',
        title: t('generation_failed_title'),
        text: error.message || t('calendar_failed_msg'),
        confirmButtonText: t('ok_btn'),
        confirmButtonColor: 'var(--krishi-green)',
      });
    } finally {
      // if (notifId) removeNotification(notifId);
      setSmartLoader(prev => ({ ...prev, visible: false }));
      setLoadingState('isGeneratingCalendar', false);
    }
  }, [drawnAOI, startDate, endDate, setLoadingState, notify, removeNotification, setIrrigationCalendar]);

  // View existing calendar
  const handleViewCalendar = useCallback(() => {
    setShowCalendar(true);
  }, []);

  // Helper to calculate series metrics
  const calculateMetrics = (data) => {
    if (!data || data.length === 0) return {};
    const metrics = {};
    const keys = ['ndvi', 'savi', 'evi', 'lai', 'kc', 'pca', 'cwsi', 'cwr_mm', 'lst_c', 'etc_mm', 'soilmoisture_mm', 'deltas_mm'];
    keys.forEach(key => {
      const values = data.map(d => d[key]).filter(v => v !== null && !isNaN(v));
      if (values.length > 0) {
        const sum = values.reduce((a, b) => a + b, 0);
        const mean = sum / values.length;
        const sorted = [...values].sort((a, b) => a - b);
        const min = sorted[0];
        const max = sorted[sorted.length - 1];
        let reportKey = key;
        if (key === 'cwr_mm') reportKey = 'cwr';
        if (key === 'lst_c') reportKey = 'lst';
        if (key === 'etc_mm') reportKey = 'etc';
        if (key === 'soilmoisture_mm') reportKey = 'soilmoisture';
        if (key === 'deltas_mm') reportKey = 'deltas';
        metrics[reportKey] = {
          mean: mean,
          min: min,
          max: max,
          stdDev: Math.sqrt(values.reduce((s, v) => s + Math.pow(v - mean, 2), 0) / values.length)
        };
      }
    });
    return metrics;
  };

  // Handle generate report
  const handleGenerateReport = useCallback(async () => {
    if (!drawnAOI) {
      Swal.fire({
        icon: 'warning',
        title: t('no_data_title'),
        text: t('no_data_fetch_first_msg'),
        confirmButtonText: t('ok_btn'),
        confirmButtonColor: 'var(--krishi-green)',
      });
      return;
    }
    if (!chartData || chartData.length === 0) {
      Swal.fire({
        icon: 'warning',
        title: t('no_data_title'),
        text: t('no_data_report_msg'),
        confirmButtonColor: 'var(--krishi-green)',
      });
      return;
    }

    // Step 1: Prompt user for Report Type (Report-2 vs Detailed)
    const { value: reportChoice } = await Swal.fire({
      title: t('select_report_format'),
      html: `
        <div style="text-align: left; padding: 4px;">
          <p style="font-size: 13px; color: #64748b; margin-bottom: 12px;">${t('select_report_subtitle')}</p>
          <label style="display: flex; align-items: flex-start; gap: 10px; margin-bottom: 10px; cursor: pointer; padding: 10px; border: 1.5px solid #22c55e; border-radius: 8px; background: #f0fdf4;">
            <input type="radio" name="swal_report_choice" value="short" checked style="margin-top: 3px;" />
            <div>
              <strong style="color: #15803d; font-size: 14px;">${t('quick_report_title')}</strong>
              <div style="font-size: 12px; color: #475569;">${t('quick_report_desc')}</div>
            </div>
          </label>
          <label style="display: flex; align-items: flex-start; gap: 10px; cursor: pointer; padding: 10px; border: 1.5px solid #cbd5e1; border-radius: 8px; background: #f8fafc;">
            <input type="radio" name="swal_report_choice" value="detailed" style="margin-top: 3px;" />
            <div>
              <strong style="color: #334155; font-size: 14px;">${t('detailed_report_title')}</strong>
              <div style="font-size: 12px; color: #475569;">${t('detailed_report_desc')}</div>
            </div>
          </label>
        </div>
      `,
      focusConfirm: false,
      showCancelButton: true,
      confirmButtonText: t('generate_report'),
      confirmButtonColor: 'var(--krishi-green)',
      cancelButtonText: t('cancel_btn'),
      preConfirm: () => {
        const sel = document.querySelector('input[name="swal_report_choice"]:checked');
        return sel ? sel.value : 'short';
      }
    });

    if (!reportChoice) {
      return; // User cancelled
    }

    setLoadingState('isGeneratingReport', true);
    // const notifId = notify('Generating PDF Report...', 'info', null);
    setSmartLoader({
      visible: true,
      title: reportChoice === 'short' ? t('generating_short_report') : t('generating_full_report'),
      messages: getReportMessages()
    });

    try {
      let currentCalendar = irrigationCalendar;
      if (!currentCalendar) {
        try {
          const calendarResponse = await fetchIrrigationCalendar(drawnAOI, startDate, endDate, fieldId);
          if (!calendarResponse.error) {
            currentCalendar = calendarResponse;
            setIrrigationCalendar(calendarResponse);
            localStorage.setItem('lastIrrigationCalendar', JSON.stringify(calendarResponse));
          }
        } catch (e) {
          console.warn("Could not fetch irrigation calendar for report:", e);
        }
      }
      const computedMetrics = calculateMetrics(chartData);
      const reportPayload = {
        aoi: drawnAOI,
        start_date: startDate,
        end_date: endDate,
        series: chartData,
        irrigation_calendar: currentCalendar?.calendar || [],
        irrigation_summary: currentCalendar?.summary || {},
        metrics: computedMetrics,
        language: language || 'en',
        crop_name: activeField?.cropName || activeField?.crop_name || 'General Crop',
        crop_type: activeField?.cropType || activeField?.crop_type || '',
        sowing_date: activeField?.sowingDate || activeField?.sowing_date || '',
        harvesting_date: activeField?.harvestingDate || activeField?.harvesting_date || '',
        field_name: activeField?.name || '',
        village: activeField?.village || '',
        district: activeField?.district || '',
        area_ha: activeField?.areaHectares ? parseFloat(activeField.areaHectares) : (activeField?.area_hectares ? parseFloat(activeField.area_hectares) : 0),
        location: [activeField?.village, activeField?.district]
          .filter(v => v && !/^n\/?a$/i.test(String(v).trim()))
          .join(', '),
        field_info: activeField || null,
        backend_url: BASE_URL,
        report_version: reportChoice === 'short' ? 'report-2' : 'legacy',
        include_technical_page: true,
        selected_zonal_layers: (selectedLayer && selectedLayer.startsWith('vra_')) ? [selectedLayer] : [],
      };
      const blob = await generateReport(reportPayload);
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      const filePrefix = reportChoice === 'short' ? 'KrishiZest_AI_Advisory_Report' : 'KrishiZest_Full_Report';
      link.download = `${filePrefix}_${startDate}_to_${endDate}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      // notify('Report Downloaded!', 'success');
      // removeNotification(notifId);
    } catch (error) {
      Swal.fire({
        icon: 'error',
        title: t('report_failed_title'),
        text: error.message || t('report_failed_msg'),
        confirmButtonText: t('ok_btn'),
        confirmButtonColor: 'var(--krishi-green)',
      });
    } finally {
      // if (notifId) removeNotification(notifId);
      setSmartLoader(prev => ({ ...prev, visible: false }));
      setLoadingState('isGeneratingReport', false);
    }
  }, [drawnAOI, startDate, endDate, chartData, irrigationCalendar, setLoadingState, notify, removeNotification, setIrrigationCalendar, language, activeField, selectedLayer]);

  // Getter for Sidebar
  const getCurrentLayerInfo = useCallback(() => {
    if (activeMapTab === 'drone' && droneLayer) {
      return {
        url: droneLayer.imageUrl,
        type: droneLayer.type === 'ndvi' ? 'drone_ndvi' : (droneLayer.type === 'lst' ? 'drone_lst' : 'drone'),
        bounds: droneLayer.bounds,
        stats: droneLayer.stats,
        opacity: opacity
      };
    }
    if (!currentTileDataRef.current) return null;
    return {
      ...currentTileDataRef.current,
      opacity: opacity
    };
  }, [opacity, activeMapTab, droneLayer]);

  // Handle comparison view
  const handleCompare = useCallback((selectedLayers) => {
    if (!drawnAOI) {
      Swal.fire({
        icon: 'warning',
        title: t('missing_aoi_title'),
        text: t('draw_area_map_first_msg'),
        confirmButtonText: t('ok_btn'),
        confirmButtonColor: 'var(--krishi-green)',
      });
      return;
    }
    setComparisonLayers(selectedLayers);
    setShowComparison(true);
  }, [drawnAOI]);

  return (
    <div className="app">
      <NotificationContainer />
      <LoadingOverlay />

      {/* --- SMART LOADER ADDED HERE --- */}
      <SmartLoader
        visible={smartLoader.visible}
        title={smartLoader.title}
        messages={smartLoader.messages}
      />

      <Header onLocationSelect={handleLocationSelect} />

      <div className={`main-container ${!isSidebarOpen ? 'sidebar-collapsed' : ''}`}>
        {/* Left Sidebar - Only visible in Satellite Map Analysis Mode */}
        {activeModule === 'satellite' && (
          <Sidebar
            onFetchData={handleFetchData}
            onLayerChange={handleLayerChange}
            onClearMap={handleClearMap}
            onVectorUpload={handleVectorUpload}
            onGenerateCalendar={handleGenerateCalendar}
            onViewCalendar={handleViewCalendar}
            onGenerateReport={handleGenerateReport}
            onQueryCurrentLayer={getCurrentLayerInfo}
            onCompare={handleCompare}
          />
        )}

        <section className="workspace" style={{ display: 'flex', flexDirection: 'row', width: '100%', height: '100%', position: 'relative', overflow: 'hidden' }}>
          {/* Main Map Panel - Standard size in satellite, dynamic split-width in IoT Telemetry mode */}
          <div className="main-panel" style={{ flex: activeModule === 'satellite' ? 1 : `0 0 ${splitWidth}%`, width: activeModule === 'satellite' ? 'auto' : `${splitWidth}%`, position: 'relative', height: '100%', transition: isResizingRef.current ? 'none' : 'all 0.1s ease' }}>
            <MapComponent
              onAOICreated={handleAOICreated}
              onLocationSelect={handleLocationSelectSetup}
              fieldId={fieldId}
            />

            {/* Date Carousel - Only in satellite mode */}
            {activeModule === 'satellite' && currentLayerType && currentLayerType !== 'iot' && drawnAOI && dateCarouselKey > 0 && (
              <DateCarousel
                key={dateCarouselKey}
                onDateSelect={(date) => {
                  setSelectedImageryDate(date);
                  if (currentLayerType) {
                    handleLayerChange(currentLayerType, date);
                  }
                }}
              />
            )}

            {/* Map Legend - Only in satellite mode */}
            {activeModule === 'satellite' && (
              activeMapTab === 'drone' && droneLayer ? (
                <MapLegend
                  layerType={droneLayer.type === 'ndvi' ? 'drone_ndvi' : (droneLayer.type === 'lst' ? 'drone_lst' : 'drone')}
                  stats={droneLayer.stats}
                />
              ) : (
                currentLayerType && <MapLegend layerType={currentLayerType} stats={layerStats} />
              )
            )}

            {/* Irrigation Calendar Panel - Only in satellite mode */}
            {activeModule === 'satellite' && showCalendar && irrigationCalendar && (
              <IrrigationCalendarPanel onClose={() => setShowCalendar(false)} />
            )}
          </div>

          {/* Dynamic Resizer Bar - Only visible in IoT active telemetry split screen mode */}
          {activeModule === 'iot' && (
            <div
              className="iot-split-resizer"
              onMouseDown={startResizing}
              style={{
                width: '6px',
                cursor: 'col-resize',
                background: 'rgba(226, 232, 240, 0.8)',
                borderLeft: '1px solid rgba(203, 213, 225, 0.6)',
                borderRight: '1px solid rgba(203, 213, 225, 0.6)',
                zIndex: 100,
                alignSelf: 'stretch',
                transition: 'all 0.2s',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
              onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--krishi-green, #00c853)'; }}
              onMouseLeave={(e) => { e.currentTarget.style.background = 'rgba(226, 232, 240, 0.8)'; }}
            >
              <div style={{ width: '2px', height: '20px', background: '#94a3b8', borderRadius: '1px' }}></div>
            </div>
          )}

          {/* Right Panel - Dynamic rendering */}
          {activeModule === 'satellite' ? (
            <AnalyticsSidebar />
          ) : (
            /* --- NEXT LEVEL SPLIT WORKSPACE: IoT Dashboard right alongside the Map --- */
            <div className="iot-split-panel" style={{ flex: `0 0 ${100 - splitWidth}%`, width: `${100 - splitWidth}%`, background: 'var(--bg-light, #f8fafc)', display: 'flex', flexDirection: 'column', height: '100%', overflowY: 'auto', padding: '16px', boxSizing: 'border-box', transition: isResizingRef.current ? 'none' : 'all 0.1s ease' }}>
              <div style={{ background: 'white', borderRadius: '16px', boxShadow: '0 4px 12px rgba(0,0,0,0.05)', padding: '8px', minHeight: '100%' }}>
                <IoTSensorPanel panelWidth={(window.innerWidth * (100 - splitWidth) / 100) - 60} setPanelWidth={() => { }} />
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Comparison View */}
      {showComparison && (
        <ComparisonView
          layers={comparisonLayers}
          onClose={() => setShowComparison(false)}
          drawnAOI={drawnAOI}
          startDate={startDate}
          endDate={endDate}
        />
      )}
    </div>
  );
}

function FieldAnalysis() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}

export default FieldAnalysis;