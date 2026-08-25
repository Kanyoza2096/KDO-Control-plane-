export interface Rule {
  id: string;
  name: string;
  condition: string;
  field: string;
  operator: string;
  value: string;
  action: string;
  active: boolean;
  priority: number;
}
