
import React, { useState, useEffect } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { useToast } from '../../context/ToastContext';
import api from '../../services/api';
import { forgotPasswordSchema } from '../../validations/forgotPasswordValidation';
import PasswordInput from '../../components/PasswordInput';
import './Auth.css';

const ResetPassword = () => {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();

    const [success, setSuccess] = useState('');
    const [generalError, setGeneralError] = useState('');
    const [loading, setLoading] = useState(false);

    const { showToast } = useToast();

    const token = searchParams.get('token');
    const email = searchParams.get('email');

    useEffect(() => {
        if (!token || !email) {
            setGeneralError('Invalid or missing reset link');
        }
    }, [token, email]);

    const {
        register,
        handleSubmit,
        formState: { errors },
    } = useForm({
        resolver: yupResolver(forgotPasswordSchema),
    });

    const onSubmit = async (data) => {
        if (!token || !email) return;

        setLoading(true);
        setGeneralError('');
        setSuccess('');

        try {
            await api.post('/reset-password', {
                email,
                token,
                password: data.password,
                password_confirmation: data.password_confirmation,
            });

            setSuccess('Password reset successfully! Redirecting to login...');

            showToast('Password reset successfully', 'success');

            setTimeout(() => navigate('/login'), 2000);

        } catch (err) {
            const message =
                err.response?.data?.error ||
                err.response?.data?.message ||
                'Failed to reset password';

            setGeneralError(message);
            showToast(message, 'error');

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

                    <h3>Reset Password</h3>

                    <p>
                        Create a new password for your account
                    </p>

                </div>

                {/* Success Message */}
                {success && (
                    <div className="alert alert-success small">
                        <i className="bi bi-check-circle me-2"></i>
                        {success}
                    </div>
                )}

                {/* Error Message */}
                {generalError && (
                    <div className="alert alert-danger small">
                        <i className="bi bi-exclamation-circle me-2"></i>
                        {generalError}
                    </div>
                )}

                {/* Reset Password Form */}
                <form
                    onSubmit={handleSubmit(onSubmit)}
                    noValidate
                >

                    <div className="auth-form-group">

                        <PasswordInput
                            label="New Password"
                            placeholder="Enter your new password"
                            registration={register('password')}
                            error={errors.password}
                            className="mb-3"
                        />

                    </div>

                    <div className="auth-form-group auth-last-group">

                        <PasswordInput
                            label="Confirm New Password"
                            placeholder="Confirm your new password"
                            registration={register('password_confirmation')}
                            error={errors.password_confirmation}
                            className="mb-3"
                        />

                    </div>

                    {/* Submit Button */}
                    <button
                        type="submit"
                        className="btn auth-submit-btn w-100"
                        disabled={loading || !token || !email}
                    >
                        {loading ? (
                            <>
                                <span className="spinner-border spinner-border-sm me-2"></span>
                                Resetting...
                            </>
                        ) : (
                            <>
                                Reset Password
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

export default ResetPassword;