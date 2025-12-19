import { BloodGroup, BloodBank, BloodBankSearchResult } from '../types';
import { getCompatibleDonors } from './bloodCompatibilityService';

/**
 * Blood Bank Service
 * Manages blood bank database and location-based search
 */

// Mock blood bank database - Bangalore
const BLOOD_BANKS: BloodBank[] = [
    {
        id: 'bb1',
        name: 'Rotary Bangalore TTK Blood Bank',
        address: 'Rotary Midtown, 27/2, Hosur Road, Koramangala',
        city: 'Bangalore',
        state: 'Karnataka',
        phone: '+91-80-2553-5301',
        email: 'contact@rotarybloodbank.org',
        coordinates: { lat: 12.9352, lng: 77.6245 },
        availableBloodGroups: {
            [BloodGroup.O_POS]: 45,
            [BloodGroup.O_NEG]: 12,
            [BloodGroup.A_POS]: 38,
            [BloodGroup.A_NEG]: 8,
            [BloodGroup.B_POS]: 32,
            [BloodGroup.B_NEG]: 6,
            [BloodGroup.AB_POS]: 15,
            [BloodGroup.AB_NEG]: 4,
        },
        operatingHours: '24/7',
        status: 'Open 24/7',
        emergencyContact: '+91-80-2553-5302',
    },
    {
        id: 'bb2',
        name: 'Bangalore Medical College Blood Bank',
        address: 'Victoria Hospital Campus, Fort',
        city: 'Bangalore',
        state: 'Karnataka',
        phone: '+91-80-2670-1150',
        email: 'bloodbank@bmcri.edu.in',
        coordinates: { lat: 12.9716, lng: 77.5946 },
        availableBloodGroups: {
            [BloodGroup.O_POS]: 52,
            [BloodGroup.O_NEG]: 18,
            [BloodGroup.A_POS]: 41,
            [BloodGroup.A_NEG]: 11,
            [BloodGroup.B_POS]: 29,
            [BloodGroup.B_NEG]: 9,
            [BloodGroup.AB_POS]: 19,
            [BloodGroup.AB_NEG]: 7,
        },
        operatingHours: '24/7',
        status: 'Open 24/7',
        emergencyContact: '+91-80-2670-1151',
    },
    {
        id: 'bb3',
        name: 'Apollo Hospital Blood Bank',
        address: '154/11, Bannerghatta Road, Opposite IIM',
        city: 'Bangalore',
        state: 'Karnataka',
        phone: '+91-80-2630-2323',
        email: 'bloodbank@apollobangalore.com',
        coordinates: { lat: 12.9010, lng: 77.5978 },
        availableBloodGroups: {
            [BloodGroup.O_POS]: 38,
            [BloodGroup.O_NEG]: 14,
            [BloodGroup.A_POS]: 35,
            [BloodGroup.A_NEG]: 7,
            [BloodGroup.B_POS]: 28,
            [BloodGroup.B_NEG]: 5,
            [BloodGroup.AB_POS]: 12,
            [BloodGroup.AB_NEG]: 3,
        },
        operatingHours: '24/7',
        status: 'Open 24/7',
        emergencyContact: '+91-80-2630-2324',
    },
    {
        id: 'bb4',
        name: 'Narayana Health Blood Centre',
        address: '258/A, Bommasandra Industrial Area, Anekal Taluk',
        city: 'Bangalore',
        state: 'Karnataka',
        phone: '+91-80-7122-2222',
        email: 'bloodcentre@narayanahealth.org',
        coordinates: { lat: 12.8064, lng: 77.6816 },
        availableBloodGroups: {
            [BloodGroup.O_POS]: 41,
            [BloodGroup.O_NEG]: 10,
            [BloodGroup.A_POS]: 33,
            [BloodGroup.A_NEG]: 6,
            [BloodGroup.B_POS]: 25,
            [BloodGroup.B_NEG]: 4,
            [BloodGroup.AB_POS]: 14,
            [BloodGroup.AB_NEG]: 2,
        },
        operatingHours: '24/7',
        status: 'Open 24/7',
        emergencyContact: '+91-80-7122-2223',
    },
    {
        id: 'bb5',
        name: 'Manipal Hospital Blood Bank',
        address: '98, HAL Airport Road, Old Airport Road',
        city: 'Bangalore',
        state: 'Karnataka',
        phone: '+91-80-2502-4444',
        email: 'bloodbank@manipalhospitals.com',
        coordinates: { lat: 12.9579, lng: 77.6499 },
        availableBloodGroups: {
            [BloodGroup.O_POS]: 36,
            [BloodGroup.O_NEG]: 9,
            [BloodGroup.A_POS]: 30,
            [BloodGroup.A_NEG]: 5,
            [BloodGroup.B_POS]: 22,
            [BloodGroup.B_NEG]: 3,
            [BloodGroup.AB_POS]: 11,
            [BloodGroup.AB_NEG]: 2,
        },
        operatingHours: '24/7',
        status: 'Open 24/7',
        emergencyContact: '+91-80-2502-4445',
    },
    {
        id: 'bb6',
        name: 'Kidwai Memorial Institute Blood Bank',
        address: 'Dr MH Marigowda Road, Bangalore',
        city: 'Bangalore',
        state: 'Karnataka',
        phone: '+91-80-2660-4444',
        email: 'bloodbank@kidwai.res.in',
        coordinates: { lat: 12.9539, lng: 77.5850 },
        availableBloodGroups: {
            [BloodGroup.O_POS]: 48,
            [BloodGroup.O_NEG]: 16,
            [BloodGroup.A_POS]: 42,
            [BloodGroup.A_NEG]: 10,
            [BloodGroup.B_POS]: 31,
            [BloodGroup.B_NEG]: 8,
            [BloodGroup.AB_POS]: 17,
            [BloodGroup.AB_NEG]: 6,
        },
        operatingHours: '24/7',
        status: 'Open 24/7',
        emergencyContact: '+91-80-2660-4445',
    },
    {
        id: 'bb7',
        name: 'St. Johns Medical College Blood Bank',
        address: 'Sarjapur Road, Koramangala',
        city: 'Bangalore',
        state: 'Karnataka',
        phone: '+91-80-4963-3333',
        email: 'bloodbank@stjohns.in',
        coordinates: { lat: 12.9279, lng: 77.6271 },
        availableBloodGroups: {
            [BloodGroup.O_POS]: 40,
            [BloodGroup.O_NEG]: 11,
            [BloodGroup.A_POS]: 34,
            [BloodGroup.A_NEG]: 7,
            [BloodGroup.B_POS]: 27,
            [BloodGroup.B_NEG]: 5,
            [BloodGroup.AB_POS]: 13,
            [BloodGroup.AB_NEG]: 3,
        },
        operatingHours: '24/7',
        status: 'Open 24/7',
        emergencyContact: '+91-80-4963-3334',
    },
    {
        id: 'bb8',
        name: 'Columbia Asia Blood Centre',
        address: 'Kirloskar Business Park, Hebbal',
        city: 'Bangalore',
        state: 'Karnataka',
        phone: '+91-80-6614-6666',
        email: 'bloodcentre@columbiaasia.com',
        coordinates: { lat: 13.0358, lng: 77.5970 },
        availableBloodGroups: {
            [BloodGroup.O_POS]: 44,
            [BloodGroup.O_NEG]: 13,
            [BloodGroup.A_POS]: 37,
            [BloodGroup.A_NEG]: 9,
            [BloodGroup.B_POS]: 30,
            [BloodGroup.B_NEG]: 7,
            [BloodGroup.AB_POS]: 16,
            [BloodGroup.AB_NEG]: 5,
        },
        operatingHours: '24/7',
        status: 'Open 24/7',
        emergencyContact: '+91-80-6614-6667',
    },
    {
        id: 'bb9',
        name: 'Fortis Hospital Blood Services',
        address: '14, Cunningham Road',
        city: 'Bangalore',
        state: 'Karnataka',
        phone: '+91-80-6621-4444',
        email: 'bloodservices@fortishealthcare.com',
        coordinates: { lat: 12.9897, lng: 77.5980 },
        availableBloodGroups: {
            [BloodGroup.O_POS]: 35,
            [BloodGroup.O_NEG]: 8,
            [BloodGroup.A_POS]: 29,
            [BloodGroup.A_NEG]: 6,
            [BloodGroup.B_POS]: 24,
            [BloodGroup.B_NEG]: 4,
            [BloodGroup.AB_POS]: 10,
            [BloodGroup.AB_NEG]: 2,
        },
        operatingHours: '24/7',
        status: 'Open 24/7',
        emergencyContact: '+91-80-6621-4445',
    },
    {
        id: 'bb10',
        name: 'Sakra World Hospital Blood Bank',
        address: 'SyNo 52/2 & 52/3, Devarabeesanahalli, Varthur Hobli',
        city: 'Bangalore',
        state: 'Karnataka',
        phone: '+91-80-4969-4969',
        email: 'bloodbank@sakraworldhospital.com',
        coordinates: { lat: 12.9396, lng: 77.7315 },
        availableBloodGroups: {
            [BloodGroup.O_POS]: 39,
            [BloodGroup.O_NEG]: 12,
            [BloodGroup.A_POS]: 32,
            [BloodGroup.A_NEG]: 8,
            [BloodGroup.B_POS]: 26,
            [BloodGroup.B_NEG]: 6,
            [BloodGroup.AB_POS]: 14,
            [BloodGroup.AB_NEG]: 4,
        },
        operatingHours: '24/7',
        status: 'Open 24/7',
        emergencyContact: '+91-80-4969-4970',
    },
];

