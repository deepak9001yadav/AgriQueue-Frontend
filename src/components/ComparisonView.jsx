import { useEffect, useRef, useState, useCallback } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import './ComparisonView.css';
import { fetchGeeTile, fetchVraMap } from '../utils/api';
import { t } from '../utils/translations';
import { getLayerDisplayName } from '../utils/layerConstants';
import { layerLegendsHi } from './MapLegend';
import { useApp } from '../context/AppContext';

const LAYER_OPTIONS = [
    { value: 'rgb', label: 'FCC' },
    { value: 'ndvi', label: 'NDVI' },
    { value: 'savi', label: 'SAVI' },
    { value: 'cwsi', label: 'CWSI' },
    { value: 'lst', label: 'LST' },
    { value: 'lai', label: 'LAI' },
    { value: 'kc', label: 'Kc' },
    { value: 'etc', label: 'ETc' },
    { value: 'irrigation_need', label: 'Irrigation Need' },
    { value: 'vra_ndvi', label: 'NDVI Zonal Map' },
    { value: 'vra_savi', label: 'SAVI Zonal Map' },
    { value: 'vra_cwsi', label: 'CWSI Zonal Map' },
    { value: 'vra_lai', label: 'LAI Zonal Map' },
    { value: 'vra_lst', label: 'LST Zonal Map' },
    { value: 'vra_etc', label: 'ETc Zonal Map' },
    { value: 'vra_irrigation_need', label: 'Irrigation Need Zonal Map' },
    { value: 'vra_soilmoisture', label: 'Soil Moisture Zonal Map' },
    { value: 'vra_irrigation', label: 'Irrigation Zonal Map' },
    { value: 'vra_kc', label: 'Kc Zonal Map' },
    { value: 'pca', label: 'Crop Health' },
    { value: 'vra_pca', label: 'Crop Health Zonal Map' },
    { value: 'drone', label: 'Drone RGB' },
    { value: 'drone_ndvi', label: 'Drone NDVI' },
    { value: 'drone_lst', label: 'Drone LST' },
];

