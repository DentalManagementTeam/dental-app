/**
 * Tooth numbering converters, primary/pediatric dentition, and anatomy metadata.
 * Supports FDI World Dental Federation, Universal Numbering System, and Palmer notation.
 */

import { ToothNotation } from '../types/dental';

export interface ToothInfo {
  universal: number | string; // 1-32 for adult, A-T for primary
  fdi: number; // 11-48 for adult, 51-85 for primary
  palmer: string; // e.g. "8┘", "└1", "E┘"
  palmerCode: string; // e.g. "UR8", "LL1"
  quadrant: 'UR' | 'UL' | 'LL' | 'LR';
  arch: 'maxillary' | 'mandibular';
  side: 'right' | 'left';
  name: string;
  isPrimary: boolean;
  isMolar: boolean;
  isPremolar: boolean;
  isCanine: boolean;
  isIncisor: boolean;
  hasIncisalEdge: boolean;
  rootCount: number; // 1, 2, or 3 roots for anatomical root graphics
}

// 32 Permanent Adult Teeth Master Mapping
export const PERMANENT_TEETH: ToothInfo[] = [
  // Upper Right (Maxillary Right) - Universal 1 to 8
  { universal: 1, fdi: 18, palmer: '8┘', palmerCode: 'UR8', quadrant: 'UR', arch: 'maxillary', side: 'right', name: 'Maxillary Right 3rd Molar (Wisdom)', isPrimary: false, isMolar: true, isPremolar: false, isCanine: false, isIncisor: false, hasIncisalEdge: false, rootCount: 3 },
  { universal: 2, fdi: 17, palmer: '7┘', palmerCode: 'UR7', quadrant: 'UR', arch: 'maxillary', side: 'right', name: 'Maxillary Right 2nd Molar', isPrimary: false, isMolar: true, isPremolar: false, isCanine: false, isIncisor: false, hasIncisalEdge: false, rootCount: 3 },
  { universal: 3, fdi: 16, palmer: '6┘', palmerCode: 'UR6', quadrant: 'UR', arch: 'maxillary', side: 'right', name: 'Maxillary Right 1st Molar', isPrimary: false, isMolar: true, isPremolar: false, isCanine: false, isIncisor: false, hasIncisalEdge: false, rootCount: 3 },
  { universal: 4, fdi: 15, palmer: '5┘', palmerCode: 'UR5', quadrant: 'UR', arch: 'maxillary', side: 'right', name: 'Maxillary Right 2nd Premolar', isPrimary: false, isMolar: false, isPremolar: true, isCanine: false, isIncisor: false, hasIncisalEdge: false, rootCount: 1 },
  { universal: 5, fdi: 14, palmer: '4┘', palmerCode: 'UR4', quadrant: 'UR', arch: 'maxillary', side: 'right', name: 'Maxillary Right 1st Premolar', isPrimary: false, isMolar: false, isPremolar: true, isCanine: false, isIncisor: false, hasIncisalEdge: false, rootCount: 2 },
  { universal: 6, fdi: 13, palmer: '3┘', palmerCode: 'UR3', quadrant: 'UR', arch: 'maxillary', side: 'right', name: 'Maxillary Right Canine (Cuspid)', isPrimary: false, isMolar: false, isPremolar: false, isCanine: true, isIncisor: false, hasIncisalEdge: true, rootCount: 1 },
  { universal: 7, fdi: 12, palmer: '2┘', palmerCode: 'UR2', quadrant: 'UR', arch: 'maxillary', side: 'right', name: 'Maxillary Right Lateral Incisor', isPrimary: false, isMolar: false, isPremolar: false, isCanine: false, isIncisor: true, hasIncisalEdge: true, rootCount: 1 },
  { universal: 8, fdi: 11, palmer: '1┘', palmerCode: 'UR1', quadrant: 'UR', arch: 'maxillary', side: 'right', name: 'Maxillary Right Central Incisor', isPrimary: false, isMolar: false, isPremolar: false, isCanine: false, isIncisor: true, hasIncisalEdge: true, rootCount: 1 },

  // Upper Left (Maxillary Left) - Universal 9 to 16
  { universal: 9, fdi: 21, palmer: '└1', palmerCode: 'UL1', quadrant: 'UL', arch: 'maxillary', side: 'left', name: 'Maxillary Left Central Incisor', isPrimary: false, isMolar: false, isPremolar: false, isCanine: false, isIncisor: true, hasIncisalEdge: true, rootCount: 1 },
  { universal: 10, fdi: 22, palmer: '└2', palmerCode: 'UL2', quadrant: 'UL', arch: 'maxillary', side: 'left', name: 'Maxillary Left Lateral Incisor', isPrimary: false, isMolar: false, isPremolar: false, isCanine: false, isIncisor: true, hasIncisalEdge: true, rootCount: 1 },
  { universal: 11, fdi: 23, palmer: '└3', palmerCode: 'UL3', quadrant: 'UL', arch: 'maxillary', side: 'left', name: 'Maxillary Left Canine (Cuspid)', isPrimary: false, isMolar: false, isPremolar: false, isCanine: true, isIncisor: false, hasIncisalEdge: true, rootCount: 1 },
  { universal: 12, fdi: 24, palmer: '└4', palmerCode: 'UL4', quadrant: 'UL', arch: 'maxillary', side: 'left', name: 'Maxillary Left 1st Premolar', isPrimary: false, isMolar: false, isPremolar: true, isCanine: false, isIncisor: false, hasIncisalEdge: false, rootCount: 2 },
  { universal: 13, fdi: 25, palmer: '└5', palmerCode: 'UL5', quadrant: 'UL', arch: 'maxillary', side: 'left', name: 'Maxillary Left 2nd Premolar', isPrimary: false, isMolar: false, isPremolar: true, isCanine: false, isIncisor: false, hasIncisalEdge: false, rootCount: 1 },
  { universal: 14, fdi: 26, palmer: '└6', palmerCode: 'UL6', quadrant: 'UL', arch: 'maxillary', side: 'left', name: 'Maxillary Left 1st Molar', isPrimary: false, isMolar: true, isPremolar: false, isCanine: false, isIncisor: false, hasIncisalEdge: false, rootCount: 3 },
  { universal: 15, fdi: 27, palmer: '└7', palmerCode: 'UL7', quadrant: 'UL', arch: 'maxillary', side: 'left', name: 'Maxillary Left 2nd Molar', isPrimary: false, isMolar: true, isPremolar: false, isCanine: false, isIncisor: false, hasIncisalEdge: false, rootCount: 3 },
  { universal: 16, fdi: 28, palmer: '└8', palmerCode: 'UL8', quadrant: 'UL', arch: 'maxillary', side: 'left', name: 'Maxillary Left 3rd Molar (Wisdom)', isPrimary: false, isMolar: true, isPremolar: false, isCanine: false, isIncisor: false, hasIncisalEdge: false, rootCount: 3 },

  // Lower Left (Mandibular Left) - Universal 17 to 24
  { universal: 17, fdi: 38, palmer: '┌8', palmerCode: 'LL8', quadrant: 'LL', arch: 'mandibular', side: 'left', name: 'Mandibular Left 3rd Molar (Wisdom)', isPrimary: false, isMolar: true, isPremolar: false, isCanine: false, isIncisor: false, hasIncisalEdge: false, rootCount: 2 },
  { universal: 18, fdi: 37, palmer: '┌7', palmerCode: 'LL7', quadrant: 'LL', arch: 'mandibular', side: 'left', name: 'Mandibular Left 2nd Molar', isPrimary: false, isMolar: true, isPremolar: false, isCanine: false, isIncisor: false, hasIncisalEdge: false, rootCount: 2 },
  { universal: 19, fdi: 36, palmer: '┌6', palmerCode: 'LL6', quadrant: 'LL', arch: 'mandibular', side: 'left', name: 'Mandibular Left 1st Molar', isPrimary: false, isMolar: true, isPremolar: false, isCanine: false, isIncisor: false, hasIncisalEdge: false, rootCount: 2 },
  { universal: 20, fdi: 35, palmer: '┌5', palmerCode: 'LL5', quadrant: 'LL', arch: 'mandibular', side: 'left', name: 'Mandibular Left 2nd Premolar', isPrimary: false, isMolar: false, isPremolar: true, isCanine: false, isIncisor: false, hasIncisalEdge: false, rootCount: 1 },
  { universal: 21, fdi: 34, palmer: '┌4', palmerCode: 'LL4', quadrant: 'LL', arch: 'mandibular', side: 'left', name: 'Mandibular Left 1st Premolar', isPrimary: false, isMolar: false, isPremolar: true, isCanine: false, isIncisor: false, hasIncisalEdge: false, rootCount: 1 },
  { universal: 22, fdi: 33, palmer: '┌3', palmerCode: 'LL3', quadrant: 'LL', arch: 'mandibular', side: 'left', name: 'Mandibular Left Canine', isPrimary: false, isMolar: false, isPremolar: false, isCanine: true, isIncisor: false, hasIncisalEdge: true, rootCount: 1 },
  { universal: 23, fdi: 32, palmer: '┌2', palmerCode: 'LL2', quadrant: 'LL', arch: 'mandibular', side: 'left', name: 'Mandibular Left Lateral Incisor', isPrimary: false, isMolar: false, isPremolar: false, isCanine: false, isIncisor: true, hasIncisalEdge: true, rootCount: 1 },
  { universal: 24, fdi: 31, palmer: '┌1', palmerCode: 'LL1', quadrant: 'LL', arch: 'mandibular', side: 'left', name: 'Mandibular Left Central Incisor', isPrimary: false, isMolar: false, isPremolar: false, isCanine: false, isIncisor: true, hasIncisalEdge: true, rootCount: 1 },

  // Lower Right (Mandibular Right) - Universal 25 to 32
  { universal: 25, fdi: 41, palmer: '1┐', palmerCode: 'LR1', quadrant: 'LR', arch: 'mandibular', side: 'right', name: 'Mandibular Right Central Incisor', isPrimary: false, isMolar: false, isPremolar: false, isCanine: false, isIncisor: true, hasIncisalEdge: true, rootCount: 1 },
  { universal: 26, fdi: 42, palmer: '2┐', palmerCode: 'LR2', quadrant: 'LR', arch: 'mandibular', side: 'right', name: 'Mandibular Right Lateral Incisor', isPrimary: false, isMolar: false, isPremolar: false, isCanine: false, isIncisor: true, hasIncisalEdge: true, rootCount: 1 },
  { universal: 27, fdi: 43, palmer: '3┐', palmerCode: 'LR3', quadrant: 'LR', arch: 'mandibular', side: 'right', name: 'Mandibular Right Canine', isPrimary: false, isMolar: false, isPremolar: false, isCanine: true, isIncisor: false, hasIncisalEdge: true, rootCount: 1 },
  { universal: 28, fdi: 44, palmer: '4┐', palmerCode: 'LR4', quadrant: 'LR', arch: 'mandibular', side: 'right', name: 'Mandibular Right 1st Premolar', isPrimary: false, isMolar: false, isPremolar: true, isCanine: false, isIncisor: false, hasIncisalEdge: false, rootCount: 1 },
  { universal: 29, fdi: 45, palmer: '5┐', palmerCode: 'LR5', quadrant: 'LR', arch: 'mandibular', side: 'right', name: 'Mandibular Right 2nd Premolar', isPrimary: false, isMolar: false, isPremolar: true, isCanine: false, isIncisor: false, hasIncisalEdge: false, rootCount: 1 },
  { universal: 30, fdi: 46, palmer: '6┐', palmerCode: 'LR6', quadrant: 'LR', arch: 'mandibular', side: 'right', name: 'Mandibular Right 1st Molar', isPrimary: false, isMolar: true, isPremolar: false, isCanine: false, isIncisor: false, hasIncisalEdge: false, rootCount: 2 },
  { universal: 31, fdi: 47, palmer: '7┐', palmerCode: 'LR7', quadrant: 'LR', arch: 'mandibular', side: 'right', name: 'Mandibular Right 2nd Molar', isPrimary: false, isMolar: true, isPremolar: false, isCanine: false, isIncisor: false, hasIncisalEdge: false, rootCount: 2 },
  { universal: 32, fdi: 48, palmer: '8┐', palmerCode: 'LR8', quadrant: 'LR', arch: 'mandibular', side: 'right', name: 'Mandibular Right 3rd Molar (Wisdom)', isPrimary: false, isMolar: true, isPremolar: false, isCanine: false, isIncisor: false, hasIncisalEdge: false, rootCount: 2 },
];