/**
 * Calculate distance between two coordinates using Haversine formula
 * @returns Distance in kilometers
 */
function calculateDistance(
    lat1: number,
    lng1: number,
    lat2: number,
    lng2: number
): number {
    const R = 6371; // Earth's radius in km
    const dLat = toRad(lat2 - lat1);
    const dLng = toRad(lng2 - lng1);

    const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(toRad(lat1)) *
        Math.cos(toRad(lat2)) *
        Math.sin(dLng / 2) *
        Math.sin(dLng / 2);

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
}

function toRad(degrees: number): number {
    return degrees * (Math.PI / 180);
}

/**
 * Mock function to get coordinates from location string
 * In production, this would use a geocoding API
 */
function getCoordinatesFromLocation(location: string): { lat: number; lng: number } {
    // Default to Bangalore coordinates for demo
    // In production, use Google Maps Geocoding API or similar
    const locationLower = location.toLowerCase();

    // Simple mock mapping for common Bangalore areas
    if (locationLower.includes('koramangala')) return { lat: 12.9352, lng: 77.6245 };
    if (locationLower.includes('whitefield') || locationLower.includes('varthur')) return { lat: 12.9396, lng: 77.7315 };
    if (locationLower.includes('hebbal')) return { lat: 13.0358, lng: 77.5970 };
    if (locationLower.includes('bannerghatta')) return { lat: 12.9010, lng: 77.5978 };
    if (locationLower.includes('indiranagar') || locationLower.includes('hal')) return { lat: 12.9579, lng: 77.6499 };
    if (locationLower.includes('jayanagar') || locationLower.includes('btm')) return { lat: 12.9165, lng: 77.5980 };
    if (locationLower.includes('mg road') || locationLower.includes('brigade')) return { lat: 12.9716, lng: 77.5946 };
    if (locationLower.includes('electronic city') || locationLower.includes('bommasandra')) return { lat: 12.8064, lng: 77.6816 };

    // Default to central Bangalore (MG Road area)
    return { lat: 12.9716, lng: 77.5946 };
}

