// import React, { useEffect, useState } from 'react';
// import { useForm } from 'react-hook-form';
// import { yupResolver } from '@hookform/resolvers/yup';
// import api from '../services/api';
// import { useToast } from '../context/ToastContext';
// import { useAuth } from '../context/AuthContext';
// import { profileSchema } from '../validations/profileValidation'
// import PasswordInput from '../components/PasswordInput';

// const Profile = () => {
//     const { showToast } = useToast();
//     const { user } = useAuth();

//     const [loading, setLoading] = useState(true);
//     const [saving, setSaving] = useState(false);

//     const {
//         register,
//         handleSubmit,
//         reset,
//         formState: { errors },
//     } = useForm({
//         resolver: yupResolver(profileSchema),
//         defaultValues: {
//             name: '',
//             email: '',
//             password: '',
//             password_confirmation: '',
//         },
//     });

//     const fetchProfile = async () => {
//         setLoading(true);

//         try {
//             const res = await api.get('/profile');

//             const profile = res.data.data;

//             reset({
//                 name: profile.name || '',
//                 email: profile.email || '',
//                 password: '',
//                 password_confirmation: '',
//             });
//         } catch (err) {
//             showToast(
//                 err.response?.data?.message || 'Failed to load profile',
//                 'error'
//             );
//         } finally {
//             setLoading(false);
//         }
//     };

//     useEffect(() => {
//         fetchProfile();
//     }, []);

//     const onSubmit = async (data) => {
//         setSaving(true);

//         try {
//             const payload = {
//                 name: data.name,
//                 email: data.email,
//             };

//             if (data.password) {
//                 payload.password = data.password;
//                 payload.password_confirmation =
//                     data.password_confirmation;
//             }

//             const res = await api.put('/profile', payload);

//             reset({
//                 name: res.data.data.name,
//                 email: res.data.data.email,
//                 password: '',
//                 password_confirmation: '',
//             });

//             showToast(
//                 res.data.message || 'Profile updated successfully',
//                 'success'
//             );
//         } catch (err) {
//             const response = err.response?.data;

//             if (response?.errors) {
//                 const firstError =
//                     Object.values(response.errors)[0]?.[0];

//                 showToast(
//                     firstError || 'Profile update failed',
//                     'error'
//                 );
//             } else {
//                 showToast(
//                     response?.message ||
//                     response?.error ||
//                     'Profile update failed',
//                     'error'
//                 );
//             }
//         } finally {
//             setSaving(false);
//         }
//     };

//     if (loading) {
//         return (
//             <div className="text-center py-5">
//                 <div className="spinner-border"></div>
//             </div>
//         );
//     }

//     return (
//         <div className="container-fluid py-4">
//             <div className="row justify-content-center">
//                 <div className="col-md-8 col-lg-6">

//                     <div className="card border-0 shadow-sm">

//                         <div className="card-header bg-white py-3">
//                             <h5 className="mb-1 fw-bold">
//                                 <i className="bi bi-person-circle me-2 text-primary"></i>
//                                 My Profile
//                             </h5>

//                             <small className="text-muted">
//                                 Update your personal information
//                             </small>
//                         </div>

//                         <div className="card-body p-4">

//                             <form onSubmit={handleSubmit(onSubmit)}>

//                                 {/* Name */}
//                                 <div className="mb-3">
//                                     <label className="form-label">
//                                         Name
//                                     </label>

//                                     <input
//                                         type="text"
//                                         className={`form-control ${errors.name
//                                             ? 'is-invalid'
//                                             : ''
//                                             }`}
//                                         {...register('name')}
//                                     />

//                                     {errors.name && (
//                                         <div className="invalid-feedback">
//                                             {errors.name.message}
//                                         </div>
//                                     )}
//                                 </div>

//                                 {/* Email */}
//                                 <div className="mb-3">
//                                     <label className="form-label">
//                                         Email
//                                     </label>

//                                     <input
//                                         type="email"
//                                         className={`form-control ${errors.email
//                                             ? 'is-invalid'
//                                             : ''
//                                             }`}
//                                         {...register('email')}
//                                     />

//                                     {errors.email && (
//                                         <div className="invalid-feedback">
//                                             {errors.email.message}
//                                         </div>
//                                     )}
//                                 </div>

//                                 <hr className="my-4" />

//                                 <h6 className="fw-bold mb-3">
//                                     Change Password
//                                 </h6>

//                                 <PasswordInput
//                                     label="New Password"
//                                     placeholder="Leave blank to keep current password"
//                                     registration={register('password')}
//                                     error={errors.password}
//                                     className="mb-3"
//                                 />

//                                 <PasswordInput
//                                     label="Confirm New Password"
//                                     placeholder="Confirm new password"
//                                     registration={register('password_confirmation')}
//                                     error={errors.password_confirmation}
//                                     className="mb-4"
//                                 />

//                                 <button
//                                     type="submit"
//                                     className="btn btn-primary"
//                                     disabled={saving}
//                                 >
//                                     {saving ? (
//                                         <>
//                                             <span className="spinner-border spinner-border-sm me-2"></span>
//                                             Updating...
//                                         </>
//                                     ) : (
//                                         <>
//                                             <i className="bi bi-check-lg me-2"></i>
//                                             Update Profile
//                                         </>
//                                     )}
//                                 </button>

