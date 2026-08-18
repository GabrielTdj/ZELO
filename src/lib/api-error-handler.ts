import * as Sentry from '@sentry/nextjs';
import { NextRequest, NextResponse } from 'next/server';
import { sanitizeData, sanitizeText } from './sentry-scrubber';

export interface ApiErrorHandlerOptions {
  routeName?: string;
  channel?: 'whatsapp' | 'instagram' | 'meta_lead_ads' | 'google_lead_ads' | 'mercadopago' | 'asaas' | 'unknown' | string;
}

export type RouteContext = {
  params?: Promise<Record<string, string | string[]>> | Record<string, string | string[]>;
  [key: string]: unknown;
};

export type ApiRouteHandler = (
  req: NextRequest,
  context?: RouteContext
) => Promise<NextResponse | Response>;

/**
 * Reusable Next.js 16 API Route Error Handler Wrapper with Sentry capture,
 * LGPD PII scrubbing, secret redaction, and non-blocking exception reporting.
 */
export function withApiErrorHandler(
  handler: ApiRouteHandler,
  options: ApiErrorHandlerOptions = {}
): ApiRouteHandler {
  return async (req: NextRequest, context?: RouteContext): Promise<NextResponse | Response> => {
    try {
      return await handler(req, context);
    } catch (error: unknown) {
      // 1. Determine Route & Channel
      const route = options.routeName || req.nextUrl?.pathname || 'unknown_api_route';
      
      let channel: string = options.channel || 'unknown';
      if (channel === 'unknown') {
        if (route.includes('whatsapp')) {
          channel = 'whatsapp';
        } else if (route.includes('instagram')) {
          channel = 'instagram';
        }
      }

      // 2. Extract client_id or Auth session if available
      let clientId = 'unauthenticated';
      try {
        const authHeader = req.headers?.get?.('authorization');
        const clientHeader = req.headers?.get?.('x-client-id');
        if (clientHeader) {
          clientId = sanitizeText(clientHeader);
        } else if (authHeader?.startsWith('Bearer ')) {
          clientId = 'bearer_session';
        }
      } catch {
        // Ignore header extraction failures
      }

      // 3. Non-blocking Sentry Exception Capture
      Promise.resolve().then(() => {
        try {
          Sentry.withScope((scope) => {
            scope.setTag('route', route);
            scope.setTag('channel', channel);
            scope.setTag('client_id', clientId);

            scope.setExtra('sanitized_route', route);
            scope.setExtra('sanitized_method', req.method || 'GET');

            const errObj = error instanceof Error ? error : (typeof error === 'object' && error !== null ? (error as { message?: string; stack?: string }) : null);
            const sanitizedErrMessage = sanitizeText(errObj?.message || String(error));
            const sanitizedErr = error instanceof Error ? new Error(sanitizedErrMessage) : error;
            if (errObj?.stack && sanitizedErr instanceof Error) {
              sanitizedErr.stack = sanitizeText(errObj.stack);
            }

            Sentry.captureException(sanitizedErr);
          });
        } catch (sentryErr) {
          console.error('[Sentry Capture Exception Error]:', sentryErr);
        }
      });

      // 4. Server log (sanitized)
      const errMessage = error instanceof Error ? error.message : (typeof error === 'object' && error !== null && 'message' in error ? String((error as { message: unknown }).message) : String(error));
      console.error(`[API ERROR] ${route} [${channel}]:`, sanitizeText(errMessage));

      // 5. Clean 500 JSON response
      return NextResponse.json(
        {
          error: 'Internal Server Error',
          message: 'Ocorreu um erro interno ao processar a requisição.',
          route,
        },
        { status: 500 }
      );
    }
  };
}

export { sanitizeData, sanitizeText };
