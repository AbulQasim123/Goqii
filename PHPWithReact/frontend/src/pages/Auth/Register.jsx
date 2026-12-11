import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';
import { registerSchema } from '../../validations/registerValidation';
import PasswordInput from '../../components/PasswordInput';
import "./Auth.css";

const Register = () => {
    const [generalError, setGeneralError] = useState('');
    const [loading, setLoading] = useState(false);
    const { register: registerUser } = useAuth();
    const { showToast } = useToast();
    const navigate = useNavigate();

    const {
        register,
        handleSubmit,
        formState: { errors },
    } = useForm({
        resolver: yupResolver(registerSchema),
    });

    const onSubmit = async (data) => {
        setLoading(true);
        setGeneralError('');
        try {
            await registerUser(data);
            showToast('Register successfully', 'success');
            navigate('/dashboard');
        } catch (err) {
            const data = err.response?.data;

            if (data?.errors) {
                const firstError = Object.values(data.errors)[0]?.[0];
                showToast(firstError || 'Registration failed', 'error');
            } else if (data?.error) {
                showToast(data.error, 'error');
            } else if (data?.message) {
                showToast(data.message, 'error');
            } else {
                showToast('Registration failed', 'error');
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="auth-page">
            <div className="auth-card">
                <div className="auth-header">
                    <div className="auth-icon">
                        <i className="bi bi-person-plus"></i>
                    </div>
                    <h3>Create Account</h3>
                    <p>Join GOQii Task Manager</p>
                </div>

                {generalError && (
                    <div className="alert alert-danger">{generalError}</div>
                )}

                <form onSubmit={handleSubmit(onSubmit)} noValidate>
                    <div className="auth-form-group">
                        <label className="auth-label">Full Name</label>
                        <input
                            type="text"
                            placeholder="Enter your full name"
                            className={`form-control auth-input ${errors.name ? "is-invalid" : ""}`}
                            {...register("name")}
                        />
                        {errors.name && (
                            <div className="text-danger small mt-1">
                                {errors.name.message}
                            </div>
                        )}
                    </div>

                    <div className="auth-form-group">
                        <label className="auth-label">Email</label>
                        <input
                            type="email"
                            placeholder="Enter your email"
                            className={`form-control auth-input ${errors.email ? "is-invalid" : ""}`}
                            {...register("email")}
                        />
                        {errors.email && (
                            <div className="text-danger small mt-1">
                                {errors.email.message}
                            </div>
                        )}
                    </div>

                    <div className="auth-form-group">
                        <PasswordInput
                            label="Password"
                            placeholder="Enter your password"
                            registration={register("password")}
                            error={errors.password}
                            className="mb-3"
                        />
                    </div>

                    <div className="auth-form-group auth-last-group">
                        <PasswordInput
                            label="Confirm Password"
                            placeholder="Confirm your password"
                            registration={register("password_confirmation")}
                            error={errors.password_confirmation}
                            className="mb-3"
                        />
                    </div>

                    <button
                        type="submit"
                        className="btn auth-submit-btn w-100"
                        disabled={loading}
                    >
                        {loading ? (
                            <>
                                <span className="spinner-border spinner-border-sm me-2"></span>
                                Creating Account...
                            </>
                        ) : (
                            <>
                                Create Account
                                <i className="bi bi-arrow-right ms-2"></i>
                            </>
                        )}
                    </button>
                </form>

                <div className="auth-footer">
                    <span>Already have an account?</span>
                    <Link to="/login">Login</Link>
                </div>
            </div>
        </div>
    );
};

export default Register;