import { useState, useRef, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { t } from '../utils/translations';

const layerLegends = {
    ndvi: {
        title: 'NDVI',
        items: [
            { color: '#006400', label: 'Excellent' },
            { color: '#228B22', label: 'Good' },
            { color: '#32CD32', label: 'Moderate' },
            { color: '#FFD700', label: 'Needs Attention' },
            { color: '#8B4513', label: 'Poor' },
        ],
    },
    savi: {
        title: 'SAVI',
        items: [
            { color: '#006400', label: 'Full Crop' },
            { color: '#32CD32', label: 'Healthy Crop' },
            { color: '#FFFF00', label: 'Sparse Crop' },
            { color: '#8B4513', label: 'Mostly Soil' },
        ],
    },
    evi: {
        title: 'EVI ',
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
            { color: '#E57373', label: 'Extreme' },
            { color: '#FFB74D', label: 'Moderate' },
            { color: '#FFF176', label: 'Need Attention' },
            { color: '#81D4FA', label: 'Fair' },
            { color: '#29B6F6', label: 'Healthy' },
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
            { color: '#00FF00', label: 'High (Peak Growth)' },
            { color: '#7FFF00', label: 'Mid-High Growth' },
            { color: '#FFFF00', label: 'Moderate (Mid Season)' },
            { color: '#FF7F00', label: 'Early Growth' },
            { color: '#FF0000', label: 'Low (Initial Phase)' },
        ],
    },
    etc: {
        title: 'ETc (mm/day)',
        items: [
            { color: '#D7191C', label: 'Very High Water Use' },
            { color: '#FDAE61', label: 'High Water Use' },
            { color: '#FFFFBF', label: 'Moderate Water Use' },
            { color: '#ABD9E9', label: 'Low Water Use' },
            { color: '#2C7BB6', label: 'Very Low Water Use' },




        ],
    },
    irrigation_need: {
        title: 'Irrigation Need (mm/day)',
        items: [
            { color: '#C62828', label: 'Heavy Watering Needed' },
            { color: '#F57C00', label: 'Medium Watering Needed' },
            { color: '#FFB74D', label: 'Light Watering Needed' },
            { color: '#FFF9C4', label: 'Minimal Watering Needed' },
            { color: '#E8F5E9', label: 'No Watering Needed' },
        ],
    },
    vra_ndvi: {
        title: 'NDVI Zones',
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
        title: 'CWSI Zones (Water Stress)',
        unit: '',
        items: [
            { color: '#d7191c', label: 'Severe (Zone 5)' },
            { color: '#fdae61', label: 'High (Zone 4)' },
            { color: '#ffffbf', label: 'Moderate (Zone 3)' },
            { color: '#a6d96a', label: 'Low (Zone 2)' },
            { color: '#1a9641', label: 'No Stress (Zone 1)' },
        ]
    },
    vra_irrigation_need: {
        title: 'Irrigation Need Zones',
        items: [
            { color: '#08306b', label: 'Highest Need' },
            { color: '#2171b5', label: 'High Need' },
            { color: '#6baed6', label: 'Moderate' },
            { color: '#c6dbef', label: 'Low Need' },
            { color: '#f7fbff', label: 'Minimal' },
        ],
    },
    vra_kc: {
        title: 'Crop Coefficient Zones',
        items: [
            { color: '#004529', label: 'Highest' },
            { color: '#238443', label: 'High' },
            { color: '#78C679', label: 'Moderate' },
            { color: '#D9F0A3', label: 'Low' },
            { color: '#FFFFE5', label: 'Lowest' },
        ],
    },
    vra_soilmoisture: {
        title: 'Soil Moisture Zones',
        items: [
            { color: '#08306b', label: 'Highest' },
            { color: '#2171b5', label: 'High' },
            { color: '#6baed6', label: 'Moderate' },
            { color: '#c6dbef', label: 'Low' },
            { color: '#f7fbff', label: 'Lowest' },
        ],
    },
    vra_lst: {
        title: 'Temperature Zones',
        items: [
            { color: '#bd0026', label: 'Hottest' },
            { color: '#f03b20', label: 'Hot' },
            { color: '#feb24c', label: 'Moderate' },
            { color: '#ffeda0', label: 'Cool' },
            { color: '#ffffcc', label: 'Coolest' },
        ],
    },
    vra_etc: {
        title: 'ETc Zones (Evapotranspiration)',
        unit: 'mm/day',
        items: [
            { color: '#54278f', label: 'Highest (Zone 5)' },
            { color: '#756bb1', label: 'High (Zone 4)' },
            { color: '#9e9ac8', label: 'Moderate (Zone 3)' },
            { color: '#c6dbef', label: 'Low (Zone 2)' },
            { color: '#f7fcfd', label: 'Lowest (Zone 1)' },
        ]
    },
    vra_irrigation: {
        title: 'Irrigation Zones',
        items: [
            { color: '#FF0000', label: 'Urgent Irrigation' },
            { color: '#FFFF00', label: 'Moderate Irrigation' },
            { color: '#00FF00', label: 'No Irrigation' },
        ],
    },

    soilmoisture: {
        title: 'Soil Moisture (%)',
        items: [
            { color: 'blue', label: 'Very High (> 80%)' },
            { color: 'darkgreen', label: 'High (60 - 80%)' },
            { color: 'lightgreen', label: 'Moderate (40 - 60%)' },
            { color: 'yellow', label: 'Low (20 - 40%)' },
            { color: 'brown', label: 'Very Low (< 20%)' },
        ],
    },
    pca: {
        title: 'Crop Health ',
        items: [
            { color: '#1a9850', label: 'Very Healthy' },
            { color: '#91cf60', label: 'Healthy' },
            { color: '#fee08b', label: 'Average' },
            { color: '#fc8d59', label: 'Poor' },
            { color: '#d73027', label: 'Very Poor' },
        ],
    },
    vra_pca: {
        title: 'Crop Health Zones',
        items: [
            { color: '#00441b', label: 'Highest Potential' },
            { color: '#238b45', label: 'High Potential' },
            { color: '#74c476', label: 'Moderate' },
            { color: '#c7e9c0', label: 'Low Potential' },
            { color: '#f7fcf5', label: 'Lowest/Monitor' },
        ],
    },
    drone_ndvi: {
        title: 'Drone Crop Health (NDVI)',
        items: [
            { color: '#006400', label: 'Dense Vegetation (>0.8)' },
            { color: '#228B22', label: 'Good Vegetation (0.6 - 0.8)' },
            { color: '#7FFF00', label: 'Moderate Vegetation (0.4 - 0.6)' },
            { color: '#FFD700', label: 'Sparse Vegetation (0.2 - 0.4)' },
            { color: '#8B4513', label: 'Bare Soil / Poor (<0.2)' },
        ],
    },
    drone_lst: {
        title: 'Drone Temperature (LST)',
        items: [
            { color: '#8B0000', label: 'Hot (> 40°C)' },
            { color: '#FF4500', label: '35 - 40°C' },
            { color: '#FFA500', label: '30 - 35°C' },
            { color: '#FFFF00', label: '25 - 30°C' },
            { color: '#00FFFF', label: '20 - 25°C' },
            { color: '#0000FF', label: 'Cool (< 20°C)' },
        ],
    },
    // RGB/TCC layers don't need a legend - they're visual representations
};