// 20 Primary Deciduous Teeth Master Mapping
export const PRIMARY_TEETH: ToothInfo[] = [
  // Upper Right (Maxillary Right) - Universal A to E
  { universal: 'A', fdi: 55, palmer: 'E┘', palmerCode: 'URE', quadrant: 'UR', arch: 'maxillary', side: 'right', name: 'Primary Maxillary Right 2nd Molar', isPrimary: true, isMolar: true, isPremolar: false, isCanine: false, isIncisor: false, hasIncisalEdge: false, rootCount: 3 },
  { universal: 'B', fdi: 54, palmer: 'D┘', palmerCode: 'URD', quadrant: 'UR', arch: 'maxillary', side: 'right', name: 'Primary Maxillary Right 1st Molar', isPrimary: true, isMolar: true, isPremolar: false, isCanine: false, isIncisor: false, hasIncisalEdge: false, rootCount: 3 },
  { universal: 'C', fdi: 53, palmer: 'C┘', palmerCode: 'URC', quadrant: 'UR', arch: 'maxillary', side: 'right', name: 'Primary Maxillary Right Canine', isPrimary: true, isMolar: false, isPremolar: false, isCanine: true, isIncisor: false, hasIncisalEdge: true, rootCount: 1 },
  { universal: 'D', fdi: 52, palmer: 'B┘', palmerCode: 'URB', quadrant: 'UR', arch: 'maxillary', side: 'right', name: 'Primary Maxillary Right Lateral Incisor', isPrimary: true, isMolar: false, isPremolar: false, isCanine: false, isIncisor: true, hasIncisalEdge: true, rootCount: 1 },
  { universal: 'E', fdi: 51, palmer: 'A┘', palmerCode: 'URA', quadrant: 'UR', arch: 'maxillary', side: 'right', name: 'Primary Maxillary Right Central Incisor', isPrimary: true, isMolar: false, isPremolar: false, isCanine: false, isIncisor: true, hasIncisalEdge: true, rootCount: 1 },

  // Upper Left (Maxillary Left) - Universal F to J
  { universal: 'F', fdi: 61, palmer: '└A', palmerCode: 'ULA', quadrant: 'UL', arch: 'maxillary', side: 'left', name: 'Primary Maxillary Left Central Incisor', isPrimary: true, isMolar: false, isPremolar: false, isCanine: false, isIncisor: true, hasIncisalEdge: true, rootCount: 1 },
  { universal: 'G', fdi: 62, palmer: '└B', palmerCode: 'ULB', quadrant: 'UL', arch: 'maxillary', side: 'left', name: 'Primary Maxillary Left Lateral Incisor', isPrimary: true, isMolar: false, isPremolar: false, isCanine: false, isIncisor: true, hasIncisalEdge: true, rootCount: 1 },
  { universal: 'H', fdi: 63, palmer: '└C', palmerCode: 'ULC', quadrant: 'UL', arch: 'maxillary', side: 'left', name: 'Primary Maxillary Left Canine', isPrimary: true, isMolar: false, isPremolar: false, isCanine: true, isIncisor: false, hasIncisalEdge: true, rootCount: 1 },
  { universal: 'I', fdi: 64, palmer: '└D', palmerCode: 'ULD', quadrant: 'UL', arch: 'maxillary', side: 'left', name: 'Primary Maxillary Left 1st Molar', isPrimary: true, isMolar: true, isPremolar: false, isCanine: false, isIncisor: false, hasIncisalEdge: false, rootCount: 3 },
  { universal: 'J', fdi: 65, palmer: '└E', palmerCode: 'ULE', quadrant: 'UL', arch: 'maxillary', side: 'left', name: 'Primary Maxillary Left 2nd Molar', isPrimary: true, isMolar: true, isPremolar: false, isCanine: false, isIncisor: false, hasIncisalEdge: false, rootCount: 3 },

  // Lower Left (Mandibular Left) - Universal K to O
  { universal: 'K', fdi: 75, palmer: '┌E', palmerCode: 'LLE', quadrant: 'LL', arch: 'mandibular', side: 'left', name: 'Primary Mandibular Left 2nd Molar', isPrimary: true, isMolar: true, isPremolar: false, isCanine: false, isIncisor: false, hasIncisalEdge: false, rootCount: 2 },
  { universal: 'L', fdi: 74, palmer: '┌D', palmerCode: 'LLD', quadrant: 'LL', arch: 'mandibular', side: 'left', name: 'Primary Mandibular Left 1st Molar', isPrimary: true, isMolar: true, isPremolar: false, isCanine: false, isIncisor: false, hasIncisalEdge: false, rootCount: 2 },
  { universal: 'M', fdi: 73, palmer: '┌C', palmerCode: 'LLC', quadrant: 'LL', arch: 'mandibular', side: 'left', name: 'Primary Mandibular Left Canine', isPrimary: true, isMolar: false, isPremolar: false, isCanine: true, isIncisor: false, hasIncisalEdge: true, rootCount: 1 },
  { universal: 'N', fdi: 72, palmer: '┌B', palmerCode: 'LLB', quadrant: 'LL', arch: 'mandibular', side: 'left', name: 'Primary Mandibular Left Lateral Incisor', isPrimary: true, isMolar: false, isPremolar: false, isCanine: false, isIncisor: true, hasIncisalEdge: true, rootCount: 1 },
  { universal: 'O', fdi: 71, palmer: '┌A', palmerCode: 'LLA', quadrant: 'LL', arch: 'mandibular', side: 'left', name: 'Primary Mandibular Left Central Incisor', isPrimary: true, isMolar: false, isPremolar: false, isCanine: false, isIncisor: true, hasIncisalEdge: true, rootCount: 1 },

  // Lower Right (Mandibular Right) - Universal P to T
  { universal: 'P', fdi: 81, palmer: 'A┐', palmerCode: 'LRA', quadrant: 'LR', arch: 'mandibular', side: 'right', name: 'Primary Mandibular Right Central Incisor', isPrimary: true, isMolar: false, isPremolar: false, isCanine: false, isIncisor: true, hasIncisalEdge: true, rootCount: 1 },
  { universal: 'Q', fdi: 82, palmer: 'B┐', palmerCode: 'LRB', quadrant: 'LR', arch: 'mandibular', side: 'right', name: 'Primary Mandibular Right Lateral Incisor', isPrimary: true, isMolar: false, isPremolar: false, isCanine: false, isIncisor: true, hasIncisalEdge: true, rootCount: 1 },
  { universal: 'R', fdi: 83, palmer: 'C┐', palmerCode: 'LRC', quadrant: 'LR', arch: 'mandibular', side: 'right', name: 'Primary Mandibular Right Canine', isPrimary: true, isMolar: false, isPremolar: false, isCanine: true, isIncisor: false, hasIncisalEdge: true, rootCount: 1 },
  { universal: 'S', fdi: 84, palmer: 'D┐', palmerCode: 'LRD', quadrant: 'LR', arch: 'mandibular', side: 'right', name: 'Primary Mandibular Right 1st Molar', isPrimary: true, isMolar: true, isPremolar: false, isCanine: false, isIncisor: false, hasIncisalEdge: false, rootCount: 2 },
  { universal: 'T', fdi: 85, palmer: 'E┐', palmerCode: 'LRE', quadrant: 'LR', arch: 'mandibular', side: 'right', name: 'Primary Mandibular Right 2nd Molar', isPrimary: true, isMolar: true, isPremolar: false, isCanine: false, isIncisor: false, hasIncisalEdge: false, rootCount: 2 },
];