const layerLegends = {
    ndvi: {
        title: 'NDVI (Crop Health)',
        items: [
            { color: '#006400', label: 'Very Dense (> 0.8)' },
            { color: '#228B22', label: 'Dense (0.6 - 0.8)' },
            { color: '#32CD32', label: 'Moderate (0.4 - 0.6)' },
            { color: '#FFD700', label: 'Sparse (0.2 - 0.4)' },
            { color: '#8B4513', label: 'Bare/Stress (< 0.2)' },
        ],
    },
    savi: {
        title: 'SAVI',
        items: [
            { color: '#006400', label: 'High (> 0.75)' },
            { color: '#32CD32', label: 'Moderate (0.5 - 0.75)' },
            { color: '#FFFF00', label: 'Low (0.25 - 0.5)' },
            { color: '#8B4513', label: 'Very Low (< 0.25)' },
        ],
    },
    evi: {
        title: 'EVI (Enhanced Vegetation Index)',
        items: [
            { color: '#006400', label: 'Very High (> 0.7)' },
            { color: '#00FF00', label: 'High (0.5 - 0.7)' },
            { color: '#7FFF00', label: 'Moderate (0.3 - 0.5)' },
            { color: '#FFFF00', label: 'Low (0.1 - 0.3)' },
            { color: '#F4A460', label: 'Very Low (0 - 0.1)' },
            { color: '#8B4513', label: 'Bare (< 0)' },
        ],
    },
    cwsi: {
        title: 'CWSI (Water Stress)',
        items: [
            { color: '#FF0000', label: 'Severe (> 0.6)' },
            { color: '#FF6666', label: 'High Stress (0.4 - 0.6)' },
            { color: '#FFFF00', label: 'Moderate (0.3 - 0.4)' },
            { color: '#87CEEB', label: 'Low Stress (0.15 - 0.3)' },
            { color: '#0000FF', label: 'No Stress (< 0.15)' },
        ],
    },
    lst: {
        title: 'Temperature (°C)',
        items: [
            { color: '#8B0000', label: '> 47°C (Hot)' },
            { color: '#FF4500', label: '37 - 47°C' },
            { color: '#FFA500', label: '27 - 37°C' },
            { color: '#FFFF00', label: '17 - 27°C' },
            { color: '#00FFFF', label: '7 - 17°C' },
            { color: '#0000FF', label: '< 7°C (Cool)' },
        ],
    },
    lai: {
        title: 'LAI (Leaf Area Index)',
        items: [
            { color: '#006400', label: 'High (> 4.5)' },
            { color: '#228B22', label: 'Moderate (3 - 4.5)' },
            { color: '#32CD32', label: 'Low (1.5 - 3)' },
            { color: '#FFD700', label: 'Very Low (0.5 - 1.5)' },
            { color: '#964B00', label: 'Minimal (< 0.5)' },
        ],
    },
    kc: {
        title: 'Kc (Crop Coefficient)',
        items: [
            { color: '#00FF00', label: 'Very High (> 1.2)' },
            { color: '#7FFF00', label: 'High (1.0 - 1.2)' },
            { color: '#FFFF00', label: 'Moderate (0.6 - 1.0)' },
            { color: '#FF7F00', label: 'Low (0.3 - 0.6)' },
            { color: '#FF0000', label: 'Initial (< 0.3)' },
        ],
    },
    etc: {
        title: 'ETc (mm/day)',
        items: [
            { color: '#2C7BB6', label: 'Very Low (< 2)' },
            { color: '#ABD9E9', label: 'Low (2 - 4)' },
            { color: '#FFFFBF', label: 'Mod (4 - 6)' },
            { color: '#FDAE61', label: 'High-Mod (6 - 8)' },
            { color: '#D7191C', label: 'High (> 8)' },
        ],
    },
    irrigation_need: {
        title: 'Irrigation Need (mm/day)',
        items: [
            { color: '#990000', label: 'High (> 5)' },
            { color: '#FF3300', label: 'Medium (3 - 5)' },
            { color: '#FF9900', label: 'Low-Med (1 - 3)' },
            { color: '#FFCC00', label: 'Low (< 1)' },
            { color: '#808080', label: 'Minimal/None' },
        ],
    },
    vra_ndvi: {
        title: 'Crop Health (NDVI)',
        items: [
            { color: '#00441b', label: 'Highest' },
            { color: '#238b45', label: 'High' },
            { color: '#74c476', label: 'Moderate' },
            { color: '#c7e9c0', label: 'Low' },
            { color: '#f7fcf5', label: 'Lowest' },
        ],
    },
    vra_savi: {
        title: 'SAVI',
        items: [
            { color: '#00441b', label: 'Highest' },
            { color: '#238b45', label: 'High' },
            { color: '#74c476', label: 'Moderate' },
            { color: '#c7e9c0', label: 'Low' },
            { color: '#f7fcf5', label: 'Lowest' },
        ],
    },
    vra_lai: {
        title: 'Leaf Area Index',
        items: [
            { color: '#00441b', label: 'Highest' },
            { color: '#238b45', label: 'High' },
            { color: '#74c476', label: 'Moderate' },
            { color: '#c7e9c0', label: 'Low' },
            { color: '#f7fcf5', label: 'Lowest' },
        ],
    },
    vra_cwsi: {
        title: 'Water Stress (CWSI)',
        items: [
            { color: '#E57373', label: 'Severe Stress' },
            { color: '#FFB74D', label: 'High Stress' },
            { color: '#FFFF8D', label: 'Moderate' },
            { color: '#4FC3F7', label: 'Low Stress' },
            { color: '#81D4FA', label: 'No Stress' },
        ],
    },
    vra_irrigation_need: {
        title: 'Irrigation Need',
        items: [
            { color: '#08306b', label: 'Highest Need' },
            { color: '#2171b5', label: 'High Need' },
            { color: '#6baed6', label: 'Moderate' },
            { color: '#c6dbef', label: 'Low Need' },
            { color: '#f7fbff', label: 'Minimal' },
        ],
    },
    vra_kc: {
        title: 'Crop Coefficient (Kc)',
        items: [
            { color: '#004529', label: 'Highest' },
            { color: '#238443', label: 'High' },
            { color: '#78C679', label: 'Moderate' },
            { color: '#D9F0A3', label: 'Low' },
            { color: '#FFFFE5', label: 'Lowest' },
        ],
    },
    vra_soilmoisture: {
        title: 'Soil Moisture',
        items: [
            { color: '#08306b', label: 'Highest' },
            { color: '#2171b5', label: 'High' },
            { color: '#6baed6', label: 'Moderate' },
            { color: '#c6dbef', label: 'Low' },
            { color: '#f7fbff', label: 'Lowest' },
        ],
    },
    vra_lst: {
        title: 'Temperature (LST)',
        items: [
            { color: '#bd0026', label: 'Hottest' },
            { color: '#f03b20', label: 'Hot' },
            { color: '#feb24c', label: 'Moderate' },
            { color: '#ffeda0', label: 'Cool' },
            { color: '#ffffcc', label: 'Coolest' },
        ],
    },
    vra_etc: {
        title: 'Evapotranspiration (ETc)',
        items: [
            { color: '#54278f', label: 'Highest' },
            { color: '#756bb1', label: 'High' },
            { color: '#9e9ac8', label: 'Moderate' },
            { color: '#c6dbef', label: 'Low' },
            { color: '#f7fcfd', label: 'Lowest' },
        ],
    },
    vra_irrigation: {
        title: 'VRA Irrigation Map',
        items: [
            { color: '#FF0000', label: 'Urgent Irrigation' },
            { color: '#FFFF00', label: 'Moderate Irrigation' },
            { color: '#00FF00', label: 'No Irrigation' },
        ],
    },
    soilmoisture: {
        title: 'Soil Moisture (%)',
        items: [
            { color: 'blue', label: 'Very High' },
            { color: 'darkgreen', label: 'High' },
            { color: 'lightgreen', label: 'Moderate' },
            { color: 'yellow', label: 'Low' },
            { color: 'brown', label: 'Very Low' },
        ],
    },
    pca: {
        title: 'Crop Health',
        items: [
            { color: '#1a9850', label: 'Very High Vigor' },
            { color: '#91cf60', label: 'High Vigor' },
            { color: '#d9ef8b', label: 'Moderate-High' },
            { color: '#fee08b', label: 'Moderate-Low' },
            { color: '#fc8d59', label: 'Low Vigor' },
            { color: '#d73027', label: 'Very Low / Stress' },
        ],
    },
    vra_pca: {
        title: 'Crop Health Management Zones',
        items: [
            { color: '#00441b', label: 'Zone 5 (Highest Potential)' },
            { color: '#238b45', label: 'Zone 4 (High Potential)' },
            { color: '#74c476', label: 'Zone 3 (Moderate)' },
            { color: '#c7e9c0', label: 'Zone 2 (Low Potential)' },
            { color: '#f7fcf5', label: 'Zone 1 (Lowest/Monitor)' },
        ],
    },
    rgb: { items: [{ color: '#FF0000', label: 'Veg' }, { color: '#00FFFF', label: 'Water' }, { color: '#808080', label: 'Bare' }] },
    drone_ndvi: {
        title: 'Drone NDVI',
        items: [
            { color: '#006400', label: 'Dense Vegetation (>0.8)' },
            { color: '#228B22', label: 'Good Vegetation (0.6 - 0.8)' },
            { color: '#7FFF00', label: 'Moderate Vegetation (0.4 - 0.6)' },
            { color: '#FFD700', label: 'Sparse Vegetation (0.2 - 0.4)' },
            { color: '#8B4513', label: 'Bare Soil / Poor (<0.2)' },
        ],
    },
    drone_lst: {
        title: 'Drone LST',
        items: [
            { color: '#8B0000', label: 'Hot (> 40°C)' },
            { color: '#FF4500', label: '35 - 40°C' },
            { color: '#FFA500', label: '30 - 35°C' },
            { color: '#FFFF00', label: '25 - 30°C' },
            { color: '#00FFFF', label: '20 - 25°C' },
            { color: '#0000FF', label: 'Cool (< 20°C)' },
        ],
    }
};

