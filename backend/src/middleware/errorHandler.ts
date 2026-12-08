import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import { AppError } from '../utils/errors';
import { errorResponse } from '../utils/response';
import { env } from '../config/env';

export const errorHandler = (err: any, req: Request, res: Response, next: NextFunction) => {
    if (res.headersSent) return next(err);
    let statusCode = 500;
    let code = 'ERR_INTERNAL_SERVER';
    let message = 'An unexpected error occurred';
    let details: any = undefined;

    if (err instanceof AppError) {
        statusCode = err.statusCode;
        code = err.code;
        message = err.message;
        details = err.details;
    } else if (err instanceof ZodError) {
        statusCode = 400;
        code = 'ERR_VALIDATION_FAILED';
        message = 'Validation Failed';
        details = err.issues;
    } else if (err?.code === 'P2002') {
        statusCode = 409;
        code = 'ERR_DUPLICATE_ENTRY';
        const rawTarget = err.meta?.target;
        const target = Array.isArray(rawTarget) ? rawTarget.filter((item: unknown) => typeof item === 'string').join(', ') || 'field' : 'field';
        message = `A record with this ${target} already exists.`;
    } else {
        // Log unhandled errors specifically
        console.error('🔥 [Unhandled Error]:', err);
        message = env.NODE_ENV === 'development' && err instanceof Error ? err.message : message;
        details = env.NODE_ENV === 'development' && err instanceof Error ? err.stack : undefined;
    }

    // Winston logger can be integrated here later
    // logger.error(`${statusCode} - ${message} - ${req.originalUrl} - ${req.method} - ${req.ip}`);

    return errorResponse({
        res,
        statusCode,
        code,
        message,
        details,
    });
};