export const ALL_TEETH: ToothInfo[] = [...PERMANENT_TEETH, ...PRIMARY_TEETH];

export function formatToothDisplay(toothUniversal: number | string, notation: ToothNotation): string {
  const tooth = ALL_TEETH.find(t => String(t.universal) === String(toothUniversal) || t.fdi === Number(toothUniversal));
  if (!tooth) return `#${toothUniversal}`;

  switch (notation) {
    case 'FDI':
      return `${tooth.fdi}`;
    case 'UNIVERSAL':
      return typeof tooth.universal === 'number' ? `#${tooth.universal}` : tooth.universal;
    case 'PALMER':
      return tooth.palmer;
    default:
      return `${tooth.fdi}`;
  }
}

export function getToothByFdi(fdiNumber: number): ToothInfo | undefined {
  return ALL_TEETH.find(t => t.fdi === fdiNumber);
}

export function getToothByUniversal(universalNumber: number | string): ToothInfo | undefined {
  return ALL_TEETH.find(t => String(t.universal) === String(universalNumber));
}

// Clinic preferred notation storage
const PREF_NOTATION_KEY = 'dentflow_preferred_tooth_notation';

export function getClinicPreferredNotation(): ToothNotation {
  try {
    const saved = localStorage.getItem(PREF_NOTATION_KEY);
    if (saved === 'FDI' || saved === 'UNIVERSAL' || saved === 'PALMER') {
      return saved;
    }
  } catch {
    // ignore
  }
  return 'FDI'; // International clinical standard
}

export function setClinicPreferredNotation(notation: ToothNotation): void {
  try {
    localStorage.setItem(PREF_NOTATION_KEY, notation);
  } catch {
    // ignore
  }
}
