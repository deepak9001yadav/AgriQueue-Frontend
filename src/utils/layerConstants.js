import { getLanguage, t } from './translations';

// Layer Display Names Mapping (English fallback)
export const LAYER_DISPLAY_NAMES = {
    // Standard Layers
    'tcc': 'TCC (True Color)',
    'rgb': 'FCC',
    'ndvi': 'NDVI (Vegetation)',
    'savi': 'SAVI (Soil Adjusted)',
    'cwsi': 'CWSI (Water Stress)',
    'lst': 'LST (Land Temp)',
    'lai': 'LAI (Leaf Area)',
    'kc': 'Kc (Crop Coeff.)',
    'etc': 'ETc (Evapotranspiration)',
    'irrigation_need': 'Irrigation Need',
    'soilmoisture': 'Soil Moisture',
    'weather': 'Weather',
    'pca': 'Crop Health',

    // Drone Layers
    'drone': 'Drone Data',
    'drone_ndvi': 'Drone NDVI',
    'drone_lst': 'Drone LST',

    // Zonal / VRA Layers
    'vra_ndvi': 'NDVI Zonal Map',
    'vra_savi': 'SAVI Zonal Map',
    'vra_cwsi': 'CWSI Zonal Map',
    'vra_lai': 'LAI Zonal Map',
    'vra_lst': 'LST Zonal Map',
    'vra_etc': 'ETc Zonal Map',
    'vra_irrigation_need': 'Irrigation Need Zonal Map',
    'vra_soilmoisture': 'Soil Moisture Zonal Map',
    'vra_irrigation': 'Irrigation Zonal Map',
    'vra_kc': 'Kc Zonal Map',
    'vra_pca': 'Crop Health Zonal Map',
};

const LAYER_TRANSLATION_KEYS = {
    'tcc': 'lbl_tcc',
    'rgb': 'lbl_fcc',
    'ndvi': 'lbl_ndvi',
    'savi': 'opt_savi',
    'cwsi': 'lbl_water_stress',
    'lst': 'lbl_land_temp',
    'lai': 'opt_lai',
    'kc': 'lbl_crop_coeff',
    'etc': 'lbl_evap_etc',
    'irrigation_need': 'lbl_irrigation',
    'soilmoisture': 'lbl_soil_moisture',
    'weather': 'lbl_weather',
    'pca': 'lbl_crop_health',
    'vra_ndvi': 'lbl_ndvi',
    'vra_savi': 'opt_savi',
    'vra_cwsi': 'lbl_water_stress',
    'vra_lai': 'opt_lai',
    'vra_lst': 'lbl_land_temp',
    'vra_kc': 'lbl_crop_coeff',
    'vra_etc': 'lbl_evap_etc',
    'vra_irrigation_need': 'lbl_irrigation',
    'vra_irrigation': 'lbl_irrigation',
    'vra_soilmoisture': 'lbl_soil_moisture',
    'vra_pca': 'lbl_crop_health',
};

const DRONE_HI_LABELS = {
    'drone': 'ड्रोन फोटो (असली रंग)',
    'drone_ndvi': 'ड्रोन हरियाली',
    'drone_lst': 'ड्रोन खेत की गर्मी',
};

export const getLayerDisplayName = (layerId) => {
    if (getLanguage() === 'hi') {
        if (DRONE_HI_LABELS[layerId]) {
            return DRONE_HI_LABELS[layerId];
        }
        if (LAYER_TRANSLATION_KEYS[layerId]) {
            const hiLabel = t(LAYER_TRANSLATION_KEYS[layerId]);
            if (layerId.startsWith('vra_')) {
                return `${hiLabel} (ज़ोनल)`;
            }
            return hiLabel;
        }
    }
    return LAYER_DISPLAY_NAMES[layerId] || layerId.toUpperCase().replace('VRA_', 'VRA - ');
};
