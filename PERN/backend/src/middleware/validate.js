// const validate = (schema) => {
//     return (req, res, next) => {
//         const result = schema.safeParse(req.body);

//         if (!result.success) {
//             const errors = {};

//             result.error.issues.forEach((issue) => {
//                 const field = issue.path[0];

//                 if (!errors[field]) {
//                     errors[field] = [];
//                 }

//                 errors[field].push(issue.message);
//             });

//             return res.status(422).json({
//                 message: 'Validation failed',
//                 errors,
//             });
//         }

//         req.body = result.data;

//         next();
//     };
// };

// module.exports = validate;

// source: 'body' (default), 'params' ya 'query'
const validate = (schema, source = 'body') => {
    return (req, res, next) => {
        const result = schema.safeParse(req[source]);

        if (!result.success) {
            const errors = {};

            result.error.issues.forEach((issue) => {
                // Poore object ka error (jaise empty body) ho to source ka naam key banta hai
                const field = issue.path[0] ?? source;

                if (!errors[field]) {
                    errors[field] = [];
                }

                errors[field].push(issue.message);
            });

            return res.status(422).json({
                message: 'Validation failed',
                errors,
            });
        }

        // Body ko cleaned data se replace karte hain (trim, unknown fields hata kar)
        if (source === 'body') req.body = result.data;

        next();
    };
};

module.exports = validate;