function ComparisonView({ layers, onClose, drawnAOI, startDate: globalStart, endDate: globalEnd }) {
    const { droneLayer, language } = useApp();
    const mapsRef = useRef([]);
    const containerRef = useRef(null);
    const [paneConfigs, setPaneConfigs] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [paneLoadings, setPaneLoadings] = useState({});

    // Initialize state from props
    useEffect(() => {
        if (!layers || layers.length < 2) return;

        // Map layers prop to config state with defaults
        const initialConfigs = layers.map(l => ({
            ...l,
            // Ensure we have a date, fallback to global props
            date: l.date || { start: globalStart, end: globalEnd },
            // Ensure opacity
            opacity: l.opacity !== undefined ? l.opacity : 100,
            highContrast: false // Default
        }));
        setPaneConfigs(initialConfigs);
    }, [layers, globalStart, globalEnd]);

    // Initialize Maps once state is ready
    useEffect(() => {
        if (paneConfigs.length === 0) return;

        const timer = setTimeout(() => {
            initializeMaps();
        }, 100);

        return () => {
            clearTimeout(timer);
            cleanup();
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [paneConfigs.length]); // Only run when count changes (init)

    const cleanup = () => {
        mapsRef.current.forEach(mapInst => {
            if (mapInst && mapInst.remove) {
                mapInst.remove();
            }
        });
        mapsRef.current = [];
    };

    const initializeMaps = async () => {
        setIsLoading(true);
        cleanup(); // Ensure clean slate

        const mapPromises = paneConfigs.map(async (config, index) => {
            const mapId = `comp-map-${index}`;
            const mapElement = document.getElementById(mapId);

            if (!mapElement) return null;

            // Init Map
            const compMap = L.map(mapId, {
                zoomControl: index === 0,
                attributionControl: index === paneConfigs.length - 1,
                zoomSnap: 0.5 // Smoother zoom sync
            });

            // Base Layer
            L.tileLayer('https://{s}.google.com/vt/lyrs=y&x={x}&y={y}&z={z}', {
                maxZoom: 22,
                subdomains: ['mt0', 'mt1', 'mt2', 'mt3']
            }).addTo(compMap);

            // Fit Bounds & Draw AOI Outline
            if (drawnAOI) {
                const aoiLayer = L.geoJSON(drawnAOI, {
                    style: {
                        color: '#ffffff',
                        weight: 2,
                        fillOpacity: 0,
                        opacity: 0.8
                    }
                });
                aoiLayer.addTo(compMap);
                const bounds = aoiLayer.getBounds();
                if (bounds.isValid()) {
                    compMap.fitBounds(bounds, { padding: [10, 10] });
                }
            } else {
                compMap.setView([20.59, 78.96], 5);
            }

            // Scale control
            L.control.scale({
                position: 'topleft',
                metric: true,
                imperial: false,
                maxWidth: 120
            }).addTo(compMap);

            // Load Layer
            await updateOneMapLayer(compMap, config, index);

            // Invalidate size
            setTimeout(() => {
                compMap.invalidateSize();
            }, 200);

            return compMap;
        });

        const maps = await Promise.all(mapPromises);
        mapsRef.current = maps.filter(m => m !== null);

        if (mapsRef.current.length > 1) {
            setupMultiMapSync(mapsRef.current);
        }

        setIsLoading(false);
    };

    const updateOneMapLayer = async (mapInst, config, index) => {
        if (!mapInst || !config) return;

        // Remove existing overlay if any
        if (mapInst._overlayLayer) {
            mapInst.removeLayer(mapInst._overlayLayer);
            mapInst._overlayLayer = null;
        }

        // Handle Drone Layer as ImageOverlay
        if (config.type && config.type.startsWith('drone')) {
            const imageUrl = config.url || (droneLayer && droneLayer.imageUrl);
            const bounds = config.bounds || (droneLayer && droneLayer.bounds);
            if (imageUrl && bounds) {
                const leafletBounds = [
                    [bounds[0], bounds[1]],
                    [bounds[2], bounds[3]]
                ];
                const layer = L.imageOverlay(imageUrl, leafletBounds, {
                    opacity: config.opacity / 100,
                    zIndex: 1050,
                    crossOrigin: true
                });
                layer.addTo(mapInst);
                mapInst._overlayLayer = layer;

                // Center/fit map on drone image bounds
                mapInst.fitBounds(leafletBounds, { padding: [10, 10] });
            } else {
                console.warn("Drone layer data missing for comparison map!");
            }
            return;
        }

        let url = config.url;

        // If no URL (or changed parameters require new fetch), fetch it
        if (!url) {
            if (index !== undefined) {
                setPaneLoadings(prev => ({ ...prev, [index]: true }));
            }
            try {
                // Determine VRA or GEE fetch
                let tileData;
                if (config.type.startsWith('vra_')) {
                    const parameter = config.type.replace('vra_', '');
                    tileData = await fetchVraMap(drawnAOI, parameter, null, config.date.start, config.date.end);
                } else {
                    tileData = await fetchGeeTile(drawnAOI, config.type, config.date.start, config.date.end);
                }
                if (tileData.error) throw new Error(tileData.error);
                url = tileData.urlFormat;

                // Save URL back into config so it caches
                if (index !== undefined) {
                    setPaneConfigs(prev => prev.map((c, idx) => idx === index ? { ...c, url: tileData.urlFormat } : c));
                }
            } catch (err) {
                console.error("Comparison load error:", err);
                return; // Fail gracefully
            } finally {
                if (index !== undefined) {
                    setPaneLoadings(prev => ({ ...prev, [index]: false }));
                }
            }
        }

        if (url) {
            const layer = L.tileLayer(url, {
                opacity: config.opacity / 100,
                maxZoom: 23
            });
            layer.addTo(mapInst);
            mapInst._overlayLayer = layer;
        }
    };

    // Update specific pane (Logic for handlers)
    const updatePane = async (index, updates) => {
        const newConfigs = [...paneConfigs];
        // If critical params change, clear URL to force fetch
        const isDrone = updates.type && updates.type.startsWith('drone');
        const needsFetch = updates.type || updates.date || (updates.highContrast !== undefined);
        const oldOpacity = newConfigs[index].opacity;

        newConfigs[index] = {
            ...newConfigs[index],
            ...updates,
            url: (needsFetch && !isDrone) ? null : newConfigs[index].url
        };
        setPaneConfigs(newConfigs);

        // Update map immediately
        const mapInst = mapsRef.current[index];
        if (mapInst) {
            // Re-fetch logic or simple opacity update
            if (updates.opacity !== undefined && !needsFetch) {
                if (mapInst._overlayLayer) {
                    mapInst._overlayLayer.setOpacity(updates.opacity / 100);
                }
            } else {
                await updateOneMapLayer(mapInst, newConfigs[index], index);
            }
        }
    };

    const setupMultiMapSync = (maps) => {
        // (Keep existing sync logic)
        let syncing = false;
        maps.forEach((sourceMap, sourceIndex) => {
            sourceMap.on('move zoom', () => {
                if (!syncing) {
                    syncing = true;
                    // Using requestAnimationFrame for smoother sync?
                    const center = sourceMap.getCenter();
                    const zoom = sourceMap.getZoom();
                    maps.forEach((targetMap, targetIndex) => {
                        if (targetIndex !== sourceIndex && targetMap) {
                            targetMap.setView(center, zoom, { animate: false });
                        }
                    });
                    setTimeout(() => { syncing = false; }, 50);
                }
            });
        });
    };

    const getGridClass = () => {
        const count = paneConfigs.length; // Use paneConfigs instead of layers prop
        if (count === 2) return 'grid-2';
        if (count === 3) return 'grid-3';
        if (count === 4) return 'grid-4';
        if (count <= 6) return `grid-${count}`;
        return 'grid-many';
    };

    return (
        <div className="comparison-view-fullscreen" ref={containerRef}>
            <button className="close-comparison-btn" onClick={onClose} title={language === 'hi' ? 'तुलना बंद करें' : 'Exit Comparison Mode'}>
                <i className="fa-solid fa-times"></i>
            </button>

            {isLoading && (
                <div className="comparison-loading">
                    <i className="fa-solid fa-spinner fa-spin"></i>
                    <p>{language === 'hi' ? 'तुलना के नक्शे खुल रहे हैं...' : 'Loading comparison maps...'}</p>
                </div>
            )}

            <div className={`comparison-grid ${getGridClass()}`}>
                {paneConfigs.map((config, index) => {
                    const activeLegend = (language === 'hi' && layerLegendsHi[config.type]) ? layerLegendsHi[config.type] : layerLegends[config.type];
                    return (
                    <div key={index} className="comparison-pane">
                        <div id={`comp-map-${index}`} className="comparison-map-container"></div>

                        {paneLoadings[index] && (
                            <div className="pane-loader-overlay">
                                <div className="pane-loader-content">
                                    <i className="fa-solid fa-circle-notch fa-spin"></i>
                                    <span>{language === 'hi'
                                        ? `${getLayerDisplayName(config.type)} की जानकारी आ रही है...`
                                        : `Fetching ${LAYER_OPTIONS.find(o => o.value === config.type)?.label || 'Layer'} Data...`}
                                    </span>
                                    <div className="loader-subtext">{language === 'hi' ? 'लगभग 3-5 सेकंड लगेंगे' : 'Estimated time: 3-5 seconds'}</div>
                                </div>
                            </div>
                        )}

                        {/* Interactive Control Panel */}
                        <div className="comparison-panel-overlay">
                            <div className="comparison-panel-header" style={{ marginBottom: '10px' }}>
                                <h4>{language === 'hi' ? `नक्शा ${index + 1}` : `Layer ${index + 1}`}</h4>
                            </div>

                            <div className="comp-controls" style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '12px' }}>
                                {/* Layer Display (Dropdown Select) */}
                                <select
                                    className="comparison-layer-select"
                                    value={config.type}
                                    onChange={(e) => updatePane(index, { type: e.target.value })}
                                    style={{
                                        background: 'rgba(0,0,0,0.6)',
                                        color: 'white',
                                        border: '1px solid rgba(255,255,255,0.2)',
                                        borderRadius: '4px',
                                        padding: '4px 8px',
                                        fontSize: '12px',
                                        cursor: 'pointer',
                                        width: '100%',
                                        outline: 'none',
                                        marginBottom: '5px'
                                    }}
                                >
                                    {LAYER_OPTIONS.map(opt => (
                                        <option key={opt.value} value={opt.value} style={{ background: '#222' }}>
                                            {language === 'hi' ? getLayerDisplayName(opt.value) : opt.label}
                                        </option>
                                    ))}
                                </select>



                                {/* Opacity Slider */}
                                <div className="opacity-slider-container">
                                    <label style={{ minWidth: '50px' }}>{language === 'hi' ? `हल्का/गाढ़ा: ${config.opacity}%` : `Op: ${config.opacity}%`}</label>
                                    <input
                                        type="range"
                                        min="0"
                                        max="100"
                                        value={config.opacity}
                                        onChange={(e) => updatePane(index, { opacity: parseInt(e.target.value) })}
                                    />
                                </div>

                                {/* Legend Bar */}
                                {activeLegend && activeLegend.items && (
                                    <div className="legend-bar-container">
                                        <div
                                            className="legend-bar"
                                            style={{
                                                background: `linear-gradient(to right, ${[...activeLegend.items].reverse().map(i => i.color).join(', ')})`
                                            }}
                                        ></div>
                                        <div className="legend-labels">
                                            <span>{activeLegend.items[activeLegend.items.length - 1].label}</span>
                                            <span>{activeLegend.items[0].label}</span>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                );})}
            </div>
        </div>
    );
}

export default ComparisonView;
