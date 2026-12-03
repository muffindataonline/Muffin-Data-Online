import { Factory, Landmark, Stethoscope, ShoppingBag, Cpu, Truck, GraduationCap, Building2, Hotel, Zap, Wheat, Car, RadioTower, Scale, Users, Headset, Layers } from "lucide-react";

const MAP = { factory: Factory, landmark: Landmark, stethoscope: Stethoscope, "shopping-bag": ShoppingBag, cpu: Cpu, truck: Truck, "graduation-cap": GraduationCap, building: Building2, hotel: Hotel, zap: Zap, wheat: Wheat, car: Car, "radio-tower": RadioTower, scale: Scale, users: Users, headset: Headset, layers: Layers };

export function IndustryIcon({ name, className = "h-5 w-5" }) {
  const C = MAP[name] ?? Layers;
  return <C aria-hidden className={className} />;
}
