import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { forgotPasswordSchema } from '../../validations/forgotPasswordValidation';
import './Auth.css';

const ForgotPassword = () => {
    const [success, setSuccess] = useState('');
    const [loading, setLoading] = useState(false);

    const { showToast } = useToast();

    const {
        register,
        handleSubmit,
        reset,
        formState: { errors },
    } = useForm({
        resolver: yupResolver(forgotPasswordSchema),
        defaultValues: {
            email: '',
        },
    });

    const onSubmit = async (data) => {
        setLoading(true);
        setSuccess('');

        try {
            const res = await api.post('/forgot-password', data);

            setSuccess(res.data.message);

            showToast(res.data.message, 'success');

            reset();

        } catch (err) {
            setSuccess('');

            showToast(
                err.response?.data?.message ||
                err.response?.data?.error ||
                'Failed to send reset link',
                'error'
            );

        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="auth-page">
            <div className="auth-card">

                {/* Header */}
                <div className="auth-header">

                    <div className="auth-icon">
                        <i className="bi bi-shield-lock"></i>
                    </div>

                    <h3>Forgot Password?</h3>

                    <p>
                        Enter your email to receive a password reset link
                    </p>

                </div>

                {/* Success Message */}
                {success && (
                    <div className="alert alert-success small">
                        <i className="bi bi-check-circle me-2"></i>
                        {success}
                    </div>
                )}

                {/* Form */}
                <form
                    onSubmit={handleSubmit(onSubmit)}
                    noValidate
                >

                    <div className="auth-form-group">

                        <label className="auth-label">
                            Email
                        </label>

                        <input
                            type="email"
                            placeholder="Enter your email"
                            className={`form-control auth-input ${
                                errors.email ? 'is-invalid' : ''
                            }`}
                            {...register('email')}
                        />

                        {errors.email && (
                            <div className="text-danger small mt-1">
                                {errors.email.message}
                            </div>
                        )}

                    </div>

                    {/* Submit Button */}
                    <button
                        type="submit"
                        className="btn auth-submit-btn w-100"
                        disabled={loading}
                    >
                        {loading ? (
                            <>
                                <span className="spinner-border spinner-border-sm me-2"></span>
                                Sending...
                            </>
                        ) : (
                            <>
                                Send Reset Link
                                <i className="bi bi-arrow-right ms-2"></i>
                            </>
                        )}
                    </button>

                </form>

                {/* Footer */}
                <div className="auth-footer">

                    <Link to="/login">
                        <i className="bi bi-arrow-left me-1"></i>
                        Back to Login
                    </Link>

                </div>

            </div>
        </div>
    );
};

export default ForgotPassword;