export const layerLegendsHi = {
    ndvi: {
        title: 'हरियाली',
        items: [
            { color: '#006400', label: 'बहुत बढ़िया' },
            { color: '#228B22', label: 'अच्छी' },
            { color: '#32CD32', label: 'ठीक-ठाक' },
            { color: '#FFD700', label: 'ध्यान देने लायक' },
            { color: '#8B4513', label: 'कमज़ोर' },
        ],
    },
    savi: {
        title: 'फसल और मिट्टी',
        items: [
            { color: '#006400', label: 'पूरी फसल' },
            { color: '#32CD32', label: 'स्वस्थ फसल' },
            { color: '#FFFF00', label: 'हल्की फसल' },
            { color: '#8B4513', label: 'ज़्यादातर खाली ज़मीन' },
        ],
    },
    evi: {
        title: 'बेहतर हरियाली',
        items: [
            { color: '#006400', label: 'बहुत ज़्यादा (> 0.7)' },
            { color: '#00FF00', label: 'ज़्यादा (0.5 - 0.7)' },
            { color: '#7FFF00', label: 'मध्यम (0.3 - 0.5)' },
            { color: '#FFFF00', label: 'कम (0.1 - 0.3)' },
            { color: '#F4A460', label: 'बहुत कम (0 - 0.1)' },
            { color: '#8B4513', label: 'खाली ज़मीन (< 0)' },
        ],
    },
    cwsi: {
        title: 'पानी की कमी',
        items: [
            { color: '#E57373', label: 'बहुत ज़्यादा कमी' },
            { color: '#FFB74D', label: 'मध्यम कमी' },
            { color: '#FFF176', label: 'ध्यान देने लायक' },
            { color: '#81D4FA', label: 'ठीक है' },
            { color: '#29B6F6', label: 'पानी भरपूर है' },
        ],
    },
    lst: {
        title: 'खेत की गर्मी (°C)',
        items: [
            { color: '#8B0000', label: '> 47°C (बहुत गर्म)' },
            { color: '#FF4500', label: '37 - 47°C' },
            { color: '#FFA500', label: '27 - 37°C' },
            { color: '#FFFF00', label: '17 - 27°C' },
            { color: '#00FFFF', label: '7 - 17°C' },
            { color: '#0000FF', label: '< 7°C (ठंडा)' },
        ],
    },
    lai: {
        title: 'पत्तों का घनापन',
        items: [
            { color: '#006400', label: 'बहुत घने (> 4.5)' },
            { color: '#228B22', label: 'मध्यम (3 - 4.5)' },
            { color: '#32CD32', label: 'कम (1.5 - 3)' },
            { color: '#FFD700', label: 'बहुत कम (0.5 - 1.5)' },
            { color: '#964B00', label: 'ना के बराबर (< 0.5)' },
        ],
    },
    kc: {
        title: 'फसल बढ़वार स्तर',
        items: [
            { color: '#00FF00', label: 'पूरी बढ़वार' },
            { color: '#7FFF00', label: 'अच्छी बढ़वार' },
            { color: '#FFFF00', label: 'बीच की अवस्था' },
            { color: '#FF7F00', label: 'शुरुआती बढ़वार' },
            { color: '#FF0000', label: 'शुरुआत (कम)' },
        ],
    },
    etc: {
        title: 'पानी की खपत (mm/दिन)',
        items: [
            { color: '#D7191C', label: 'बहुत ज़्यादा पानी उड़ना' },
            { color: '#FDAE61', label: 'ज़्यादा पानी उड़ना' },
            { color: '#FFFFBF', label: 'मध्यम पानी उड़ना' },
            { color: '#ABD9E9', label: 'कम पानी उड़ना' },
            { color: '#2C7BB6', label: 'बहुत कम पानी उड़ना' },
        ],
    },
    irrigation_need: {
        title: 'सिंचाई ज़रूरत (mm/दिन)',
        items: [
            { color: '#C62828', label: 'ज़्यादा पानी की ज़रूरत' },
            { color: '#F57C00', label: 'मध्यम पानी की ज़रूरत' },
            { color: '#FFB74D', label: 'हल्की सिंचाई ज़रूरी' },
            { color: '#FFF9C4', label: 'बहुत कम ज़रूरत' },
            { color: '#E8F5E9', label: 'सिंचाई की ज़रूरत नहीं' },
        ],
    },
    vra_ndvi: {
        title: 'हरियाली के हिस्से',
        items: [
            { color: '#00441b', label: 'सबसे ज़्यादा' },
            { color: '#238b45', label: 'ज़्यादा' },
            { color: '#74c476', label: 'मध्यम' },
            { color: '#c7e9c0', label: 'कम' },
            { color: '#f7fcf5', label: 'सबसे कम' },
        ],
    },
    vra_savi: {
        title: 'फसल और मिट्टी के हिस्से',
        items: [
            { color: '#00441b', label: 'सबसे ज़्यादा' },
            { color: '#238b45', label: 'ज़्यादा' },
            { color: '#74c476', label: 'मध्यम' },
            { color: '#c7e9c0', label: 'कम' },
            { color: '#f7fcf5', label: 'सबसे कम' },
        ],
    },
    vra_lai: {
        title: 'पत्तों का घनापन (हिस्से)',
        items: [
            { color: '#00441b', label: 'सबसे ज़्यादा' },
            { color: '#238b45', label: 'ज़्यादा' },
            { color: '#74c476', label: 'मध्यम' },
            { color: '#c7e9c0', label: 'कम' },
            { color: '#f7fcf5', label: 'सबसे कम' },
        ],
    },
    vra_cwsi: {
        title: 'पानी की कमी के हिस्से',
        unit: '',
        items: [
            { color: '#d7191c', label: 'गंभीर कमी (हिस्सा 5)' },
            { color: '#fdae61', label: 'ज़्यादा कमी (हिस्सा 4)' },
            { color: '#ffffbf', label: 'मध्यम (हिस्सा 3)' },
            { color: '#a6d96a', label: 'कम कमी (हिस्सा 2)' },
            { color: '#1a9641', label: 'कमी नहीं (हिस्सा 1)' },
        ],
    },
    vra_irrigation_need: {
        title: 'सिंचाई ज़रूरत के हिस्से',
        items: [
            { color: '#08306b', label: 'सबसे ज़्यादा ज़रूरत' },
            { color: '#2171b5', label: 'ज़्यादा ज़रूरत' },
            { color: '#6baed6', label: 'मध्यम' },
            { color: '#c6dbef', label: 'कम ज़रूरत' },
            { color: '#f7fbff', label: 'बहुत कम' },
        ],
    },
    vra_kc: {
        title: 'फसल बढ़वार के हिस्से',
        items: [
            { color: '#004529', label: 'सबसे ज़्यादा' },
            { color: '#238443', label: 'ज़्यादा' },
            { color: '#78C679', label: 'मध्यम' },
            { color: '#D9F0A3', label: 'कम' },
            { color: '#FFFFE5', label: 'सबसे कम' },
        ],
    },
    vra_soilmoisture: {
        title: 'मिट्टी की नमी के हिस्से',
        items: [
            { color: '#08306b', label: 'सबसे ज़्यादा' },
            { color: '#2171b5', label: 'ज़्यादा' },
            { color: '#6baed6', label: 'मध्यम' },
            { color: '#c6dbef', label: 'कम' },
            { color: '#f7fbff', label: 'सबसे कम' },
        ],
    },
    vra_lst: {
        title: 'खेत की गर्मी के हिस्से',
        items: [
            { color: '#bd0026', label: 'सबसे गर्म' },
            { color: '#f03b20', label: 'गर्म' },
            { color: '#feb24c', label: 'सामान्य' },
            { color: '#ffeda0', label: 'ठंडा' },
            { color: '#ffffcc', label: 'सबसे ठंडा' },
        ],
    },
    vra_etc: {
        title: 'पानी की खपत के हिस्से',
        unit: 'mm/दिन',
        items: [
            { color: '#54278f', label: 'सबसे ज़्यादा (हिस्सा 5)' },
            { color: '#756bb1', label: 'ज़्यादा (हिस्सा 4)' },
            { color: '#9e9ac8', label: 'मध्यम (हिस्सा 3)' },
            { color: '#c6dbef', label: 'कम (हिस्सा 2)' },
            { color: '#f7fcfd', label: 'सबसे कम (हिस्सा 1)' },
        ],
    },
    vra_irrigation: {
        title: 'सिंचाई के हिस्से',
        items: [
            { color: '#FF0000', label: 'तुरंत सिंचाई ज़रूरी' },
            { color: '#FFFF00', label: 'मध्यम सिंचाई' },
            { color: '#00FF00', label: 'सिंचाई की ज़रूरत नहीं' },
        ],
    },
    soilmoisture: {
        title: 'मिट्टी में नमी (%)',
        items: [
            { color: 'blue', label: 'बहुत ज़्यादा (> 80%)' },
            { color: 'darkgreen', label: 'ज़्यादा (60 - 80%)' },
            { color: 'lightgreen', label: 'मध्यम (40 - 60%)' },
            { color: 'yellow', label: 'कम (20 - 40%)' },
            { color: 'brown', label: 'बहुत कम (< 20%)' },
        ],
    },
    pca: {
        title: 'फसल की सेहत',
        items: [
            { color: '#1a9850', label: 'बहुत अच्छी सेहत' },
            { color: '#91cf60', label: 'अच्छी सेहत' },
            { color: '#fee08b', label: 'ठीक-ठाक' },
            { color: '#fc8d59', label: 'कमज़ोर' },
            { color: '#d73027', label: 'बहुत कमज़ोर' },
        ],
    },
    vra_pca: {
        title: 'फसल की सेहत के हिस्से',
        items: [
            { color: '#00441b', label: 'सबसे अच्छी सेहत' },
            { color: '#238b45', label: 'अच्छी सेहत' },
            { color: '#74c476', label: 'ठीक-ठाक' },
            { color: '#c7e9c0', label: 'कमज़ोर' },
            { color: '#f7fcf5', label: 'ध्यान देने लायक' },
        ],
    },
    drone_ndvi: {
        title: 'ड्रोन से फसल हरियाली',
        items: [
            { color: '#006400', label: 'घनी फसल (>0.8)' },
            { color: '#228B22', label: 'अच्छी फसल (0.6 - 0.8)' },
            { color: '#7FFF00', label: 'मध्यम फसल (0.4 - 0.6)' },
            { color: '#FFD700', label: 'हल्की फसल (0.2 - 0.4)' },
            { color: '#8B4513', label: 'खाली ज़मीन / कमज़ोर (<0.2)' },
        ],
    },
    drone_lst: {
        title: 'ड्रोन से खेत की गर्मी',
        items: [
            { color: '#8B0000', label: 'गर्म (> 40°C)' },
            { color: '#FF4500', label: '35 - 40°C' },
            { color: '#FFA500', label: '30 - 35°C' },
            { color: '#FFFF00', label: '25 - 30°C' },
            { color: '#00FFFF', label: '20 - 25°C' },
            { color: '#0000FF', label: 'ठंडा (< 20°C)' },
        ],
    },
};

