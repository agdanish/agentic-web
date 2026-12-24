interface ValidatorError {
  keyword: string;
  instancePath: string;
  message?: string;
}
declare const matchesSchema: { (data: unknown): boolean; errors?: ValidatorError[] | null };
export default matchesSchema;