/**
 * Search for blood banks with compatible blood groups
 * @param requiredBloodGroup - The blood group needed
 * @param location - User's location (city name or address)
 * @returns Array of blood banks sorted by distance
 */
export function searchBloodBanks(
    requiredBloodGroup: BloodGroup,
    location: string
): BloodBankSearchResult[] {
    const userCoords = getCoordinatesFromLocation(location);
    const compatibleGroups = getCompatibleDonors(requiredBloodGroup);

    // Filter blood banks that have at least one compatible blood group available
    const matchingBanks = BLOOD_BANKS.filter(bank => {
        return compatibleGroups.some(group => {
            const units = bank.availableBloodGroups[group];
            return units !== undefined && units > 0;
        });
    });

    // Calculate distances and create search results
    const results: BloodBankSearchResult[] = matchingBanks.map(bank => {
        const distance = calculateDistance(
            userCoords.lat,
            userCoords.lng,
            bank.coordinates.lat,
            bank.coordinates.lng
        );

        return {
            ...bank,
            distance: parseFloat(distance.toFixed(2)),
        };
    });

    // Sort by distance (nearest first)
    return results.sort((a, b) => a.distance - b.distance);
}

/**
 * Get all blood banks (for testing/admin purposes)
 */
export function getAllBloodBanks(): BloodBank[] {
    return BLOOD_BANKS;
}

/**
 * Get blood bank by ID
 */
export function getBloodBankById(id: string): BloodBank | undefined {
    return BLOOD_BANKS.find(bank => bank.id === id);
}