function MapLegend({ layerType, stats }) {
    const { isDarkMode, language } = useApp();
    const [position, setPosition] = useState({ x: 20, y: 80 });
    const [isDragging, setIsDragging] = useState(false);
    const [isExpanded, setIsExpanded] = useState(false); // Default to collapsed
    const dragStartRef = useRef({ x: 0, y: 0 });
    const dragMovedRef = useRef(false);
    const legendRef = useRef(null);

    const activeLegends = language === 'hi' ? layerLegendsHi : layerLegends;
    const legend = activeLegends[layerType];

    // Determine items to display: Prefer dynamic 'stats' if it's an array (VRA classes), otherwise use static legend
    // Determine items to display: Prefer dynamic 'stats' if it's an array (VRA classes), otherwise use static legend
    const displayItems = Array.isArray(stats) ? stats.map((item, i) => {
        const itemColor = item.fill_color || item.color || '#000000';
        const fallbackPrefix = language === 'hi' ? 'हिस्सा' : 'Zone';
        let label = item.label || `${fallbackPrefix} ${item.zone || item['class']}`;
        
        if (legend && legend.items) {
            let staticItem = legend.items.find(si =>
                si.color.toLowerCase() === itemColor.toLowerCase()
            );
            if (!staticItem) {
                if (legend.items.length === stats.length) {
                    staticItem = legend.items[legend.items.length - 1 - i];
                }
            }
            if (staticItem) {
                label = staticItem.label;
            }
        }
        const minVal = item.min_value ?? item.min;
        const maxVal = item.max_value ?? item.max;
        const hasRange = minVal != null && maxVal != null;
        const labelWithRange = hasRange
            ? `${label} (${Number(minVal).toFixed(2)} - ${Number(maxVal).toFixed(2)})`
            : label;

        return {
            color: itemColor,
            label: labelWithRange
        };
    }) : (legend ? legend.items : []);

    const title = legend ? legend.title : layerType;

    const handleMouseDown = (e) => {
        setIsDragging(true);
        dragMovedRef.current = false;
        dragStartRef.current = {
            x: e.clientX - position.x,
            y: e.clientY - position.y,
        };
    };

    const handleMouseMove = (e) => {
        if (!isDragging || !legendRef.current) return;

        dragMovedRef.current = true;

        const mapContainer = legendRef.current.closest('.main-panel');
        if (!mapContainer) return;

        const containerRect = mapContainer.getBoundingClientRect();
        const legendRect = legendRef.current.getBoundingClientRect();

        let newX = e.clientX - dragStartRef.current.x;
        let newY = e.clientY - dragStartRef.current.y;

        const minX = 10;
        const minY = 10;
        const maxX = containerRect.width - legendRect.width - 10;
        const maxY = containerRect.height - legendRect.height - 10;

        newX = Math.max(minX, Math.min(newX, maxX));
        newY = Math.max(minY, Math.min(newY, maxY));

        setPosition({ x: newX, y: newY });
    };

    const handleMouseUp = () => {
        setIsDragging(false);
    };

    // Clamp position on window resize or container change
    useEffect(() => {
        const clampPosition = () => {
            if (!legendRef.current) return;
            const mapContainer = legendRef.current.closest('.main-panel');
            if (!mapContainer) return;

            const containerRect = mapContainer.getBoundingClientRect();
            const legendRect = legendRef.current.getBoundingClientRect();

            const minX = 10;
            const minY = 10;
            const maxX = Math.max(minX, containerRect.width - legendRect.width - 10);
            const maxY = Math.max(minY, containerRect.height - legendRect.height - 10);

            setPosition(prev => ({
                x: Math.max(minX, Math.min(prev.x, maxX)),
                y: Math.max(minY, Math.min(prev.y, maxY))
            }));
        };

        const resizeObserver = new ResizeObserver(clampPosition);
        const mapContainer = legendRef.current?.closest('.main-panel');
        if (mapContainer) {
            resizeObserver.observe(mapContainer);
        }

        window.addEventListener('resize', clampPosition);
        return () => {
            resizeObserver.disconnect();
            window.removeEventListener('resize', clampPosition);
        };
    }, []);

    const toggleExpand = (e) => {
        // Only toggle if we didn't actually drag the element
        if (!dragMovedRef.current) {
            setIsExpanded(!isExpanded);
        }
    };

    useEffect(() => {
        if (isDragging) {
            document.addEventListener('mousemove', handleMouseMove);
            document.addEventListener('mouseup', handleMouseUp);
        } else {
            document.removeEventListener('mousemove', handleMouseMove);
            document.removeEventListener('mouseup', handleMouseUp);
        }
        return () => {
            document.removeEventListener('mousemove', handleMouseMove);
            document.removeEventListener('mouseup', handleMouseUp);
        };
    }, [isDragging]);

    if (!legend && !Array.isArray(stats)) return null;

    return (
        <div
            ref={legendRef}
            className={`map-legend ${isExpanded ? 'expanded' : 'collapsed'}`}
            style={{
                position: 'absolute',
                top: position.y,
                left: position.x,
                cursor: isDragging ? 'grabbing' : 'pointer',
                transition: isDragging ? 'none' : 'all 0.4s cubic-bezier(0.16, 1, 0.3, 1)',
                zIndex: 1100
            }}
            onMouseDown={handleMouseDown}
            onClick={toggleExpand}
        >

            <div className="legend-header">
                {/*<i className={`fas ${isExpanded ? 'fa-chevron-down' : 'fa-list-ul'} legend-toggle-icon`}></i>*/}
                <span className="legend-title">{isExpanded ? title : t('legend_title')}</span>
                {!isExpanded && <div className="legend-preview-colors">
                    {displayItems.slice(0, 3).map((item, i) => (
                        <div key={i} className="preview-dot" style={{ backgroundColor: item.color }}></div>
                    ))}
                </div>}
            </div>

            {isExpanded && (
                <div className="legend-body">
                    <div className="legend-content-wrapper">
                        <div className="legend-gradient-bar"
                            style={{
                                background: displayItems.length > 1
                                    ? `linear-gradient(to bottom, ${displayItems.map(item => item.color).join(', ')})`
                                    : (displayItems[0]?.color || 'transparent'),
                            }}
                        ></div>
                        <div className="legend-scale">
                            {displayItems.map((item, index) => (
                                <div key={index} className="legend-item">
                                    <span className="legend-dot" style={{ backgroundColor: item.color }}></span>
                                    <span className="legend-label">{item.label}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default MapLegend;