//                             </form>

//                         </div>
//                     </div>

//                 </div>
//             </div>
//         </div>
//     );
// };

// export default Profile;


import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import { profileSchema } from '../validations/profileValidation';
import PasswordInput from '../components/PasswordInput';
import './Auth.css';

const Profile = () => {
    const { showToast } = useToast();
    const { user } = useAuth();

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const {
        register,
        handleSubmit,
        reset,
        formState: { errors },
    } = useForm({
        resolver: yupResolver(profileSchema),
        defaultValues: {
            name: '',
            email: '',
            password: '',
            password_confirmation: '',
        },
    });

    const fetchProfile = async () => {
        setLoading(true);

        try {
            const res = await api.get('/profile');
            const profile = res.data.data;

            reset({
                name: profile.name || '',
                email: profile.email || '',
                password: '',
                password_confirmation: '',
            });

        } catch (err) {
            showToast(
                err.response?.data?.message || 'Failed to load profile',
                'error'
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchProfile();
    }, []);

    const onSubmit = async (data) => {
        setSaving(true);

        try {
            const payload = {
                name: data.name,
                email: data.email,
            };

            if (data.password) {
                payload.password = data.password;
                payload.password_confirmation =
                    data.password_confirmation;
            }

            const res = await api.put('/profile', payload);

            reset({
                name: res.data.data.name,
                email: res.data.data.email,
                password: '',
                password_confirmation: '',
            });

            showToast(
                res.data.message || 'Profile updated successfully',
                'success'
            );

        } catch (err) {
            const response = err.response?.data;

            if (response?.errors) {
                const firstError =
                    Object.values(response.errors)[0]?.[0];

                showToast(
                    firstError || 'Profile update failed',
                    'error'
                );
            } else {
                showToast(
                    response?.message ||
                    response?.error ||
                    'Profile update failed',
                    'error'
                );
            }
        } finally {
            setSaving(false);
        }
    };

    // Loading State
    if (loading) {
        return (
            <div className="auth-page">
                <div className="text-center">
                    <div
                        className="spinner-border text-primary"
                        role="status"
                    ></div>
                    <p className="text-muted mt-3 mb-0">
                        Loading profile...
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div className="auth-page profile-page">

            <div className="auth-card profile-card">

                {/* Header */}
                <div className="auth-header">

                    <div className="auth-icon">
                        <i className="bi bi-person-circle"></i>
                    </div>

                    <h3>My Profile</h3>

                    <p>
                        Manage your personal information and password
                    </p>

                </div>


                <form onSubmit={handleSubmit(onSubmit)} noValidate>

                    {/* Personal Information */}
                    <h6 className="profile-section-title">
                        <i className="bi bi-person me-2"></i>
                        Personal Information
                    </h6>

                    <div className="row g-3">

                        {/* Name */}
                        <div className="col-md-6">
                            <div className="auth-form-group mb-0">
                                <label className="auth-label">Full Name</label>

                                <input
                                    type="text"
                                    placeholder="Enter your full name"
                                    className={`form-control auth-input ${errors.name ? 'is-invalid' : ''
                                        }`}
                                    {...register('name')}
                                />

                                {errors.name && (
                                    <div className="text-danger small mt-1">
                                        {errors.name.message}
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Email */}
                        <div className="col-md-6">
                            <div className="auth-form-group mb-0">
                                <label className="auth-label">Email</label>

                                <input
                                    type="email"
                                    placeholder="Enter your email"
                                    className={`form-control auth-input ${errors.email ? 'is-invalid' : ''
                                        }`}
                                    {...register('email')}
                                />

                                {errors.email && (
                                    <div className="text-danger small mt-1">
                                        {errors.email.message}
                                    </div>
                                )}
                            </div>
                        </div>

                    </div>

                    <div className="profile-divider"></div>

                    {/* Change Password */}
                    <h6 className="profile-section-title">
                        <i className="bi bi-shield-lock me-2"></i>
                        Change Password
                    </h6>

                    <p className="profile-hint">
                        Leave blank if you don't want to change your current password.
                    </p>

                    <div className="row g-3">

                        {/* New Password */}
                        <div className="col-md-6">
                            <PasswordInput
                                label="New Password"
                                placeholder="Enter new password"
                                registration={register('password')}
                                error={errors.password}
                                className="mb-0"
                            />
                        </div>

                        {/* Confirm Password */}
                        <div className="col-md-6">
                            <PasswordInput
                                label="Confirm New Password"
                                placeholder="Confirm new password"
                                registration={register('password_confirmation')}
                                error={errors.password_confirmation}
                                className="mb-0"
                            />
                        </div>

                    </div>

                    {/* Submit */}
                    <button
                        type="submit"
                        className="btn auth-submit-btn w-100 mt-4"
                        disabled={saving}
                    >
                        {saving ? (
                            <>
                                <span className="spinner-border spinner-border-sm me-2"></span>
                                Updating Profile...
                            </>
                        ) : (
                            <>
                                <i className="bi bi-check-lg me-2"></i>
                                Update Profile
                            </>
                        )}
                    </button>

                </form>


            </div>

        </div>
    );
};

export default Profile;
