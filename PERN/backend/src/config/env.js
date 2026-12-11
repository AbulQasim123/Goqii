require('dotenv').config();
const { z } = require('zod');

// .env mein `KEY=` (khali) likha ho to use "set nahi hai" maana jaayega
const raw = Object.fromEntries(
    Object.entries(process.env).filter(([, value]) => value !== '')
);

const positiveInt = (defaultValue) =>
    z.coerce
        .number({ error: 'must be a number' })
        .int('must be a whole number')
        .positive('must be greater than 0')
        .default(defaultValue);

const bool = z
    .enum(['true', 'false'], { error: 'must be "true" or "false"' })
    .default('false')
    .transform((value) => value === 'true');

const envSchema = z
    .object({
        NODE_ENV: z
            .enum(['development', 'test', 'production'], {
                error: 'must be development, test or production',
            })
            .default('development'),
        PORT: positiveInt(5000),
        FRONTEND_URL: z.url({ error: 'must be a valid URL (e.g. http://localhost:5173)' }).optional(),

        DB_HOST: z.string().optional(),
        DB_PORT: positiveInt(5432),
        DB_NAME: z.string().optional(),
        DB_USER: z.string().optional(),
        DB_PASSWORD: z.string().optional(),
        DB_SSL: bool,

        // Bina secret ke login/register chalte hi 500 dete hain, isliye hamesha zaroori
        JWT_SECRET: z.string({ error: 'is required' }),
        JWT_EXPIRES_IN: z.string().default('60m'),

        SMTP_HOST: z.string().optional(),
        SMTP_PORT: positiveInt(587),
        SMTP_SECURE: bool,
        SMTP_USER: z.string().optional(),
        SMTP_PASS: z.string().optional(),
        MAIL_FROM_NAME: z.string().default('GOQii Task Manager'),
        MAIL_FROM_ADDRESS: z.string().optional(),

        RATE_LIMIT_WINDOW_MS: positiveInt(15 * 60 * 1000),
        RATE_LIMIT_MAX_REQUESTS: positiveInt(100),
        AUTH_RATE_LIMIT_WINDOW_MS: positiveInt(60 * 1000),
        AUTH_RATE_LIMIT_MAX_REQUESTS: positiveInt(10),
    })
    .superRefine((env, ctx) => {
        const mustHave = (key, message) => {
            if (!env[key]) ctx.addIssue({ code: 'custom', path: [key], message });
        };

        if (env.NODE_ENV === 'production') {
            [
                'DB_HOST', 'DB_NAME', 'DB_USER', 'DB_PASSWORD', 'FRONTEND_URL',
                'SMTP_HOST', 'SMTP_USER', 'SMTP_PASS', 'MAIL_FROM_ADDRESS',
            ].forEach((key) => mustHave(key, 'is required in production'));

            if (env.JWT_SECRET.length < 32) {
                ctx.addIssue({
                    code: 'custom',
                    path: ['JWT_SECRET'],
                    message: 'must be at least 32 characters in production',
                });
            }
        }
    });

const parsed = envSchema.safeParse(raw);

if (!parsed.success) {
    const lines = parsed.error.issues.map((issue) => `  - ${issue.path.join('.')}: ${issue.message}`);
    console.error(`\nInvalid environment configuration. Apni .env file check karo:\n${lines.join('\n')}\n`);
    process.exit(1);
}

const env = parsed.data;

// Poori app yahin se config leti hai. Kahin aur process.env mat padho.
module.exports = Object.freeze({
    env: env.NODE_ENV,
    isProduction: env.NODE_ENV === 'production',
    port: env.PORT,
    frontendUrl: env.FRONTEND_URL ?? 'http://localhost:5173',

    db: {
        host: env.DB_HOST ?? 'localhost',
        port: env.DB_PORT,
        name: env.DB_NAME ?? 'task_manager',
        user: env.DB_USER ?? 'postgres',
        password: env.DB_PASSWORD ?? '',
        ssl: env.DB_SSL,
    },

    jwt: {
        secret: env.JWT_SECRET,
        expiresIn: env.JWT_EXPIRES_IN,
    },

    mail: {
        host: env.SMTP_HOST,
        port: env.SMTP_PORT,
        secure: env.SMTP_SECURE,
        user: env.SMTP_USER,
        pass: env.SMTP_PASS,
        fromName: env.MAIL_FROM_NAME,
        fromAddress: env.MAIL_FROM_ADDRESS ?? 'noreply@localhost',
    },

    rateLimit: {
        windowMs: env.RATE_LIMIT_WINDOW_MS,
        max: env.RATE_LIMIT_MAX_REQUESTS,
        auth: {
            windowMs: env.AUTH_RATE_LIMIT_WINDOW_MS,
            max: env.AUTH_RATE_LIMIT_MAX_REQUESTS,
        },
    },
});