export type PayloadFormat = 'JSON' | 'GraphQL' | 'Protobuf' | 'Hex';

export interface HeaderAttribute {
  field: string;
  value: string;
  status: 'valid' | 'warning' | 'error';
}
