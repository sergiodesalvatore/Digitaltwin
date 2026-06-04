export interface Vertebra {
  label: string;
  region: 'cervical' | 'thoracic' | 'lumbar' | 'sacral';
  centerX: number;
  centerY: number;
  width: number;
  height: number;
  tiltAngle: number;
}

export interface CobbAngle {
  name: string;
  topVertebra: string;
  bottomVertebra: string;
  angle: number;
  direction: 'left' | 'right';
}

export interface Hardware {
  present: boolean;
  description: string;
}

export interface SpineAnalysis {
  vertebrae: Vertebra[];
  cobbAngles: CobbAngle[];
  hardware: Hardware;
  notes: string;
}
