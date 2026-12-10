/** Problem Details (RFC 7807) devolvido pela API StockMan. */
export interface ProblemDetail {
  type?: string;
  title?: string;
  status: number;
  detail?: string;
  code?: string;
  errors?: Record<string, string[]>;
  /** Dados adicionais do erro (ex.: shortfalls de stock insuficiente). */
  details?: unknown;
}

export class ApiError extends Error {
  readonly status: number;
  readonly code: string | undefined;
  readonly fieldErrors: Record<string, string[]> | undefined;
  readonly details: unknown;

  constructor(problem: ProblemDetail) {
    super(problem.detail ?? problem.title ?? 'Erro inesperado');
    this.name = 'ApiError';
    this.status = problem.status;
    this.code = problem.code;
    this.fieldErrors = problem.errors;
    this.details = problem.details;
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}
