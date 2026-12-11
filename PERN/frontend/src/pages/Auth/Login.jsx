import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';
import { loginSchema } from '../../validations/loginValidation';
import PasswordInput from '../../components/PasswordInput';
import "./Auth.css";

const Login = () => {
    const [generalError, setGeneralError] = useState('');
    const [loading, setLoading] = useState(false);
    const { login } = useAuth();
    const { showToast } = useToast();
    const navigate = useNavigate();

    const {
        register,
        handleSubmit,
        formState: { errors },
    } = useForm({
        resolver: yupResolver(loginSchema),
    });

    const onSubmit = async (data) => {
        setLoading(true);
        setGeneralError('');
        try {
            await login(data.email, data.password);
            showToast('Login Successfully', 'success');
            navigate('/dashboard');
        } catch (err) {
            if (err.response?.status === 401) {
                showToast('Login Failed: Invalid credentials', 'error');
            } else if (err.response?.data?.errors) {
                showToast(err.response?.data?.message || 'Validation failed', 'error');
            } else {
                showToast(err.response?.data?.message || 'Login failed', 'error');
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="auth-page">
            <div className="auth-card auth-login-card">
                <div className="auth-header">
                    <div className="auth-icon">
                        <i className="bi bi-person-check"></i>
                    </div>
                    <h3>Welcome Back</h3>
                    <p>Login to your GOQii account</p>
                </div>

                {generalError && (
                    <div className="alert alert-danger">{generalError}</div>
                )}

                <form onSubmit={handleSubmit(onSubmit)} noValidate>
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

                    <div className="auth-form-group auth-last-group">
                        <PasswordInput
                            label="Password"
                            placeholder="Enter your password"
                            registration={register("password")}
                            error={errors.password}
                            className="mb-3"
                        />
                    </div>

                    <div className="auth-forgot">
                        <Link to="/forgot-password">Forgot Password?</Link>
                    </div>

                    <button
                        type="submit"
                        className="btn auth-submit-btn w-100"
                        disabled={loading}
                    >
                        {loading ? (
                            <>
                                <span className="spinner-border spinner-border-sm me-2"></span>
                                Logging in...
                            </>
                        ) : (
                            <>
                                Login
                                <i className="bi bi-arrow-right ms-2"></i>
                            </>
                        )}
                    </button>
                </form>

                <div className="auth-footer">
                    <span>Don't have an account?</span>
                    <Link to="/register">Register</Link>
                </div>
            </div>
        </div>
    );
};

export default Login;