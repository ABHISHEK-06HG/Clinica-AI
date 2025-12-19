import { BloodGroup } from '../types';

/**
 * Blood Compatibility Service
 * Handles blood group validation and compatibility checking
 */

// Blood compatibility matrix - maps recipient blood group to compatible donor groups
const COMPATIBILITY_MATRIX: Record<BloodGroup, BloodGroup[]> = {
    [BloodGroup.O_NEG]: [BloodGroup.O_NEG],
    [BloodGroup.O_POS]: [BloodGroup.O_NEG, BloodGroup.O_POS],
    [BloodGroup.A_NEG]: [BloodGroup.O_NEG, BloodGroup.A_NEG],
    [BloodGroup.A_POS]: [BloodGroup.O_NEG, BloodGroup.O_POS, BloodGroup.A_NEG, BloodGroup.A_POS],
    [BloodGroup.B_NEG]: [BloodGroup.O_NEG, BloodGroup.B_NEG],
    [BloodGroup.B_POS]: [BloodGroup.O_NEG, BloodGroup.O_POS, BloodGroup.B_NEG, BloodGroup.B_POS],
    [BloodGroup.AB_NEG]: [BloodGroup.O_NEG, BloodGroup.A_NEG, BloodGroup.B_NEG, BloodGroup.AB_NEG],
    [BloodGroup.AB_POS]: [
        BloodGroup.O_NEG, BloodGroup.O_POS,
        BloodGroup.A_NEG, BloodGroup.A_POS,
        BloodGroup.B_NEG, BloodGroup.B_POS,
        BloodGroup.AB_NEG, BloodGroup.AB_POS
    ],
};

/**
 * Validates if a blood group string is valid
 */
export function isValidBloodGroup(bloodGroup: string): bloodGroup is BloodGroup {
    return Object.values(BloodGroup).includes(bloodGroup as BloodGroup);
}

/**
 * Gets all compatible donor blood groups for a recipient
 * @param recipientBloodGroup - The blood group of the recipient
 * @returns Array of compatible donor blood groups
 */
export function getCompatibleDonors(recipientBloodGroup: BloodGroup): BloodGroup[] {
    return COMPATIBILITY_MATRIX[recipientBloodGroup] || [];
}

/**
 * Checks if a donor blood group is compatible with a recipient
 * @param donorBloodGroup - The blood group of the donor
 * @param recipientBloodGroup - The blood group of the recipient
 * @returns true if compatible, false otherwise
 */
export function isCompatible(donorBloodGroup: BloodGroup, recipientBloodGroup: BloodGroup): boolean {
    const compatibleDonors = getCompatibleDonors(recipientBloodGroup);
    return compatibleDonors.includes(donorBloodGroup);
}

/**
 * Gets a human-readable description of blood group compatibility
 */
export function getCompatibilityDescription(bloodGroup: BloodGroup): string {
    const donors = getCompatibleDonors(bloodGroup);

    if (bloodGroup === BloodGroup.AB_POS) {
        return "Universal Recipient - Can receive from all blood groups";
    }
    if (bloodGroup === BloodGroup.O_NEG) {
        return "Can only receive O- blood";
    }

    return `Can receive from: ${donors.join(', ')}`;
}
