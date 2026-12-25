import React from 'react';
import {
  BatteryCharging,
  Cctv,
  Droplets,
  Printer,
  Refrigerator,
  Snowflake,
  WashingMachine,
  Wrench,
  Zap,
} from 'lucide-react';

export function CategoryIcon({ icon, className = 'w-5 h-5' }: { icon: string; className?: string }) {
  switch (icon) {
    case 'snowflake':
      return <Snowflake className={className} />;
    case 'refrigerator':
      return <Refrigerator className={className} />;
    case 'washing-machine':
      return <WashingMachine className={className} />;
    case 'battery-charging':
      return <BatteryCharging className={className} />;
    case 'printer':
      return <Printer className={className} />;
    case 'cctv':
      return <Cctv className={className} />;
    case 'droplets':
      return <Droplets className={className} />;
    case 'zap':
      return <Zap className={className} />;
    default:
      return <Wrench className={className} />;
  }
}
